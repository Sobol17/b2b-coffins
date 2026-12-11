import { expect, test } from '@playwright/test';
import { crmNavLink, login, openCrmMenu } from './fixtures';

test('shell: the CRM entry opens the analytics dashboard for the owner', async ({ page }) => {
	await login(page, 'owner');
	await page.goto('/crm');
	await expect(page).toHaveURL('/crm/reports');
	await expect(page.getByRole('heading', { name: 'Аналитика', level: 1 })).toBeVisible();
	await expect(page.getByTestId('tile-sales')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Динамика продаж' })).toBeVisible();
	await expect(crmNavLink(page, 'Главная')).toHaveCount(0);
	await expect(page.getByRole('main')).toHaveCount(1);

	await page.goto('/crm?from=2020-01-01&to=2020-01-07');
	await expect(page).toHaveURL('/crm/reports?from=2020-01-01&to=2020-01-07');
	await expect(page.getByText('За этот период доставленных заявок нет.')).toBeVisible();
});

test('shell: CRM uses neutral surfaces and keeps primary actions blue', async ({ page }) => {
	await login(page, 'owner');
	await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(250, 250, 250)');
	await expect(
		page.locator('[data-slot="card"]').filter({ has: page.getByTestId('tile-sales') })
	).toHaveCSS('border-top-width', '1px');
	await page.goto('/crm/requests');
	await expect(page.getByRole('link', { name: 'Новая заявка' })).toHaveCSS(
		'background-color',
		'rgb(28, 43, 72)'
	);
	await expect(page.getByRole('searchbox', { name: 'Поиск' })).toBeVisible();

	await page.context().clearCookies();
	await login(page, 'cp_admin');
	await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(208, 226, 245)');
});

test('table pages share the request registry width and align headings and search', async ({
	page
}) => {
	await login(page, 'owner');
	const screens = [
		{ path: '/crm/requests' },
		{ path: '/crm/settings/users' },
		{ path: '/crm/catalog/categories' },
		{ path: '/crm/catalog/options' },
		{ path: '/crm/notifications' },
		{ path: '/crm/finance', scope: '#finance-feed' }
	];

	for (const width of [1720, 390]) {
		await page.setViewportSize({ width, height: 900 });
		let registryBounds: { x: number; width: number } | undefined;

		for (const { path, scope = 'main' } of screens) {
			await page.goto(path);
			const heading = page.getByRole('heading', { level: 1 });
			const section = page.locator(scope);
			const search = section.getByRole('searchbox').first();
			const table = section.locator('[data-slot="data-table"]').first();
			await expect(table, path).toBeVisible();

			const bounds = await table.boundingBox();
			expect(bounds, path).not.toBeNull();
			const { x, width: tableWidth } = bounds!;
			registryBounds ??= { x, width: tableWidth };
			expect({ x, width: tableWidth }, path).toEqual(registryBounds);
			expect((await heading.boundingBox())?.x, path).toBe(x);
			expect((await search.boundingBox())?.x, path).toBe(x);
		}
	}
});

test('table sections use the request registry rhythm for headings and search', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await login(page, 'owner');
	const frame = page.locator('[data-slot="data-table"] > .overflow-x-auto');
	const search = page.getByRole('searchbox');
	const pageHeader = '.crm-table-page > div';

	for (const { path, title, header } of [
		{ path: '/crm/requests', title: 'Заявки', header: pageHeader },
		{ path: '/crm/catalog/categories', title: 'Категории', header: pageHeader },
		{ path: '/crm/prices', title: 'Прайс-листы', header: '.crm-table-section > div' },
		{ path: '/crm/settings/dicts', title: 'Материалы' }
	]) {
		await page.goto(path);
		const tableTitle = page.getByRole('heading', { name: title, exact: true });
		const headingBlock = header ? page.locator(header).filter({ has: tableTitle }) : tableTitle;
		const titleBox = (await headingBlock.boundingBox())!;
		const searchBox = (await search.first().boundingBox())!;
		const tableBox = (await frame.first().boundingBox())!;

		expect(searchBox.y - titleBox.y - titleBox.height, path).toBe(24);
		expect(tableBox.y - searchBox.y - searchBox.height, path).toBe(16);
	}
});

