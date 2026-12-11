import { error, fail } from '@sveltejs/kit';
import { requireAction, requireScope } from '$lib/server/auth/guard';
import { actionFailure, formAction, orHttpStatus } from '$lib/server/core/http';
import { ShopAttendanceService } from '$lib/server/crm-shop/shop-attendance.service';
import { ShopCarpenterCrewService } from '$lib/server/crm-shop/shop-carpenter-crew.service';
import { ShopService } from '$lib/server/crm-shop/shop.service';
import { ShopTaskService } from '$lib/server/crm-shop/shop-task.service';
import { ShopUnitService } from '$lib/server/crm-shop/shop-unit.service';
import { PolicyService } from '$lib/server/auth/policy';
import type { ActorContext } from '$lib/types/actor';
import {
	shopCrewSchema,
	shopProgressSchema,
	shopTaskIdSchema,
	shopTaskSchema,
	shopUnitSchema
} from '$lib/validation/crm-shop';
import type { Actions, PageServerLoad } from './$types';

// Layout guards do not run for actions, so every entry point checks the contour and the right.
function taskIdOf(id: string): number {
	const parsed = shopTaskIdSchema.safeParse(id);
	if (!parsed.success) error(404, { code: 'not_found', message: 'Визит не найден' });
	return parsed.data;
}

function worker(locals: App.Locals, url: URL): ActorContext {
	return requireAction(requireScope(locals.actor, 'crm', url.pathname), 'shop.work');
}

export const load: PageServerLoad = ({ locals, params, url }) => {
	const actor = worker(locals, url);
	const id = taskIdOf(params.id);
	return {
		task: orHttpStatus(() => new ShopService(actor).task(id)),
		carpenterCrew: orHttpStatus(() => new ShopCarpenterCrewService(actor).state(id)),
		attendance: new ShopAttendanceService(actor).current(),
		canManual: PolicyService.can(actor, 'payroll.manage')
	};
};

export const actions = {
	crew: async ({ locals, params, request, url }) => {
		const actor = requireAction(worker(locals, url), 'shop.crew.manage');
		const selected = shopCrewSchema.safeParse((await request.formData()).getAll('userId'));
		if (!selected.success) return fail(422, { formError: 'Проверьте выбранный состав столяров' });
		try {
			new ShopCarpenterCrewService(actor).save(taskIdOf(params.id), selected.data);
			return { action: 'crew' as const };
		} catch (err) {
			return actionFailure(err);
		}
	},
	takeUnit: ({ locals, params, request, url }) => {
		const actor = worker(locals, url);
		return formAction(request, 'takeUnit', shopUnitSchema, ({ unitId }) =>
			new ShopUnitService(actor).take(unitId, taskIdOf(params.id))
		);
	},
	completeUnit: ({ locals, params, request, url }) => {
		const actor = worker(locals, url);
		return formAction(request, 'completeUnit', shopUnitSchema, ({ unitId }) =>
			new ShopUnitService(actor).complete(unitId, taskIdOf(params.id))
		);
	},
	take: ({ locals, params, request, url }) => {
		const actor = worker(locals, url);
		return formAction(
			request,
			'take',
			shopTaskSchema,
			({ taskId }) => new ShopTaskService(actor).take(taskId),
			{ taskId: params.id }
		);
	},
	progress: ({ locals, request, url }) => {
		const actor = worker(locals, url);
		return formAction(request, 'progress', shopProgressSchema, (input) =>
			new ShopTaskService(actor).progress(input)
		);
	}
} satisfies Actions;
