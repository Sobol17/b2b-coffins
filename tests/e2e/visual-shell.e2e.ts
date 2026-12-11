import { expect, test, type Page } from '@playwright/test';
import { login } from './fixtures';

async function horizontalOverflow(page: Page): Promise<number> {
	return page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
}

async function expectNoOverflowAfterResize(page: Page): Promise<void> {
	await page.evaluate(() => {
		window.addEventListener(
			'resize',
			() => {
				let maxOverflow = 0;
				let frames = 0;
				function measure(): void {
					const root = document.documentElement;
					maxOverflow = Math.max(maxOverflow, root.scrollWidth - root.clientWidth);
					frames += 1;
					if (frames < 6) requestAnimationFrame(measure);
					else root.setAttribute('data-resize-overflow', String(maxOverflow));
				}
				measure();
			},
			{ once: true }
		);
	});

	await page.setViewportSize({ width: 320, height: 740 });
	await expect(page.locator('html')).toHaveAttribute('data-resize-overflow', '0');
}

test.describe('public landing page', () => {
	test('keeps the public header inside the viewport from the first frame after resizing', async ({
		page
	}) => {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto('/');
		await expect(page.getByTestId('landing-header')).toBeVisible();
		await expectNoOverflowAfterResize(page);
	});

	test('a guest on the root sees the landing page with a way into the portal', async ({ page }) => {
		const response = await page.goto('/');

		expect(response?.status()).toBe(200);
		await expect(page.getByRole('heading', { level: 1 })).toContainText('собственного');
		await expect(page.getByRole('link', { name: 'Вход для контрагентов' }).first()).toHaveAttribute(
			'href',
			'/login'
		);
		await expect(page.getByTestId('become-partner')).toHaveAttribute('href', /^tel:\+7\d+$/);
		await expect(page.getByTestId('home-logo')).toHaveAttribute('href', '/');
	});

	test('the landing page shows no prices and no catalog data', async ({ page }) => {
		await page.goto('/');

		await expect(page.locator('body')).not.toContainText('₽');
	});

	test('the landing page carries the sky layer behind its content', async ({ page }) => {
		await page.goto('/');

		const sky = page.getByTestId('landing-sky');
		await expect(sky).toBeVisible();

		const viewport = page.viewportSize();
		const box = await sky.boundingBox();
		if (!viewport || !box) throw new Error('the sky layer is not rendered');
		expect(box.width).toBeGreaterThanOrEqual(viewport.width);
		expect(box.height).toBeGreaterThanOrEqual(viewport.height);

		// The layer decorates: it must not swallow a click meant for the heading above it.
		const heading = page.getByRole('heading', { level: 1 });
		const headingBox = await heading.boundingBox();
		if (!headingBox) throw new Error('the heading is not rendered');
		const headingOnTop = await page.evaluate(
			([x, y]) => document.elementFromPoint(x ?? 0, y ?? 0)?.closest('h1') !== null,
			[headingBox.x + headingBox.width / 2, headingBox.y + headingBox.height / 2]
		);
		expect(headingOnTop).toBe(true);
	});

	test('the portal keeps the flat field and gets no sky layer', async ({ page }) => {
		await login(page, 'cp_admin');
		await page.goto('/portal');

		await expect(page.getByTestId('landing-sky')).toHaveCount(0);
	});

	test('a signed-in user on the root goes to the own contour, not to the landing', async ({
		page
	}) => {
		await login(page, 'manager');
		await page.goto('/');

		await expect(page).toHaveURL('/crm/board');
	});
});

