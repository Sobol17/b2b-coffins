import { expect, test, type Page } from '@playwright/test';
import { ACCOUNTS, login, logout } from './fixtures';

const ORIGIN = 'http://localhost:4173';
const OWN_PASSWORD = 'Ochen!Nadezhnyi9';

async function signIn(page: Page, email: string, password: string): Promise<void> {
	await page.goto('/login');
	await page.fill('input[name="identifier"]', email);
	await page.fill('input[name="password"]', password);
	await page.click('button[type="submit"]');
}

/**
 * Accounts of earlier runs stay in the table disabled (global-setup), so a row may sit past the
 * first page. The search narrows the table to the row under test.
 */
async function findStaff(page: Page, email: string): Promise<void> {
	await page.getByRole('textbox', { name: 'Поиск по имени или почте' }).fill(email);
}

test('an administrator gives access to an employee who replaces the temporary password', async ({
	page
}) => {
	// global-setup removes e2e.* accounts, so reruns never hit the staff limit.
	const email = `e2e.${Date.now()}@ritual-service.example`;
	await login(page, 'cp_admin');
	await page.goto('/portal/staff');

	const modal = page.getByTestId('modal');
	// A click before hydration lands on the server markup: repeat until the dialog opens.
	await expect(async () => {
		await page.getByRole('button', { name: 'Добавить сотрудника' }).click();
		await expect(modal).toBeVisible({ timeout: 1000 });
	}).toPass();
	const nameField = modal.getByLabel('Имя и фамилия');
	const emailField = modal.getByLabel('Электронная почта');
	const phoneField = modal.getByLabel('Телефон', { exact: true });
	const name = 'Анна Белова';
	const phone = `+796${String(Date.now()).slice(-8)}`;
	// Wait for the dialog's initial focus to settle before filling the three fields.
	await expect(nameField).toBeFocused();
	await nameField.fill(name);
	await emailField.fill(email);
	await phoneField.fill(phone);
	await expect(nameField).toHaveValue(name);
	await expect(emailField).toHaveValue(email);
	await expect(phoneField).toHaveValue(phone);
	await modal.getByRole('button', { name: 'Создать доступ' }).click();

	const password = (await page.getByTestId('temporary-password').textContent())?.trim() ?? '';
	expect(password.length).toBeGreaterThanOrEqual(12);
	await findStaff(page, email);
	await expect(page.getByTestId('data-table-row').filter({ hasText: email })).toContainText(
		'Приглашён'
	);

	await logout(page);
	await signIn(page, email, password);
	await expect(page).toHaveURL('/password/change');

	await page.fill('input[name="currentPassword"]', password);
	await page.fill('input[name="newPassword"]', OWN_PASSWORD);
	await page.fill('input[name="repeatPassword"]', OWN_PASSWORD);
	await page.click('button[type="submit"]');
	await expect(page).toHaveURL(/\/login\?changed=1/);

	await signIn(page, email, OWN_PASSWORD);
	await expect(page).toHaveURL('/portal');
});

test('the administrator is not offered to disable the own account', async ({ page }) => {
	await login(page, 'cp_admin');
	await page.goto('/portal/staff');
	await findStaff(page, ACCOUNTS.cp_admin.email);

	const ownRow = page.getByTestId('data-table-row').filter({ hasText: ACCOUNTS.cp_admin.email });
	await expect(ownRow).toBeVisible();
	await expect(ownRow.getByRole('button', { name: 'Отключить' })).toHaveCount(0);
});

test('an employee gets 403 on the staff page and on its actions, and no menu entry', async ({
	page
}) => {
	await login(page, 'cp_employee');

	expect((await page.goto('/portal/staff'))?.status()).toBe(403);

	const response = await page.request.post('/portal/staff?/create', {
		headers: { origin: ORIGIN },
		form: { fullName: 'Чужой', email: 'intruder@evil.example', phone: '', role: 'cp_admin' }
	});
	expect(response.status()).toBe(403);

	await page.goto('/portal/profile');
	await expect(page.getByRole('link', { name: 'Мои сотрудники' })).toHaveCount(0);
});

test('the server response of the profile carries money for the administrator only', async ({
	page
}) => {
	await login(page, 'cp_admin');
	const adminBody = await (await page.request.get('/portal/profile/__data.json')).text();
	// Proves the probe can see money keys at all, so the employee check below is not vacuous.
	expect(adminBody).toContain('debtMinor');
	await logout(page);

	await login(page, 'cp_employee');
	const response = await page.request.get('/portal/profile/__data.json');
	expect(response.status()).toBe(200);
	const employeeBody = await response.text();
	expect(employeeBody).not.toContain('Minor');
	expect(employeeBody).not.toContain('discountPercent');
});
