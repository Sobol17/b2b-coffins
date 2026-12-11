import { devices, expect, test, webkit } from '@playwright/test';
import { enterRequest } from './crm-flow';
import { login } from './fixtures';

for (const mobile of ['iPhone 13', 'Pixel 7'] as const) {
	test.describe(mobile, () => {
		test('completes a counterparty request and shows actionable validation on a phone', async ({
			browser,
			baseURL
		}) => {
			const engine = mobile === 'iPhone 13' ? await webkit.launch() : browser;
			const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices[mobile]!;
			const context = await engine.newContext({
				viewport,
				userAgent,
				deviceScaleFactor,
				isMobile,
				hasTouch,
				...(baseURL ? { baseURL } : {})
			});
			try {
				await context.addInitScript(() => localStorage.setItem('cookie-notice-closed', '1'));
				const page = await context.newPage();
				if (engine === browser) {
					await login(page, 'manager');
				} else {
					// WebKit rejects the production Secure cookie on the local HTTP test origin.
					const signIn = await browser.newContext(baseURL ? { baseURL } : {});
					try {
						await login(await signIn.newPage(), 'manager');
						const cookies = await signIn.cookies();
						await context.addCookies(cookies.map((cookie) => ({ ...cookie, secure: false })));
					} finally {
						await signIn.close();
					}
				}
				await page.goto('/crm/requests/new');
				await expect(
					page.getByTestId('request-lines').locator('input[name="variantId"]')
				).toHaveCount(0);
				await page.getByText('На склад', { exact: true }).click();
				const comment = page.getByLabel('Комментарий');
				await comment.fill('Проверка формы на телефоне');
				await page.getByRole('button', { name: 'Завести заявку' }).click();
				await expect(page.getByText('Добавьте хотя бы одну позицию')).toBeVisible();
				await expect(comment).toHaveValue('Проверка формы на телефоне');
				const toaster = page.locator('[data-slot="toaster"]');
				expect((await toaster.boundingBox())?.y).toBeLessThan(80);
				expect(
					await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
				).toBe(true);
				await enterRequest(page, `Мобильная заявка ${mobile}`);
			} finally {
				await context.close();
				if (engine !== browser) await engine.close();
			}
		});
	});
}
