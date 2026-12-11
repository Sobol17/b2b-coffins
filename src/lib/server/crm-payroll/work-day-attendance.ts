import { ValidationError } from '../core/errors';
import type { Tx } from '../db/client';
import { ShopUnitWorkRepository } from '../crm-shop/shop-unit-work.repository';
import type { WorkDaySaveInput } from '$lib/validation/crm-payroll';
import type { PayrollCalendar } from './payroll-calendar';
import type { PayrollStaffRepository } from './payroll-staff.repository';
import type { WorkDayRepository } from './work-day.repository';

type PendingWorks = ReturnType<ShopUnitWorkRepository['pending']>;

export class WorkDayAttendance {
	constructor(
		private readonly calendar: PayrollCalendar,
		private readonly days: WorkDayRepository,
		private readonly staff: PayrollStaffRepository,
		private readonly shop = new ShopUnitWorkRepository()
	) {}

	/** A prior shop job records its worker even if payroll never received that day's attendance. */
	historicalCarpenterIds(
		date: string,
		rosterSize: number,
		pending?: PendingWorks,
		tx?: Tx
	): number[] {
		if (rosterSize > 0 || date >= this.calendar.today()) return [];
		const instant = this.calendar.instantOf(date);
		const works = pending ?? this.shop.pending(instant, this.calendar.endOfDay(date), tx);
		const candidates = works
			.filter(({ work }) => work.station === 'carpenter')
			.map(({ work }) => work.staffId);
		return this.staff
			.byIds(candidates, tx)
			.filter((person) => person.isActive && !person.firedAt)
			.map((person) => person.id);
	}

	formStaffIds(date: string): number[] {
		const day = this.days.findByDate(this.calendar.instantOf(date));
		const marks = day ? this.days.selfMarkedIdsOf(day.id) : [];
		const crew = day ? this.days.carpenterIdsOf(day.id) : [];
		const entries = day ? this.manualEntries(day.id) : [];
		return [
			...new Set([
				...marks,
				...crew,
				...this.historicalCarpenterIds(date, marks.length + crew.length),
				...entries.flatMap((entry) => entry.staffIds)
			])
		];
	}

	withRecordedCrew(input: WorkDaySaveInput, tx: Tx): WorkDaySaveInput {
		const day = this.days.findByDate(this.calendar.instantOf(input.date), tx);
		const marks = new Set(day ? this.days.selfMarkedIdsOf(day.id, tx) : []);
		const savedCrew = day ? this.days.carpenterIdsOf(day.id, tx) : [];
		const locked = day !== undefined && this.days.carpenterLocked(day.id, tx);
		const carpenterStaffIds = locked ? savedCrew : (input.carpenterStaffIds ?? savedCrew);
		const previousWorkers = this.historicalCarpenterIds(
			input.date,
			marks.size + savedCrew.length,
			undefined,
			tx
		);
		const allowedCrew = new Set([...marks, ...savedCrew, ...previousWorkers]);

		if (carpenterStaffIds.some((id) => !allowedCrew.has(id))) {
			throw new ValidationError(
				'В столярную бригаду можно добавить только отметившихся в цехе или исполнителей сохранённых работ'
			);
		}
		this.assertManualCrew(input, marks, day ? this.manualEntries(day.id, tx) : []);
		const present = day ? this.days.staffIdsOf(day.id, tx) : [];
		return {
			...input,
			staffIds: [...new Set([...present, ...carpenterStaffIds])],
			carpenterStaffIds
		};
	}

	private manualEntries(dayId: number, tx?: Tx) {
		return this.days.entriesOf(dayId, tx).filter((entry) => !entry.shopUnitWorkId);
	}

	private assertManualCrew(
		input: WorkDaySaveInput,
		marks: ReadonlySet<number>,
		historical: ReturnType<WorkDayRepository['entriesOf']>
	): void {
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
	}
}
