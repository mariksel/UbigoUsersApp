import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { DummyMobile, dummyShown } from '../src/domain/system/albania/dummy-phone-numbers';

// The key screens on the fake backend's live data (FND-50), at every size the tests run at. The
// browser's clock starts at 12:00 in Tirana, when every sample restaurant is open, so the tests
// pass at any time of day (FND-51).

/** 12:00 in Tirana, which is an hour ahead of UTC in December. */
const NOON_IN_TIRANA = new Date('2026-12-03T11:00:00Z');
/** The demo customer's dummy phone number as the profile shows it (FND-104). */
const DEMO_PHONE_SHOWN = dummyShown(DummyMobile.DemoCustomer);
/** Where the tablet layout starts. */
const TABLET_MIN_WIDTH = 600;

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

/** Presses a demo control and waits for the page to say it is done. */
async function useDemoControl(page: Page, control: string, outcome: string): Promise<void> {
    await page.goto('/demo');
    await page.getByRole('button', { name: control }).click();
    const status = page.getByRole('status');
    await expect(status).toContainText(outcome);
}

/** The names on the map, of roads or the river, that overlap a marker on the screen. */
const namesUnderMarkers = (page: Page): Promise<string[]> =>
    page.evaluate(() => {
        const boxOf = (element: Element): DOMRect => element.getBoundingClientRect();
        const markers = [...document.querySelectorAll('svg .restaurant, svg .home, svg .driver')];
        const markerBoxes = markers.map(boxOf);
        const isUnder = (name: DOMRect): boolean =>
            markerBoxes.some(
                (marker) =>
                    name.left < marker.right &&
                    name.right > marker.left &&
                    name.top < marker.bottom &&
                    name.bottom > marker.top,
            );
        return [...document.querySelectorAll('svg text.label')]
            .filter((name) => {
                const box = boxOf(name);
                return isUnder(box);
            })
            .map((name) => name.textContent.trim());
    });

const signInAsDemoCustomer = (page: Page): Promise<void> =>
    useDemoControl(page, 'Sign in as the demo customer', 'Signed in as the demo customer');

let errors: string[] = [];

test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: NOON_IN_TIRANA });
    errors = errorsOf(page);
});

test.afterEach(() => {
    expect(errors).toEqual([]);
});

test('Home lists the restaurants that deliver to the customer', async ({ page }) => {
    await page.goto('/');

    const heading = page.getByRole('heading', { level: 1, name: 'Home' });
    await expect(heading).toBeVisible();
    const allRestaurants = page.getByText('8 deliver to you');
    await expect(allRestaurants).toBeVisible();
    const vesa = page.getByRole('link', { name: /Pizzeria Vesa/ });
    await expect(vesa).toBeVisible();
});

test('a restaurant shows its menu, and a dish opens with its price', async ({ page }) => {
    await page.goto('/restaurants/pizzeria-vesa');
    const heading = page.getByRole('heading', { level: 1, name: 'Pizzeria Vesa' });
    await expect(heading).toBeVisible();
    const hours = page.getByText('Open until 23:00');
    await expect(hours).toBeVisible();

    await page.getByRole('button', { name: 'Pepperoni pizza: see the options' }).click();

    const sheet = page.getByRole('dialog');
    await expect(sheet).toContainText('Pepperoni pizza');
    await expect(sheet).toContainText('From 950 ALL');
    await expect(sheet).toContainText('Medium · 30 cm');
});

test('search finds the restaurants and dishes for "pizza"', async ({ page }) => {
    await page.goto('/search');

    await page.getByRole('searchbox', { name: 'Search restaurants or dishes' }).fill('pizza');

    const restaurants = page.getByRole('heading', { level: 2, name: 'Restaurants' });
    await expect(restaurants).toBeVisible();
    const dish = page.getByRole('link', { name: /Pepperoni pizza/ });
    await expect(dish).toContainText('At Pizzeria Vesa');
});

test('the cart is empty, then holds the sample cart', async ({ page }) => {
    await page.goto('/cart');
    const empty = page.getByText('Your cart is empty');
    await expect(empty).toBeVisible();

    await useDemoControl(page, 'Fill the sample cart', 'The cart holds the sample cart');
    await page.goto('/cart');

    const main = page.getByRole('main');
    await expect(main).toContainText('Pepperoni pizza');
    await expect(main).toContainText('Caesar salad');
    await expect(main).toContainText('3,400 ALL');
});

