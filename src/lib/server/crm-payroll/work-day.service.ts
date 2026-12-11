import { PayrollPeriodRepository } from './payroll-period.repository';
import { ConflictError, ValidationError } from '../core/errors';
import { ShopUnitWorkRepository } from '../crm-shop/shop-unit-work.repository';
import type { Tx } from '../db/client';
import { PayrollBaseService } from './payroll-base.service';
import { PayrollCalendar } from './payroll-calendar';
import { PayrollPeriodGate } from './payroll-period-gate';
import { PayrollStaffRepository } from './payroll-staff.repository';
import { WorkDayRepository } from './work-day.repository';
import { WorkTypeRepository } from './work-type.repository';
import { dayShares, dayTotalMinor } from '$lib/domain/payroll/calc';
import type { ActorContext } from '$lib/types/actor';
import type { WorkDayDto } from '$lib/types/crm-payroll';
import type { WorkDaySaveInput } from '$lib/validation/crm-payroll';

/**
 * One work day (tech.md v1.48, v1.55): who came, what was done and by whom. Each work is split
 * equally among its crew, and a worker's day is the sum of their parts down to a whole rouble.
 */
export class WorkDayService extends PayrollBaseService {
	constructor(
		ctx: ActorContext,
		private readonly calendar: PayrollCalendar = new PayrollCalendar(),
		private readonly days: WorkDayRepository = new WorkDayRepository(),
		private readonly staff: PayrollStaffRepository = new PayrollStaffRepository(),
		private readonly works: WorkTypeRepository = new WorkTypeRepository(),
		private readonly gate: PayrollPeriodGate = new PayrollPeriodGate(calendar)
	) {
		super(ctx);
	}

	attendanceFormStaffIds(date: string): number[] {
		const day = this.days.findByDate(this.calendar.instantOf(date));
		if (!day) return [];
		return [
			...new Set([
				...this.days.selfMarkedIdsOf(day.id),
				...this.days.carpenterIdsOf(day.id),
				...this.days
					.entriesOf(day.id)
					.filter((entry) => !entry.shopUnitWorkId)
					.flatMap((entry) => entry.staffIds)
			])
		];
	}

	/** @throws ValidationError for a text that is not a calendar date. */
	get(date: string): WorkDayDto {
		const instant = this.calendar.instantOf(date);
		const day = this.days.findByDate(instant);
		const staffIds = day ? this.days.staffIdsOf(day.id) : [];
		const selfMarked = new Set(day ? this.days.selfMarkedIdsOf(day.id) : []);
		const allEntries = day ? this.days.entriesOf(day.id) : [];
		const entries = allEntries.filter((row) => !row.shopUnitWorkId);
		const pending = new ShopUnitWorkRepository().pending(instant, instant);
		const used = new Set(entries.map((entry) => entry.workTypeId));
		const period = this.gate.find(date);
		const periodStatus = period?.status ?? 'open';
		const frozen =
			period && period.status !== 'open'
				? new Set(new PayrollPeriodRepository().lines(period.id).map((line) => line.staffId))
				: new Set<number>();
		const people = new Map(
			[...this.staff.all(), ...this.staff.byIds(staffIds)].map((person) => [person.id, person])
		);
		const canEdit = this.canManage && periodStatus === 'open' && date <= this.calendar.today();
		return {
			date,
			weekStartsOn: this.calendar.weekStartOf(date),
			periodStatus,
			canEdit,
			canCopyPrevious:
				canEdit && staffIds.length === 0 && this.days.previousStaffIds(instant).length > 0,
			staff: [...people.values()]
				.filter((row) => row.isActive || staffIds.includes(row.id))
				.map((row) => ({
					id: row.id,
					fullName: row.fullName,
					position: row.position,
					present: staffIds.includes(row.id),
					selfMarked: selfMarked.has(row.id),
					...(row.firedAt ? { archived: true } : {})
				})),
			workTypes: this.works.all(undefined, true).filter((row) => row.isActive || used.has(row.id)),
			entries,
			presentCount: staffIds.length,
			totalMinor: day?.totalMinor ?? 0,
			shares: dayShares(staffIds, allEntries).filter(
				({ staffId }) => frozen.has(staffId) || !people.get(staffId)?.firedAt
			),
			autoEntries: allEntries.filter((row) => row.shopUnitWorkId),
			carpenterStaffIds: day ? this.days.carpenterIdsOf(day.id) : [],
			carpenterLocked: day ? this.days.carpenterLocked(day.id) : false,
			pendingCount: pending.length,
			pendingTotalMinor: pending.reduce((sum, row) => sum + row.work.rateMinor, 0)
		};
	}

