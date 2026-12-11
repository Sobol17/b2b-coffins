import { and, asc, eq, isNotNull, isNull } from 'drizzle-orm';
import { PolicyService } from '../auth/policy';
import { ConflictError } from '../core/errors';
import { BaseService } from '../core/service';
import { database, type Tx } from '../db/client';
import { users } from '../db/schema';
import { PayrollCalendar } from '../crm-payroll/payroll-calendar';
import { PayrollPeriodGate } from '../crm-payroll/payroll-period-gate';
import { PayrollStaffRepository } from '../crm-payroll/payroll-staff.repository';
import { WorkDayRepository } from '../crm-payroll/work-day.repository';
import type { ActorContext } from '$lib/types/actor';
import { WORK_ROLES } from '$lib/types/roles';

export const activeWorkshopUsers = and(
	eq(users.scope, 'crm'),
	eq(users.isActive, true),
	eq(users.isServiceAdmin, false),
	isNull(users.deletedAt)
);

function presence(userId: number, tx?: Tx) {
	return (tx ?? database)
		.select({ startedAt: users.workStartedAt })
		.from(users)
		.where(and(activeWorkshopUsers, eq(users.id, userId)))
		.get();
}

export class ShopAttendanceService extends BaseService {
	constructor(
		ctx: ActorContext,
		private readonly calendar = new PayrollCalendar()
	) {
		super(ctx);
		this.assert(ctx.scope === 'crm' && PolicyService.can(ctx, 'shop.work'), 'shop.work');
	}

	static requirePresent(userId: number, tx: Tx): void {
		if (!presence(userId, tx)?.startedAt)
			throw new ConflictError('Сначала нажмите «Я на работе» в разделе «Цех»');
	}

	current() {
		const current = presence(this.ctx.userId);
		return { mayMark: current !== undefined, isPresent: current?.startedAt != null };
	}

	state() {
		return {
			...this.current(),
			present: PolicyService.can(this.ctx, 'payroll.manage')
				? database
						.select({ id: users.id, fullName: users.fullName })
						.from(users)
						.where(and(activeWorkshopUsers, isNotNull(users.workStartedAt)))
						.orderBy(asc(users.fullName), asc(users.id))
						.all()
				: null
		};
	}

	mark(isPresent: boolean): void {
		this.audited({ action: 'shop.attendance', entity: 'users' }, (tx) => {
			const current = presence(this.ctx.userId, tx);
			this.assert(current !== undefined, 'shop.attendance');
			const startedAt = isPresent ? (current?.startedAt ?? this.calendar.moment()) : null;
			tx.update(users).set({ workStartedAt: startedAt }).where(eq(users.id, this.ctx.userId)).run();
			if (startedAt && !current?.startedAt) this.recordPayrollAttendance(startedAt, tx);
			return {
				result: undefined,
				entityId: this.ctx.userId,
				before: { isPresent: current?.startedAt != null },
				after: { isPresent }
			};
		});
	}

	private recordPayrollAttendance(startedAt: Date, tx: Tx): void {
		const date = this.calendar.dateOf(startedAt);
		const gate = new PayrollPeriodGate(this.calendar);
		const period = gate.find(date, tx);
		if (period && period.status !== 'open') return;

		const payroll = new PayrollStaffRepository();
		payroll.syncAccount(this.ctx.userId, this.ctx.roles, tx);
		const linked = payroll.forUser(this.ctx.userId, tx);
		const worksAtStation =
			this.ctx.roles.includes('lead_carpenter') ||
			WORK_ROLES.some((role) => this.ctx.roles.includes(role));
		const staff =
			linked ?? (worksAtStation ? payroll.ensureForUser(this.ctx.userId, tx) : undefined);
		if (!staff?.isActive || staff.firedAt) return;

		gate.requireOpen(date, tx);
		new WorkDayRepository().recordAttendance(
			this.calendar.instantOf(date),
			staff.id,
			this.ctx.userId,
			tx
		);
	}
}
