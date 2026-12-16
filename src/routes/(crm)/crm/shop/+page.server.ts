import { requireAction, requireScope } from '$lib/server/auth/guard';
import { formAction } from '$lib/server/core/http';
import { ShopAttendanceService } from '$lib/server/crm-shop/shop-attendance.service';
import { shopAttendanceSchema } from '$lib/validation/crm-shop';
import type { Actions } from './$types';

export const actions = {
	attendance: ({ locals, url, request }) => {
		const actor = requireAction(requireScope(locals.actor, 'crm', url.pathname), 'shop.work');
		return formAction(request, 'attendance', shopAttendanceSchema, ({ present }) =>
			new ShopAttendanceService(actor).mark(present === 'yes')
		);
	}
} satisfies Actions;
