import { devices, expect, test } from '@playwright/test';
import { enterRequest } from './crm-flow';
import { login } from './fixtures';

test.use({ ...devices['Pixel 7'] });

test('completes a counterparty request and shows actionable validation on a phone', async ({
	page
}) => {
	await page.addInitScript(() => localStorage.setItem('cookie-notice-closed', '1'));
	await login(page, 'manager');
	await page.goto('/crm/requests/new');
	await expect(page.getByTestId('request-lines').locator('input[name="variantId"]')).toHaveCount(0);
	await page.getByText('На склад', { exact: true }).click();
	const comment = page.getByLabel('Комментарий');
	await comment.fill('Проверка формы на телефоне');
	await page.getByRole('button', { name: 'Завести заявку' }).click();
	await expect(page.getByText('Добавьте хотя бы одну позицию')).toBeVisible();
	await expect(comment).toHaveValue('Проверка формы на телефоне');
	const toaster = page.locator('[data-slot="toaster"]');
	expect((await toaster.boundingBox())?.y).toBeLessThan(80);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
		true
	);
	await enterRequest(page, 'Мобильная заявка Pixel 7');
});
