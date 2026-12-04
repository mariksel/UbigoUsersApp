import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { ROUTES } from '../src/ui/shell/routes';

// Everything offline (FND-94, I02-E07-003): on every route the router defines, at each size the
// tests run at, the app asks for nothing outside the local server. Every such request is aborted
// and recorded, so the test fails on it. The routes come from the route table itself, so a route
// is covered as soon as it is added.

/** A route parameter: `:orderId`. */
const ROUTE_PARAMETER = /:(\w+)/gu;
/** The router's catch-all route, which shows the not-found page. */
const CATCH_ALL = '**';
const UNKNOWN_ADDRESS = '/no-such-page';
/** A title the router sets for a route, where `index.html` says `Ubigo`. */
const ROUTE_TITLE = / · Ubigo$/u;
/** 2026-12-04 at 12:00 in Tirana, when every sample restaurant is open. */
const NOON_IN_TIRANA = new Date('2026-12-04T11:00:00.000Z');

/** The address that opens a route, its parameters filled from the sample values. */
function addressOf(path: string, samples: Readonly<Record<string, string>>): string {
    if (path === CATCH_ALL) {
        return UNKNOWN_ADDRESS;
    }
    const filled = path.replace(ROUTE_PARAMETER, (parameter: string, name: string) => {
        const value = samples[name];
        if (value === undefined) {
            throw new Error(`No sample value for ${parameter} in the route ${path}`);
        }
        return encodeURIComponent(value);
    });
    return `/${filled}`;
}

/** Signs in as the demo customer, places the sample order, and returns its ID. */
async function placeSampleOrder(page: Page): Promise<string> {
    await page.goto('/demo');
    const status = page.getByRole('status');
    await page.getByRole('button', { name: 'Sign in as the demo customer' }).click();
    await expect(status).toContainText('Signed in');
    await page.getByRole('button', { name: 'Place a sample order' }).click();
    await expect(status).toContainText('Placed a sample order');
    await page.goto('/orders');
    await page.getByRole('link', { name: /^Pizzeria Vesa, order/u }).click();
    await expect(page).toHaveURL(/\/orders\/[^/]+$/u);
    const url = page.url();
    const address = new URL(url);
    const orderId = address.pathname.split('/').at(-1)!;
    return decodeURIComponent(orderId);
}

/**
 * Opens each address in turn, waiting for the router to give the page its route's title, and then
 * for the network to go quiet.
 */
async function visitEach(page: Page, addresses: readonly string[]): Promise<void> {
    for (const address of addresses) {
        await page.goto(address);
        await expect(page).toHaveTitle(ROUTE_TITLE);
        await page.waitForLoadState('networkidle');
    }
}

test('no route asks for anything outside the local server', async ({ page, baseURL }) => {
    const localHost = new URL(baseURL!).host;
    const outside: string[] = [];
    await page.context().route(
        (url) => url.host !== localHost,
        async (route) => {
            const url = route.request().url();
            const from = page.url();
            outside.push(`${from} asked for ${url}`);
            await route.abort();
        },
    );
    await page.clock.install({ time: NOON_IN_TIRANA });
    const orderId = await placeSampleOrder(page);
    const samples = {
        restaurantId: 'pizzeria-vesa',
        orderId,
        // The Support screen opens with an unknown conversation, as after a reset.
        conversationId: 'sample-conversation',
    };
    const addresses = ROUTES.map((route) => addressOf(route.path!, samples));

    await visitEach(page, addresses);

    expect(addresses).toContain(UNKNOWN_ADDRESS);
    expect(outside).toEqual([]);
});
