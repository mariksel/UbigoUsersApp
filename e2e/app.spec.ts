import { expect, test } from '@playwright/test';

test('the app opens without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') {
            const text = message.text();
            errors.push(text);
        }
    });

    await page.goto('/');

    const heading = page.getByRole('heading', { level: 1, name: 'Home' });
    await expect(heading).toBeVisible();
    await expect(page).toHaveTitle('Home · Ubigo');
    expect(errors).toEqual([]);
});

test('an unknown address shows the not-found page', async ({ page }) => {
    await page.goto('/no-such-page');

    const heading = page.getByRole('heading', { level: 1, name: 'Page not found' });
    await expect(heading).toBeVisible();
    await page.getByRole('link', { name: 'Go to Home' }).click();
    await expect(page).toHaveURL('/');
});

test('each section loads its own code when it is opened', async ({ page }) => {
    const scripts: string[] = [];
    page.on('request', (request) => {
        if (request.resourceType() === 'script') {
            const url = request.url();
            scripts.push(url);
        }
    });
    await page.goto('/');
    const home = page.getByRole('heading', { level: 1, name: 'Home' });
    await expect(home).toBeVisible();
    const before = scripts.length;

    const ordersLink = page.getByRole('link', { name: 'Orders' });
    await ordersLink.click();

    const orders = page.getByRole('heading', { level: 1, name: 'Orders' });
    await expect(orders).toBeVisible();
    const loaded = scripts.slice(before).filter((url) => url.includes('orders-page'));
    expect(loaded).toHaveLength(1);
});

test('Poppins loads from the app itself, with the network off', async ({ page }) => {
    const fontHosts: string[] = [];
    await page.route(
        (url) => url.host !== '127.0.0.1:4173',
        async (route) => {
            const url = route.request().url();
            fontHosts.push(url);
            await route.abort();
        },
    );

    await page.goto('/');
    const loaded = await page.evaluate(async () => {
        await document.fonts.load('600 16px Poppins');
        await document.fonts.ready;
        return [...document.fonts]
            .filter((font) => font.family.includes('Poppins') && font.status === 'loaded')
            .map((font) => font.weight);
    });

    expect(loaded.length).toBeGreaterThan(0);
    expect(fontHosts).toEqual([]);
    const family = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    expect(family).toContain('Poppins');
});

test('the page links the Ubigo favicon, and the app serves it', async ({ page, request }) => {
    await page.goto('/');

    const icon = page.locator('link[rel="icon"]');
    await expect(icon).toHaveAttribute('href', '/favicon.svg');
    await expect(icon).toHaveAttribute('type', 'image/svg+xml');
    const response = await request.get('/favicon.svg');
    const status = response.status();
    expect(status).toBe(200);
    const body = await response.text();
    expect(body).toContain('#1E6F4D');
});