test.describe('portal shell on a desktop', () => {
	test('shows the header with the current section and the account chip', async ({ page }) => {
		await login(page, 'cp_admin');

		const header = page.getByTestId('portal-header');
		await expect(header).toBeVisible();
		await expect(header.getByRole('link', { name: 'Главная' })).toHaveAttribute(
			'aria-current',
			'page'
		);
		await expect(page.getByTestId('account-chip')).toHaveAttribute('href', '/portal/profile');
		await expect(page.getByTestId('menu-button')).toBeHidden();
		await expect(header.getByRole('button', { name: 'Выйти' })).toHaveCount(0);
	});

	test('takes the user home from the logo', async ({ page }) => {
		await login(page, 'cp_admin');
		await page.goto('/portal/catalog');

		await page.getByTestId('portal-header').getByTestId('home-logo').click();
		await expect(page).toHaveURL('/portal');
	});

	test('logs out from the side menu of the profile', async ({ page }) => {
		await login(page, 'cp_admin');
		await page.goto('/portal/profile');

		await page.getByTestId('logout').click();
		await expect(page).toHaveURL('/login');
		expect((await page.goto('/portal/profile'))?.url()).toContain('/login');
	});

	test('serves the brand fonts from the app itself', async ({ request }) => {
		const response = await request.get('/fonts/barlow-condensed-600-latin.woff2');

		expect(response.status()).toBe(200);
		expect(response.headers()['content-type']).toContain('font/woff2');
	});
});

test('keeps the portal staff controls inside the viewport beside the profile navigation', async ({
	page
}) => {
	await page.setViewportSize({ width: 1024, height: 768 });
	await login(page, 'cp_admin');
	await page.goto('/portal/staff');

	const add = page.getByRole('button', { name: 'Добавить сотрудника' });
	await expect(add).toBeInViewport({ ratio: 1 });
	expect(await horizontalOverflow(page)).toBe(0);
});

test('keeps the portal header inside the viewport from the first frame after resizing', async ({
	page
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await login(page, 'cp_admin');
	await page.getByTestId('cart-chip').waitFor();
	await expectNoOverflowAfterResize(page);
});

test.describe('portal shell on a phone', () => {
	test.use({ viewport: { width: 390, height: 844 } });

	test('folds the navigation into a drawer and keeps the logout in the profile', async ({
		page
	}) => {
		await login(page, 'cp_employee');

		await expect(page.getByTestId('portal-header').getByRole('navigation')).toBeHidden();
		await page.getByTestId('menu-button').click();

		const drawer = page.getByTestId('drawer');
		await expect(drawer.getByRole('link', { name: 'Главная' })).toBeVisible();
		await expect(drawer.getByRole('button', { name: 'Выйти' })).toHaveCount(0);

		await page.goto('/portal/profile');
		await page.getByTestId('logout').click();
		await expect(page).toHaveURL('/login');
	});

	test('lines up each charity figure with its label in one panel', async ({ page }) => {
		await login(page, 'cp_admin');

		const banner = page.getByTestId('charity-banner');
		for (const testId of ['charity-total', 'charity-year', 'charity-count']) {
			const value = banner.getByTestId(testId);
			const label = value.locator('xpath=preceding-sibling::dt');
			const [valueBox, labelBox] = [await value.boundingBox(), await label.boundingBox()];
			if (!valueBox || !labelBox) throw new Error(`${testId} is not rendered`);

			expect(
				Math.abs(valueBox.y + valueBox.height / 2 - (labelBox.y + labelBox.height / 2))
			).toBeLessThan(8);
			expect(valueBox.x).toBeGreaterThan(labelBox.x + labelBox.width);
		}
	});

	test('keeps the landing, the portal home and the profile inside the screen width', async ({
		page
	}) => {
		await page.goto('/');
		// Cyrillic fallback metrics vary by OS; exercise a wide font before checking the layout.
		const heading = page.getByRole('heading', { name: 'Благотворительный проект', exact: true });
		await heading.evaluate((element) => {
			element.style.fontFamily = 'Verdana, sans-serif';
		});
		expect(await heading.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
		expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

		await login(page, 'cp_admin');
		expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

		await page.goto('/portal/profile');
		expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
	});
});
