import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

// The shell at the three sizes the tests run at (FND-32): the phone's bottom bar below 600 px,
// the side navigation from 600 px, and the layout capped at 1440 px and centred.

const SECTIONS = [
    { name: 'Home', path: '/' },
    { name: 'Search', path: '/search' },
    { name: 'Orders', path: '/orders' },
    { name: 'Profile', path: '/profile' },
];
const TABLET_MIN_WIDTH = 600;
const TOUCH_TARGET = 48;
const CONTENT_MAX = 1440;

const mainNav = (page: Page): Locator => page.getByRole('navigation', { name: 'Main' });

async function sizeOf(locator: Locator): Promise<{ width: number; height: number }> {
    const box = await locator.boundingBox();
    expect(box).not.toBeNull();
    return { width: box!.width, height: box!.height };
}

test.describe('on a phone', () => {
    test.skip(({ viewport }) => viewport!.width >= TABLET_MIN_WIDTH, 'Phone layout only');

    test('shows the four sections on the bottom bar, not the side navigation', async ({
        page,
    }) => {
        await page.goto('/');

        const links = mainNav(page).getByRole('link');
        await expect(links).toHaveText(['Home', 'Search', 'Orders', 'Profile']);
        const supportChat = page.getByRole('link', { name: 'Support chat' });
        await expect(supportChat).toHaveCount(0);
        const nav = mainNav(page);
        const navBox = await nav.boundingBox();
        const viewport = page.viewportSize()!;
        expect(navBox!.y + navBox!.height).toBeCloseTo(viewport.height, 0);
    });

    for (const section of SECTIONS) {
        test(`opens ${section.name} from the bottom bar`, async ({ page }) => {
            await page.goto('/profile');

            await mainNav(page).getByRole('link', { name: section.name }).click();

            await expect(page).toHaveURL(section.path);
            const heading = page.getByRole('heading', { level: 1, name: section.name });
            await expect(heading).toBeVisible();
            const current = mainNav(page).locator('[aria-current="page"]');
            await expect(current).toHaveText(section.name);
        });
    }

    test('hides the bottom bar on screens opened over a section', async ({ page }) => {
        await page.goto('/checkout');

        const heading = page.getByRole('heading', { level: 1, name: 'Checkout' });
        await expect(heading).toBeVisible();
        const nav = mainNav(page);
        await expect(nav).toHaveCount(0);
    });

    test('gives every entry of the bottom bar a 48 px touch target', async ({ page }) => {
        await page.goto('/');

        const links = await mainNav(page).getByRole('link').all();
        const measuring = links.map(sizeOf);
        const sizes = await Promise.all(measuring);
        const isEveryWidthEnough = sizes.every((size) => size.width >= TOUCH_TARGET);
        expect(isEveryWidthEnough).toBe(true);
        const isEveryHeightEnough = sizes.every((size) => size.height >= TOUCH_TARGET);
        expect(isEveryHeightEnough).toBe(true);
    });
});

test.describe('on a tablet or the web', () => {
    test.skip(({ viewport }) => viewport!.width < TABLET_MIN_WIDTH, 'Tablet layout only');

    test('shows the logo, the sections and support chat in the side navigation', async ({
        page,
    }) => {
        await page.goto('/');

        const nav = mainNav(page);
        const logo = nav.getByRole('img', { name: 'Ubigo' });
        await expect(logo).toBeVisible();
        const links = nav.getByRole('link');
        await expect(links).toHaveText(['Home', 'Search', 'Orders', 'Profile', 'Support chat']);
        const navBox = await nav.boundingBox();
        expect(navBox!.x).toBeLessThan(1);
    });

    for (const section of [...SECTIONS, { name: 'Support chat', path: '/support' }]) {
        test(`opens ${section.name} from the side navigation`, async ({ page }) => {
            await page.goto('/profile');

            await mainNav(page).getByRole('link', { name: section.name }).click();

            await expect(page).toHaveURL(section.path);
            const heading = page.getByRole('heading', { level: 1, name: section.name });
            await expect(heading).toBeVisible();
            const current = mainNav(page).locator('[aria-current="page"]');
            await expect(current).toHaveText(section.name);
        });
    }

    test('keeps the side navigation on screens opened over a section', async ({ page }) => {
        await page.goto('/checkout');

        const nav = mainNav(page);
        await expect(nav).toBeVisible();
    });

    test('gives every entry of the side navigation a 48 px touch target', async ({ page }) => {
        await page.goto('/');

        const links = await mainNav(page).getByRole('link').all();
        const measuring = links.map(sizeOf);
        const sizes = await Promise.all(measuring);
        const isEveryHeightEnough = sizes.every((size) => size.height >= TOUCH_TARGET);
        expect(isEveryHeightEnough).toBe(true);
    });

    test('caps the layout at 1440 px and centres it on a wider screen', async ({ page }) => {
        await page.setViewportSize({ width: 1920, height: 1080 });
        await page.goto('/');

        // Until Angular starts the app, its empty host element is inline and has no size; the
        // side navigation shows once the shell is drawn.
        const nav = mainNav(page);
        await expect(nav).toBeVisible();
        const shell = page.locator('app-root');
        const box = await shell.boundingBox();
        expect(box!.width).toBe(CONTENT_MAX);
        expect(box!.x).toBe((1920 - CONTENT_MAX) / 2);
    });
});