test('shell: the owner sees grouped sections and the current one is marked', async ({ page }) => {
	await login(page, 'owner');
	const nav = page.getByRole('navigation', { name: 'Разделы', exact: true });
	for (const group of ['Работа', 'Учёт', 'Продажи', 'Администрирование']) {
		await expect(nav.getByText(group, { exact: true })).toBeVisible();
	}
	await expect(crmNavLink(page, 'Аналитика')).toHaveAttribute('aria-current', 'page');

	await crmNavLink(page, 'Склад').click();
	await expect(page).toHaveURL(/\/crm\/stock$/);
	await expect(crmNavLink(page, 'Склад')).toHaveAttribute('aria-current', 'page');
	await expect(crmNavLink(page, 'Аналитика')).not.toHaveAttribute('aria-current', 'page');

	// A nested page keeps its section lit, and the deeper link wins over its prefix.
	await page.goto('/crm/settings/users');
	await expect(crmNavLink(page, 'Пользователи')).toHaveAttribute('aria-current', 'page');
	await expect(crmNavLink(page, 'Настройки')).not.toHaveAttribute('aria-current', 'page');
	await expect(page.getByTestId('shell-place')).toContainText('Пользователи');
});

test('shell: the fold state survives a reload', async ({ page }) => {
	await login(page, 'owner');
	await expect(crmNavLink(page, 'Заявки')).toBeVisible();
	await expect(async () => {
		await page.getByRole('button', { name: 'Меню разделов' }).click();
		await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute('data-state', 'collapsed', {
			timeout: 1000
		});
	}).toPass();

	await page.reload();
	await expect(page.locator('[data-slot="sidebar"]')).toHaveAttribute('data-state', 'collapsed');
});

test('shell: a driver sees only the sections of the role and gets 403 on the rest', async ({
	page
}) => {
	await login(page, 'driver');
	await expect(crmNavLink(page, 'Доставка')).toBeVisible();
	for (const name of ['Заявки', 'Каталог', 'Пользователи', 'Журнал']) {
		await expect(crmNavLink(page, name)).toHaveCount(0);
	}
	await expect(crmNavLink(page, 'Аналитика')).toHaveCount(0);
	expect((await page.goto('/crm/reports'))?.status()).toBe(403);
	expect((await page.goto('/crm/settings/users'))?.status()).toBe(403);
});

test('shell: on a phone the sections open as a sheet and close after a tap', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await login(page, 'driver');
	await expect(crmNavLink(page, 'Доставка')).toHaveCount(0);

	await openCrmMenu(page);
	await crmNavLink(page, 'Доставка').click();
	await expect(page).toHaveURL(/\/crm\/delivery$/);
	await expect(crmNavLink(page, 'Доставка')).toHaveCount(0);
});

test('shell: a phone gets a tab bar with the first sections and «Ещё» for the rest', async ({
	page
}) => {
	await page.setViewportSize({ width: 375, height: 812 });
	await login(page, 'owner');
	const bar = page.getByRole('navigation', { name: 'Нижняя навигация' });
	await expect(bar.getByRole('link')).toHaveText(['Аналитика', 'Доска', 'Заявки', 'Цех']);
	await expect(bar.getByRole('link', { name: 'Аналитика' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	// The sheet holds the sections, so the header needs no second button for it.
	await expect(page.getByRole('button', { name: 'Меню разделов' })).toBeHidden();

	await bar.getByRole('link', { name: 'Заявки' }).click();
	await expect(page).toHaveURL(/\/crm\/requests$/);
	await expect(bar.getByRole('link', { name: 'Заявки' })).toHaveAttribute('aria-current', 'page');

	await openCrmMenu(page);
	await crmNavLink(page, 'Склад').click();
	await expect(page).toHaveURL(/\/crm\/stock$/);
	// A section outside the bar lights «Ещё» instead of a tab.
	await expect(bar.getByRole('link', { name: 'Заявки' })).not.toHaveAttribute('aria-current');
});

test('shell: the tab bar stays off a desktop screen', async ({ page }) => {
	await login(page, 'owner');
	await expect(page.getByRole('navigation', { name: 'Нижняя навигация' })).toBeHidden();
});
