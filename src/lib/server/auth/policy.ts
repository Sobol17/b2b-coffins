import { checkTransition, type TransitionInput } from '$lib/domain/request/state-machine';
import type { ActorContext } from '$lib/types/actor';
import {
	CRM_ROLES,
	PORTAL_ROLES,
	WORK_ROLES,
	type RoleCode,
	type Scope,
	type WorkRole
} from '$lib/types/roles';

export const ACTIONS = [
	'portal.access',
	'crm.access',
	'catalog.read',
	'catalog.manage',
	'catalog.cost.read',
	'request.create',
	'request.read.own',
	'request.read.any',
	'request.assign',
	'request.payment.mark',
	'counterparty.manage',
	'counterparty.staff.manage',
	'prices.manage',
	'stock.read',
	'stock.manage',
	'delivery.work',
	'payroll.read',
	'payroll.manage',
	'payroll.self.read',
	'reports.read',
	'charity.manage',
	'settings.manage',
	'audit.read',
	// Counterparty questions (tech.md v1.57): the own fence of P6 in the portal, all in the workshop.
	'support.own',
	'support.any',
	// The owner's money page (tech.md v1.58): income, expenses and the feed.
	'finance.manage',
	// The stations of the shop (tech.md §20.4): a shop role works its own, the heads any.
	'shop.work',
	'shop.crew.manage'
] as const;
export type Action = (typeof ACTIONS)[number];

/**
 * Role to action matrix. Hiding a button is cosmetics; this table is what actually decides,
 * and every mutating route calls it before it touches a service.
 */
// The shop crew reads the warehouse and works its station; payroll pays them.
const SHOP_GRANTS: readonly Action[] = [
	'crm.access',
	'catalog.read',
	'request.read.own',
	'stock.read',
	'shop.work',
	'payroll.self.read'
];

const GRANTS: Readonly<Record<RoleCode, readonly Action[]>> = {
	// Owner holds every action except the portal ones: that contour belongs to counterparties, and
	// the agency price is the counterparty's own number, not a workshop setting.
	owner: ACTIONS.filter(
		(action) => action !== 'portal.access' && action !== 'prices.manage' && action !== 'support.own'
	),
	manager: [
		'crm.access',
		'catalog.read',
		'catalog.manage',
		// The administrator fills the cost of a variant in by hand (tech.md v1.48).
		'catalog.cost.read',
		'request.read.any',
		'request.create',
		'request.assign',
		'request.payment.mark',
		'counterparty.manage',
		'counterparty.staff.manage',
		'stock.read',
		'stock.manage',
		'delivery.work',
		'payroll.read',
		'payroll.manage',
		'payroll.self.read',
		'support.any',
		'shop.work',
		'shop.crew.manage'
	],
	lead_carpenter: [...SHOP_GRANTS, 'shop.crew.manage'],
	carpenter: SHOP_GRANTS,
	grinder: SHOP_GRANTS,
	painter: SHOP_GRANTS,
	upholsterer: SHOP_GRANTS,
	// The delivery screen of C6: loading and «Доставлено» (tech.md v1.43).
	driver: ['crm.access', 'request.read.own', 'delivery.work', 'payroll.self.read'],
	cp_admin: [
		'portal.access',
		'catalog.read',
		'request.create',
		'request.read.own',
		'counterparty.staff.manage',
		'prices.manage',
		'support.own'
	],
	cp_employee: [
		'portal.access',
		'catalog.read',
		'request.create',
		'request.read.own',
		'support.own'
	]
} as const;

/** The access right of the actor's own contour: what a screen both contours share asks for. */
export function contourAccess(actor: Pick<ActorContext, 'scope'>): Action {
	return actor.scope === 'crm' ? 'crm.access' : 'portal.access';
}

/** Roles that must never see a price field, on any screen or in any response body. */
const PRICE_BLIND_ROLES: readonly RoleCode[] = [
	'cp_employee',
	'lead_carpenter',
	'carpenter',
	'grinder',
	'painter',
	'upholsterer',
	'driver'
];

export class PolicyService {
	/**
	 * Stations the actor works (tech.md §19): the own shop roles in floor order, all four for a head
	 * of the workshop. A visit of any other station answers 403.
	 */
	static stationsOf(actor: Pick<ActorContext, 'roles'>): WorkRole[] {
		if (actor.roles.includes('owner') || actor.roles.includes('manager')) return [...WORK_ROLES];
		return WORK_ROLES.filter(
			(station) =>
				actor.roles.includes(station) ||
				(station === 'carpenter' && actor.roles.includes('lead_carpenter'))
		);
	}

	static can(actor: Pick<ActorContext, 'roles'>, action: Action): boolean {
		return actor.roles.some((role) => GRANTS[role].includes(action));
	}

	static scopeOf(roles: readonly RoleCode[]): Scope {
		return roles.some((role) => (CRM_ROLES as readonly RoleCode[]).includes(role))
			? 'crm'
			: 'portal';
	}

	static canSeePrices(roles: readonly RoleCode[]): boolean {
		return roles.length > 0 && roles.every((role) => !PRICE_BLIND_ROLES.includes(role));
	}

	static canSeeCost(roles: readonly RoleCode[]): boolean {
		return roles.includes('owner') || roles.includes('manager');
	}

	/** The administrator of a counterparty reads its whole history, an employee only the own (P6). */
	static seesWholeCounterparty(actor: Pick<ActorContext, 'roles'>): boolean {
		return actor.roles.includes('cp_admin');
	}

	static isPortalRole(role: RoleCode): boolean {
		return (PORTAL_ROLES as readonly RoleCode[]).includes(role);
	}

	/** Status moves go through the domain table, so the server and the UI cannot drift apart. */
	static canTransition(input: TransitionInput): boolean {
		return checkTransition(input).ok;
	}
}
