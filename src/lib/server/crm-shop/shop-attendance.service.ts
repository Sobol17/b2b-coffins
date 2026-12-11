import { and, asc, eq, isNotNull, isNull } from 'drizzle-orm';
import { PolicyService } from '../auth/policy';
import { ConflictError } from '../core/errors';
import { BaseService } from '../core/service';
import { database, type Tx } from '../db/client';
import { users } from '../db/schema';
import type { ActorContext } from '$lib/types/actor';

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
	constructor(ctx: ActorContext) {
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
			const startedAt = isPresent ? (current?.startedAt ?? new Date()) : null;
			tx.update(users).set({ workStartedAt: startedAt }).where(eq(users.id, this.ctx.userId)).run();
			return {
				result: undefined,
				entityId: this.ctx.userId,
				before: { isPresent: current?.startedAt != null },
				after: { isPresent }
			};
		});
	}
}