	/**
	 * Writes the whole day at once.
	 * @throws ValidationError for a future date, unknown or switched-off people and works, and
	 * works without anybody to split them; ConflictError when the week is closed. The input
	 * schema already holds every crew to the people who came.
	 */
	save(input: WorkDaySaveInput, tx?: Tx, { useRecordedAttendance = false } = {}): WorkDayDto {
		this.assertManage();
		this.audited(
			{ action: 'payroll.day.save', entity: 'work_days' },
			(tx) => this.write(useRecordedAttendance ? this.withSelfMarkedCrew(input, tx) : input, tx),
			tx
		);
		return this.get(input.date);
	}

	/**
	 * Brings the people of the latest marked day into a day nobody is marked on yet.
	 * @throws ValidationError when the day already has people or there is nothing to copy.
	 */
	copyPrevious(date: string): WorkDayDto {
		this.assertManage();
		this.audited({ action: 'payroll.day.save', entity: 'work_days' }, (tx) => {
			const instant = this.calendar.instantOf(date);
			const day = this.days.findByDate(instant, tx);
			if (day && this.days.staffIdsOf(day.id, tx).length > 0) {
				throw new ValidationError('В этом дне уже отмечены сотрудники');
			}
			const previous = this.staff
				.byIds(this.days.previousStaffIds(instant, tx), tx)
				.filter((row) => row.isActive)
				.map((row) => row.id);
			if (previous.length === 0) throw new ValidationError('Нет прошлого дня, чтобы скопировать');
			const entries = day ? this.days.entriesOf(day.id, tx) : [];
			return this.write({ date, staffIds: previous, entries }, tx);
		});
		return this.get(date);
	}

	private withSelfMarkedCrew(input: WorkDaySaveInput, tx: Tx): WorkDaySaveInput {
		const day = this.days.findByDate(this.calendar.instantOf(input.date), tx);
		const marks = new Set(day ? this.days.selfMarkedIdsOf(day.id, tx) : []);
		const savedCrew = day ? this.days.carpenterIdsOf(day.id, tx) : [];
		const carpenterLocked = day !== undefined && this.days.carpenterLocked(day.id, tx);
		const historical = day
			? this.days.entriesOf(day.id, tx).filter((entry) => !entry.shopUnitWorkId)
			: [];

		if (
			!carpenterLocked &&
			input.carpenterStaffIds?.some((id) => !marks.has(id) && !savedCrew.includes(id))
		) {
			throw new ValidationError('В столярную бригаду можно добавить только отметившихся в цехе');
		}
		for (const entry of input.entries) {
			const absent = entry.staffIds.filter((id) => !marks.has(id));
			if (absent.length === 0) continue;
			const matchesSavedWork = historical.some(
				(saved) =>
					saved.workTypeId === entry.workTypeId && absent.every((id) => saved.staffIds.includes(id))
			);
			if (!matchesSavedWork)
				throw new ValidationError('Новый исполнитель должен отметиться в цехе');
		}
		return {
			...input,
			staffIds: day ? this.days.staffIdsOf(day.id, tx) : [],
			carpenterStaffIds: carpenterLocked ? savedCrew : (input.carpenterStaffIds ?? savedCrew)
		};
	}

