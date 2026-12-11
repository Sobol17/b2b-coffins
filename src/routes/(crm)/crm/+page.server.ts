import { resolve } from '$app/paths';
import { requireAction, requireScope } from '$lib/server/auth/guard';
import { PolicyService } from '$lib/server/auth/policy';
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	const actor = requireAction(requireScope(locals.actor, 'crm', url.pathname), 'crm.access');
	if (PolicyService.can(actor, 'reports.read')) {
		const period = new URLSearchParams();
		for (const key of ['from', 'to']) {
			const value = url.searchParams.get(key);
			if (value !== null) period.set(key, value);
		}
		redirect(303, `${resolve('/crm/reports')}${period.size ? `?${period}` : ''}`);
	}
	if (PolicyService.can(actor, 'request.read.any')) redirect(303, resolve('/crm/requests'));
	if (PolicyService.can(actor, 'shop.work')) redirect(303, resolve('/crm/shop'));
	if (PolicyService.can(actor, 'delivery.work')) redirect(303, resolve('/crm/delivery'));
	redirect(303, resolve('/crm/notifications'));
};