test('checkout shows the sample cart and cash on delivery', async ({ page }) => {
    await useDemoControl(page, 'Fill the sample cart', 'The cart holds the sample cart');

    await page.goto('/checkout');

    const heading = page.getByRole('heading', { level: 1, name: 'Checkout' });
    await expect(heading).toBeVisible();
    const main = page.getByRole('main');
    await expect(main).toContainText('Cash on delivery');
    await expect(main).toContainText('2× Pepperoni pizza');
});

test('the signed-in customer sees their past orders', async ({ page }) => {
    await signInAsDemoCustomer(page);

    await page.goto('/orders');

    const past = page.getByRole('heading', { level: 2, name: 'Past orders' });
    await expect(past).toBeVisible();
    const order = page.getByRole('link', { name: /Kodra Burger Co\./ });
    await expect(order).toContainText('Delivered');
});

test('the signed-in customer sees their profile', async ({ page }) => {
    await signInAsDemoCustomer(page);

    await page.goto('/profile');

    const main = page.getByRole('main');
    await expect(main).toContainText(DEMO_PHONE_SHOWN);
    await expect(main).toContainText('Rruga Myslym Shyri 24');
    const signOut = page.getByRole('button', { name: 'Sign out' });
    await expect(signOut).toBeVisible();
});

test('support asks a signed-out customer to sign in', async ({ page }) => {
    await page.goto('/support');

    const heading = page.getByRole('heading', { level: 1, name: 'Support chat' });
    await expect(heading).toBeVisible();
    const prompt = page.getByText('Sign in to chat with support');
    await expect(prompt).toBeVisible();
});

test('notifications show that none have come yet', async ({ page }) => {
    await page.goto('/notifications');

    const heading = page.getByRole('heading', { level: 1, name: 'Notifications' });
    await expect(heading).toBeVisible();
    const empty = page.getByText('No notifications yet');
    await expect(empty).toBeVisible();
});

test('sign-in starts with the phone number', async ({ page }) => {
    await page.goto('/sign-in');

    const heading = page.getByRole('heading', { level: 1, name: 'Sign in' });
    await expect(heading).toBeVisible();
    const phone = page.getByRole('textbox', { name: /Phone number/ });
    await expect(phone).toBeVisible();
    const send = page.getByRole('button', { name: 'Send code' });
    await expect(send).toBeVisible();
});

test('a sample order moved on once is tracked on its map', async ({ page }) => {
    await useDemoControl(page, 'Place a sample order', 'Placed a sample order');
    await useDemoControl(page, 'Advance to the next step', 'Done: Advance to the next step');

    await page.goto('/');
    const strip = page.locator('app-order-strip');
    await expect(strip).toContainText('Preparing');
    await strip.getByRole('link').click();

    await expect(page).toHaveURL(/\/orders\/.+/);
    const map = page.getByRole('img', { name: /map/i });
    await expect(map).toBeVisible();
    const main = page.getByRole('main');
    await expect(main).toContainText('Accepted by Pizzeria Vesa');
    const roadName = map.locator('text.label', { hasText: 'Rruga e Kavajës' });
    await expect(roadName).toBeVisible();
    const hidden = await namesUnderMarkers(page);
    expect(hidden).toEqual([]);
});

test('on a phone, the Demo badge sits above the order strip and the bottom bar', async ({
    page,
    viewport,
}) => {
    test.skip(viewport!.width >= TABLET_MIN_WIDTH, 'Phone layout only');
    await useDemoControl(page, 'Place a sample order', 'Placed a sample order');

    await page.goto('/');

    const strip = page.locator('app-order-strip');
    await expect(strip).toContainText('Order in progress');
    const badge = await page.locator('app-demo-badge a').boundingBox();
    const stripBox = await strip.boundingBox();
    const navBox = await page.getByRole('navigation', { name: 'Main' }).boundingBox();
    expect(badge!.y + badge!.height).toBeLessThanOrEqual(stripBox!.y);
    expect(stripBox!.y + stripBox!.height).toBeLessThanOrEqual(navBox!.y);
});
