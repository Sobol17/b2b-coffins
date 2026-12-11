import { expect, test } from '@playwright/test';
import { enterRequest } from './crm-flow';
import { login, purchaseMoneyKeys, pickRowAction } from './fixtures';
import { e2eDb, emptyShelf, shopSync, stockUp } from './transitions';

test('the CRM registry keeps search above the results on a phone', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await login(page, 'manager');
	await page.goto('/crm/requests');
	const search = page.getByRole('searchbox', { name: 'Поиск' });
	await expect(search).toBeVisible();
	await expect(page.locator('[data-slot="card"] [data-slot="data-table"]')).toHaveCount(0);
	await search.fill('missing-registry-request');
	await expect(page).toHaveURL(/[?&]search=missing-registry-request(?:&|$)/);
	await expect(page.getByRole('cell', { name: 'Заявок нет' })).toBeVisible();
});

test('C4 DoD: a manager takes a request from entry to ready in the CRM, changes after the launch land in history', async ({
	page
}) => {
	const deceased = `Петров Пётр ${Date.now()}`;
	await login(page, 'manager');
	const number = await enterRequest(page, deceased);
	emptyShelf(e2eDb(), number);

	// Nothing on the shelf: the move into work sends the pieces to the carpenter (tech.md §20.4).
	await page.getByRole('button', { name: 'Принять в работу' }).click();
	await expect(page.locator('[data-slot="badge"]').filter({ hasText: 'В работе' })).toBeVisible();
	await expect(page.getByTestId('line-shop')).toContainText('Столяр: сделано 0 из 1');

	// After the launch the reason is required and goes into history with the change.
	await pickRowAction(
		page,
		page.getByRole('table', { name: 'Позиция заявки' }).getByTestId('data-table-row').first(),
		'Изменить'
	);
	const dialog = page.getByRole('dialog');
	await dialog.getByLabel('Штук').fill('3');
	await dialog.getByLabel('Причина изменения').fill('Клиент попросил ещё два');
	await dialog.getByRole('button', { name: 'Сохранить' }).click();
	await expect(page.getByTestId('request-history')).toContainText('Клиент попросил ещё два');
	await expect(page.getByTestId('request-history')).toContainText('→ 3');

	// The added pieces follow to the carpenter; nobody readies the request by hand.
	await expect(page.getByTestId('line-shop')).toContainText('Столяр: сделано 0 из 3');
	await expect(page.getByRole('button', { name: 'Заявка собрана' })).toHaveCount(0);

	// Stock that turns up covers the request: the system readies it and calls the pieces back.
	stockUp(e2eDb(), number);
	expect(shopSync().ok).toBe(true);
	await page.reload();
	await expect(
		page.locator('[data-slot="badge"]').filter({ hasText: 'Готов к выдаче' })
	).toBeVisible();
	await expect(page.getByRole('button', { name: 'Добавить позицию' })).toHaveCount(0);

	await page.goto(`/crm/requests?search=${encodeURIComponent(deceased)}`);
	await expect(page.getByTestId('data-table-row')).toHaveCount(1);
	await expect(page.getByTestId('data-table-row')).toContainText('Готов к выдаче');
});

test('C4: the board shows the request in its column and a dropped card asks the state machine', async ({
	page
}) => {
	await login(page, 'manager');
	const number = await enterRequest(page, `Сидоров Сидор ${Date.now()}`);
	await page.goto(`/crm/board?search=${encodeURIComponent(number)}`);
	const board = page.getByTestId('request-board');
	const card = board.locator('[data-slot="kanban-card"]').filter({ hasText: number });
	await expect(card).toHaveAttribute('data-status', 'new');

	const handle = card.getByRole('button', { name: `Перетащить заявку ${number}` });
	const destination = board.locator('[data-status="in_work"] [data-slot="kanban-dropzone"]');
	await expect(page.getByRole('link', { name: 'Реестр', exact: true })).toHaveCount(0);
	await expect(page.getByRole('searchbox', { name: 'Поиск' })).toBeVisible();
	await page.getByRole('button', { name: 'Фильтры' }).click();
	await expect(page.getByText('Приоритет', { exact: true })).toBeVisible();
	await expect(page.getByText('Внимание', { exact: true })).toHaveCount(0);
	await page.getByRole('button', { name: 'Фильтры' }).click();

	await handle.focus();
	await page.keyboard.press('Space');
	await expect(destination).toHaveAttribute('tabindex', '0');
	await destination.focus();
	await expect(destination.locator('[data-slot="kanban-card"]')).toContainText(number);
	await page.keyboard.press('Escape');
	await expect(destination.locator('[data-slot="kanban-card"]')).toHaveCount(0);
	await expect(card).toHaveAttribute('data-status', 'new');

	const from = await handle.boundingBox();
	const to = await destination.boundingBox();
	if (!from || !to) throw new Error('Kanban drag target unavailable');
	await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
	await page.mouse.down();
	await page.mouse.move(to.x + to.width / 2, to.y + 35, { steps: 20 });
	await expect(destination.locator('[data-is-dnd-shadow-item-hint]')).toHaveCount(1);
	await page.mouse.up();
	await expect(card).toHaveAttribute('data-status', 'in_work');
	await card.getByRole('link').focus();
	await page.keyboard.press('ArrowRight');
	await expect(page.getByText('Недостаточно прав для этого действия')).toBeVisible();
	await expect(card).toHaveAttribute('data-status', 'in_work');

	await card.getByRole('link').click();
	await expect(page.getByTestId('request-number')).toHaveText(number);
});

test('a keyboard drop commits the request only when confirmed', async ({ page }) => {
	await login(page, 'manager');
	const number = await enterRequest(page, `Клавиатура ${Date.now()}`);
	await page.goto(`/crm/board?search=${encodeURIComponent(number)}`);
	const board = page.getByTestId('request-board');
	const destination = board.getByRole('list', { name: 'В работе' });
	const handle = board.getByRole('button', { name: `Перетащить заявку ${number}` });
	await expect(handle).toBeVisible();
	await handle.press('Space');
	await expect(destination).toHaveAttribute('tabindex', '0');
	await destination.focus();
	await expect(destination.getByText(number)).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(destination.locator('[data-slot="kanban-card"]')).toHaveAttribute(
		'data-status',
		'in_work'
	);
});

test('C4: the registry hides XLSX export and the direct URL remains usable', async ({ page }) => {
	await login(page, 'manager');
	await page.goto('/crm/requests?status=new');
	await expect(page.getByRole('link', { name: 'Выгрузить XLSX' })).toHaveCount(0);
	const sheet = await page.request.get('/crm/requests/export.xlsx?status=new');
	expect(sheet.ok()).toBe(true);
	expect(sheet.headers()['content-type']).toContain('spreadsheetml');
	// An XLSX file is a zip archive: it starts with the PK signature.
	expect((await sheet.body()).subarray(0, 2).toString()).toBe('PK');
});

test('C4: the crew and the portal get 403 on the workshop screens', async ({ page }) => {
	await login(page, 'carpenter');
	for (const path of ['/crm/board', '/crm/requests', '/crm/requests/new', '/crm/requests/1']) {
		const response = await page.goto(path);
		expect(response?.status()).toBe(403);
	}
	const sheet = await page.request.get('/crm/requests/export.xlsx');
	expect(sheet.status()).toBe(403);
	await page.context().clearCookies();

	await login(page, 'cp_employee');
	const answer = await page.goto('/crm/requests');
	expect(answer?.status()).toBe(403);
	expect(purchaseMoneyKeys(await page.content())).toEqual([]);
});
