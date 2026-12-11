import { expect, type Locator, type Page } from '@playwright/test';

/** Same credentials the seed writes, so e2e and dev never drift onto different data. */
export const ACCOUNTS = {
	owner: { email: 'owner@workshop.example', password: 'Crm!Owner1', scope: 'crm' },
	manager: { email: 'manager@workshop.example', password: 'Crm!Manager1', scope: 'crm' },
	carpenter: { email: 'carpenter@workshop.example', password: 'Crm!Carp1', scope: 'crm' },
	grinder: { email: 'grinder@workshop.example', password: 'Crm!Grind1', scope: 'crm' },
	painter: { email: 'painter@workshop.example', password: 'Crm!Paint1', scope: 'crm' },
	upholsterer: { email: 'upholsterer@workshop.example', password: 'Crm!Uphol1', scope: 'crm' },
	driver: { email: 'driver@workshop.example', password: 'Crm!Driver1', scope: 'crm' },
	cp_admin: { email: 'admin@ritual-service.example', password: 'Portal!Admin1', scope: 'portal' },
	cp_employee: {
		email: 'employee@ritual-service.example',
		password: 'Portal!Empl1',
		scope: 'portal'
	}
} as const satisfies Record<string, { email: string; password: string; scope: 'portal' | 'crm' }>;

export type RoleKey = keyof typeof ACCOUNTS;

/** Administrator of the second seeded counterparty: the stranger for row-level checks. */
export const OTHER_COUNTERPARTY_ADMIN = {
	email: 'admin@pamyat.example',
	password: 'Portal!Admin2'
} as const;

export async function loginAs(page: Page, account: { email: string; password: string }) {
	await page.goto('/login');
	await page.fill('input[name="identifier"]', account.email);
	await page.fill('input[name="password"]', account.password);
	await page.click('button[type="submit"]');
	await page.waitForURL('/portal');
}

/** Accounts the suite mutates. global-setup rewrites them before every run. */
export const TEMP_ACCOUNTS = {
	mustChange: { email: 'temp.change@workshop.example', password: 'Temp!Access1' },
	lockout: { email: 'temp.lock@workshop.example', password: 'Temp!Access2' },
	weakChange: { email: 'temp.weak@workshop.example', password: 'Temp!Access3' }
} as const;

export const HOME_BY_ROLE: Readonly<Record<RoleKey, string>> = {
	owner: '/crm/reports',
	manager: '/crm/board',
	carpenter: '/crm/shop',
	grinder: '/crm/shop',
	painter: '/crm/shop',
	upholsterer: '/crm/shop',
	driver: '/crm/delivery',
	cp_admin: '/portal',
	cp_employee: '/portal'
};

export async function login(page: Page, role: RoleKey): Promise<void> {
	const account = ACCOUNTS[role];
	await page.goto('/login');
	await page.fill('input[name="identifier"]', account.email);
	await page.fill('input[name="password"]', account.password);
	await page.click('button[type="submit"]');
	await page.waitForURL(HOME_BY_ROLE[role]);
}

export async function recordShopAttendance(
	page: Page,
	role: 'carpenter' | 'grinder' | 'painter'
): Promise<string> {
	await page.context().clearCookies();
	await login(page, role);
	const start = page.getByRole('button', { name: 'Я на работе', exact: true });
	const finish = page.getByRole('button', { name: 'Я закончил работу', exact: true });
	await expect(start.or(finish)).toBeVisible();
	if (await finish.isVisible()) {
		await finish.click();
		await expect(start).toBeVisible();
	}
	await start.click();
	await expect(finish).toBeVisible();
	return (await page.getByTestId('actor-name').textContent())!.trim();
}

/** A section link of the CRM sidebar, including on screens that link to the same section. */
export const crmNavLink = (page: Page, name: string) =>
	page
		.getByRole('navigation', { name: 'Разделы', exact: true })
		.getByRole('link', { name, exact: true });

/** On a phone the sections sit in a sheet behind «Ещё». The click is retried until hydration wires it. */
export async function openCrmMenu(page: Page): Promise<void> {
	await expect(async () => {
		await page
			.getByRole('navigation', { name: 'Нижняя навигация' })
			.getByRole('button', { name: 'Ещё' })
			.click();
		await expect(page.getByRole('navigation', { name: 'Разделы', exact: true })).toBeVisible({
			timeout: 1000
		});
	}).toPass();
}

/**
 * Events of an earlier spec are fanned out in the background and may land seconds later. A spec
 * that counts the bell waits for the queue to drain first, or a stray event counts as its own.
 */
export async function queueIdle(page: Page): Promise<void> {
	await expect
		.poll(
			async () => {
				const health = (await (await page.request.get('/api/health')).json()) as {
					queue: { pending: number; running: number };
				};
				return health.queue.pending + health.queue.running;
			},
			{ timeout: 15_000 }
		)
		.toBe(0);
}

/** The bell of both contours. A click before hydration does nothing, so it is repeated. */
export async function openBell(page: Page): Promise<void> {
	const panel = page.getByRole('heading', { name: 'Уведомления', level: 2 });
	await expect(async () => {
		if (!(await panel.isVisible())) await page.getByTestId('bell-button').click();
		await expect(panel).toBeVisible({ timeout: 1000 });
	}).toPass();
}

/** The portal logs out from the profile side menu, the CRM from its sidebar. */
export async function logout(page: Page): Promise<void> {
	if (new URL(page.url()).pathname.startsWith('/portal')) await page.goto('/portal/profile');
	await page.click('button:has-text("Выйти")');
	await page.waitForURL('/login');
}

/**
 * Money keys of a server answer that a role without prices must never receive (tech.md 8.1).
 * An agency price is the counterparty's own number and the `public` keys are the fund's public
 * figures (v1.18), so both prefixes are allowed.
 */
export function purchaseMoneyKeys(body: string): string[] {
	return [...body.matchAll(/"([A-Za-z]*Minor)"/g)]
		.map(([, key]) => key ?? '')
		.filter((key) => !key.startsWith('agency') && !key.startsWith('public'));
}

export const rowActionsOf = (row: Locator) => row.getByRole('button', { name: /^Действия: / });

export async function pickRowAction(
	page: Page,
	row: Locator,
	name: string | RegExp
): Promise<void> {
	await rowActionsOf(row).click();
	await page.getByRole('menu').getByRole('menuitem', { name }).click();
}
