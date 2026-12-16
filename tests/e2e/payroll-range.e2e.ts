import { expect, test } from '@playwright/test';
import { login } from './fixtures';

test('payroll range shortcuts keep the calendar and URL in sync', async ({ page }) => {
	await login(page, 'manager');
	await page.goto('/crm/payroll/reports');
	await page.getByRole('link', { name: 'Прошлая неделя' }).click();
	await expect(page).toHaveURL(/reports\?from=.*&to=/);
	const range = new URL(page.url()).searchParams;
	expect(Date.parse(range.get('to')!) - Date.parse(range.get('from')!)).toBe(6 * 86400000);
	await expect(page.getByTestId('payroll-range').getByRole('button')).toContainText(
		range.get('from')!.split('-').reverse().join('.')
	);
	await page.getByRole('link', { name: 'Эта неделя' }).click();
	await expect(page).toHaveURL('/crm/payroll/reports');
	await page.goBack();
	await expect(page.getByTestId('payroll-range').getByRole('button')).toContainText(
		range.get('to')!.split('-').reverse().join('.')
	);
});

test('a custom range applies once, after both days are selected', async ({ page }) => {
	await login(page, 'manager');
	await page.setViewportSize({ width: 320, height: 740 });
	await page.goto('/crm/payroll/reports');
	const picker = page.getByTestId('payroll-range').getByRole('button');
	await picker.click();
	const days = page.locator('[data-bits-day]:not([data-outside-month])');
	const start = await days.nth(4).getAttribute('data-value');
	const end = await days.nth(8).getAttribute('data-value');
	await days.nth(4).click();
	await expect(page).toHaveURL('/crm/payroll/reports');
	await days.nth(8).click();
	await expect(page).toHaveURL('/crm/payroll/reports?from=' + start + '&to=' + end);
	expect(
		await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
	).toBeLessThanOrEqual(0);
});
