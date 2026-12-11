import { and, asc, eq, inArray } from 'drizzle-orm';
import { PolicyService } from '../auth/policy';
import { ValidationError } from '../core/errors';
import { database, type Tx } from '../db/client';
import { requests, roles, userRoles, users } from '../db/schema';
import { activeWorkshopUsers } from './shop-attendance.service';
import { ShopBaseService } from './shop-base.service';
import type { ActorContext } from '$lib/types/actor';

function carpenters(tx?: Tx) {
	return (tx ?? database)
		.selectDistinct({ id: users.id, fullName: users.fullName, startedAt: users.workStartedAt })
		.from(users)
		.innerJoin(userRoles, eq(userRoles.userId, users.id))
		.innerJoin(roles, eq(roles.id, userRoles.roleId))
		.where(and(activeWorkshopUsers, inArray(roles.code, ['carpenter', 'lead_carpenter'])))
		.orderBy(asc(users.fullName), asc(users.id))
		.all();
}

function selectedByPresence(people: ReturnType<typeof carpenters>): number[] {
	return people.filter((person) => person.startedAt !== null).map((person) => person.id);
}

export class ShopCarpenterCrewService extends ShopBaseService {
	constructor(ctx: ActorContext) {
		super(ctx);
	}

	static initialize(requestId: number, tx: Tx): void {
		const request = tx
			.select({ crew: requests.carpenterCrew })
			.from(requests)
			.where(eq(requests.id, requestId))
			.get();
		if (request?.crew === null)
			tx.update(requests)
				.set({ carpenterCrew: selectedByPresence(carpenters(tx)) })
				.where(eq(requests.id, requestId))
				.run();
	}

	state(taskId: number) {
		const task = this.requireTask(taskId);
		if (task.station !== 'carpenter' || !PolicyService.can(this.ctx, 'shop.crew.manage'))
			return null;
		const people = carpenters();
		const stored = database
			.select({ crew: requests.carpenterCrew })
			.from(requests)
			.where(eq(requests.id, task.requestId))
			.get()?.crew;
		const active = new Set(people.map(({ id }) => id));
		const previous = (stored ?? []).filter((id) => !active.has(id));
		const historical = previous.length
			? database
					.select({ id: users.id, fullName: users.fullName })
					.from(users)
					.where(and(eq(users.isServiceAdmin, false), inArray(users.id, previous)))
					.all()
			: [];
		return {
			people: [
				...people.map(({ id, fullName }) => ({ id, fullName, active: true })),
				...historical.map(({ id, fullName }) => ({ id, fullName, active: false }))
			],
			selected:
				stored?.filter((id) => active.has(id) || historical.some((person) => person.id === id)) ??
				selectedByPresence(people)
		};
	}

	save(taskId: number, userIds: readonly number[]): void {
		this.assert(PolicyService.can(this.ctx, 'shop.crew.manage'), 'shop.crew.manage');
		this.audited({ action: 'shop.carpenter_crew', entity: 'requests' }, (tx) => {
			const task = this.requireTask(taskId, tx);
			this.assert(task.station === 'carpenter', 'shop.crew.manage');
			const selected = [...new Set(userIds)];
			const available = new Set(carpenters(tx).map((person) => person.id));
			const previous = tx
				.select({ crew: requests.carpenterCrew })
				.from(requests)
				.where(eq(requests.id, task.requestId))
				.get()?.crew;
			if (selected.some((id) => !available.has(id) && !previous?.includes(id)))
				throw new ValidationError('Выберите действующих столяров из списка');
			tx.update(requests)
				.set({ carpenterCrew: selected })
				.where(eq(requests.id, task.requestId))
				.run();
			return {
				result: undefined,
				entityId: task.requestId,
				before: { userIds: previous ?? null },
				after: { userIds: selected }
			};
		});
	}
}
