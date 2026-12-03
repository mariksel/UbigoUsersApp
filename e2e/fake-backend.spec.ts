import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// The app boots with the whole fake backend bound: Home loads, and the demo controls reach it
// (docs/design/architecture/layers.md#composition-root, docs/design/modules/demo.md).

const CLOCK_SPEEDS = ['1×', '2×', '5×', '10×', '30×'];

/** Collects the page's errors and console errors from now on. */
function errorsOf(page: Page): string[] {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') {
            const text = message.text();
            errors.push(text);
        }
    });
    return errors;
}

test('the app boots with the fake backend bound, showing the Demo badge', async ({ page }) => {
    const errors = errorsOf(page);

    await page.goto('/');

    const heading = page.getByRole('heading', { level: 1, name: 'Home' });
    await expect(heading).toBeVisible();
    const badge = page.locator('app-demo-badge');
    await expect(badge).toHaveText('Demo');
    expect(errors).toEqual([]);
});

test('the demo controls show the clock speed chips, and set the speed', async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto('/demo');
    const heading = page.getByRole('heading', { level: 1, name: 'Demo controls' });
    await expect(heading).toBeVisible();

    const chips = page.getByRole('region', { name: 'Clock speed' }).getByRole('button');
    await expect(chips).toHaveText(CLOCK_SPEEDS);
    const tenTimes = page.getByRole('button', { name: 'Run the clock at 10 times real time' });
    await tenTimes.click();

    const badge = page.locator('app-demo-badge');
    await expect(badge).toHaveText('Demo · 10×');
    expect(errors).toEqual([]);
});

test('the profile links to the demo controls', async ({ page }) => {
    await page.goto('/profile');

    await page.getByRole('link', { name: 'Demo controls' }).click();

    await expect(page).toHaveURL('/demo');
});