	private write(input: WorkDaySaveInput, tx: Tx) {
		if (input.date > this.calendar.today()) {
			throw new ValidationError('Будущий день отметить нельзя', { field: 'date' });
		}
		const instant = this.calendar.instantOf(input.date);
		this.gate.requireOpen(input.date, tx);
		const day = this.days.findByDate(instant, tx);
		const kept = day ? this.days.entriesOf(day.id, tx) : [];
		const automatic = kept.filter((row) => row.shopUnitWorkId);
		input = this.withAutomaticCrew(input, day?.id, automatic, tx);
		const after = { date: input.date, staffIds: input.staffIds, entries: input.entries };
		if (input.staffIds.length === 0 && input.entries.length === 0) {
			if (day) this.days.delete(day.id, tx);
			return { result: undefined, entityId: day?.id ?? null, after };
		}
		if (input.staffIds.length === 0) {
			throw new ValidationError('Отметьте, кто работал: сумму дня не на кого делить');
		}
		this.assertStaff(input.staffIds, day ? this.days.staffIdsOf(day.id, tx) : [], tx);
		const entries = this.priced(
			input.entries,
			kept.filter((row) => !row.shopUnitWorkId),
			tx
		);
		const totalMinor = dayTotalMinor(entries) + dayTotalMinor(automatic);
		const shares = dayShares(input.staffIds, [...entries, ...automatic]);
		const dayId = this.days.save(
			{ workDate: instant, totalMinor, createdById: this.ctx.userId },
			tx
		);
		this.days.replaceStaff(dayId, input.staffIds, tx, input.carpenterStaffIds);
		this.days.replaceEntries(dayId, entries, tx);
		return { result: undefined, entityId: dayId, after: { ...after, totalMinor, shares } };
	}

	private withAutomaticCrew(
		input: WorkDaySaveInput,
		dayId: number | undefined,
		automatic: readonly { staffIds: number[] }[],
		tx: Tx
	): WorkDaySaveInput {
		const old = dayId ? this.days.carpenterIdsOf(dayId, tx) : [];
		const carpenterStaffIds =
			input.carpenterStaffIds ?? old.filter((id) => input.staffIds.includes(id));
		if (
			dayId &&
			this.days.carpenterLocked(dayId, tx) &&
			(old.length !== carpenterStaffIds.length || old.some((id) => !carpenterStaffIds.includes(id)))
		) {
			throw new ConflictError('Столярная бригада уже подтверждена. Состав дня изменить нельзя');
		}
		if (carpenterStaffIds.some((id) => !input.staffIds.includes(id)))
			throw new ValidationError('Столяр должен быть отмечен среди работавших');
		return {
			...input,
			carpenterStaffIds,
			staffIds: [...new Set([...input.staffIds, ...automatic.flatMap((row) => row.staffIds)])]
		};
	}

	/** A switched-off worker stays on a day they are already on, but cannot be added to one. */
	private assertStaff(staffIds: readonly number[], kept: readonly number[], tx: Tx): void {
		const rows = this.staff.byIds(staffIds, tx);
		const allowed = rows.filter((row) => row.isActive || kept.includes(row.id));
		if (allowed.length !== staffIds.length) {
			throw new ValidationError('Сотрудника нет в справочнике или он выключен', {
				field: 'staffIds'
			});
		}
	}

	/**
	 * A work already on the day keeps its frozen price in all its entries, a new one takes today's
	 * price.
	 */
	private priced(
		input: WorkDaySaveInput['entries'],
		kept: readonly { workTypeId: number; rateMinor: number }[],
		tx: Tx
	) {
		const frozen = new Map(kept.map((entry) => [entry.workTypeId, entry.rateMinor]));
		const types = new Map(
			this.works
				.byIds(
					input.map((entry) => entry.workTypeId),
					tx
				)
				.map((row) => [row.id, row])
		);
		return input.map((entry) => {
			const type = types.get(entry.workTypeId);
			const rateMinor = frozen.get(entry.workTypeId) ?? (type?.isActive ? type.rateMinor : null);
			if (!type || rateMinor === null) {
				throw new ValidationError('Работы нет в списке или она выключена', { field: 'entries' });
			}
			return { ...entry, rateMinor, amountMinor: entry.qty * rateMinor };
		});
	}
}
