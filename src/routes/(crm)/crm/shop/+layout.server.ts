import { requireAction, requireScope } from '$lib/server/auth/guard';
import { PolicyService } from '$lib/server/auth/policy';
import { orHttpStatus } from '$lib/server/core/http';
import { ShopAttendanceService } from '$lib/server/crm-shop/shop-attendance.service';
import { ShopService } from '$lib/server/crm-shop/shop.service';
import { shopSearchSchema, shopStationSchema } from '$lib/validation/crm-shop';
import { definedProps } from '$lib/utils/props';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, url, params }) => {
	const actor = requireAction(requireScope(locals.actor, 'crm', url.pathname), 'shop.work');
	const panelEnabled = PolicyService.can(actor, 'payroll.manage');
	if (params.id && (!panelEnabled || url.searchParams.get('panel') !== '1')) return { board: null };
	const search = shopSearchSchema.parse(url.searchParams.get('q') ?? undefined);
	const stations = PolicyService.stationsOf(actor);
	const station = shopStationSchema.parse(url.searchParams.get('station') ?? undefined);
	return {
		board: {
			panelEnabled,
			attendance: new ShopAttendanceService(actor).state(),
			search: search ?? '',
			station: station ?? null,
			stations,
			shop: orHttpStatus(() => new ShopService(actor).overview(definedProps({ search, station })))
		}
	};
};
