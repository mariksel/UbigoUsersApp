import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

// The demo controls for the extended features drive the fakes (I02-E08-025,
// docs/design/modules/demo.md): each control acts and says what it did, or why it was refused in
// plain words with the failure code, and a reset restores the sample data. Every control has an
// accessible name and a touch target of 48 px, and works from the keyboard. The clock is set to
// noon in Tirana, so Pizzeria Vesa is open for the sample order.

/** 2026-12-04 at 12:00 in Tirana. */
const NOON_IN_TIRANA = new Date('2026-12-04T11:00:00.000Z');

/** The smallest touch target, in CSS px (docs/design/ui/README.md#breakpoints). */
const TOUCH_TARGET_PX = 48;

/** A control's touch target: its box, or a switch's 48 px hit area around its track. */
const touchTargetOf = (control: Locator): Promise<{ width: number; height: number }> =>
    control.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const hitArea = getComputedStyle(element, '::after');
        const isHitArea = element.getAttribute('role') === 'switch' && hitArea.content !== 'none';
        const extraHeight = isHitArea ? -2 * parseFloat(hitArea.top) : 0;
        const extraWidth = isHitArea ? -2 * parseFloat(hitArea.left) : 0;
        return { width: box.width + extraWidth, height: box.height + extraHeight };
    });

/** The controls for the extended features. */
const featuresOf = (page: Page): Locator => page.locator('app-demo-features');

/** Clicks a control by its name, and waits for what it says. */
async function act(page: Page, name: string | RegExp, said: RegExp): Promise<void> {
    const features = featuresOf(page);
    const isExact = typeof name === 'string';
    const control = features.getByRole('button', { name, exact: isExact }).first();
    await control.click();
    const status = page.getByRole('status');
    await expect(status).toHaveText(said);
}

/** Expects the page's own status line to say something. */
async function expectPageSays(page: Page, said: RegExp): Promise<void> {
    const status = page.getByRole('status');
    await expect(status).toHaveText(said);
}

/** Opens the demo page as the demo customer, with the sample order placed and chosen. */
async function openWithOrder(page: Page): Promise<void> {
    await page.clock.install({ time: NOON_IN_TIRANA });
    await page.goto('/demo');
    await page.getByRole('button', { name: 'Sign in as the demo customer' }).click();
    await expectPageSays(page, /Signed in/u);
    await page.getByRole('button', { name: 'Place a sample order' }).click();
    await expectPageSays(page, /Placed a sample order/u);
    const features = featuresOf(page);
    await expect(features).toContainText('Its parts: Pizzeria Vesa');
}

test('the order controls act on the chosen order, or say why not', async ({ page }) => {
    await openWithOrder(page);
    await page.getByRole('button', { name: 'Advance to the next step' }).click();
    const features = featuresOf(page);

    await act(page, 'Raise a sold-out item', /^Done: Raise a sold-out item\.$/u);
    await act(
        page,
        'Mark collected',
        /^Mark collected failed\. The order is delivered, not collected \(order\.notPickup\)\.$/u,
    );
    await act(page, 'Fail the ID check', /Fail the ID check/u);
    await features.getByLabel('Driver message').fill('Ready when you are.');
    await act(page, 'Send as the driver', /Send as the driver/u);
});

test('the sample order controls place each kind, and answer a combined order’s parts', async ({
    page,
}) => {
    await page.clock.install({ time: NOON_IN_TIRANA });
    await page.goto('/demo');
    await page.getByRole('button', { name: 'Sign in as the demo customer' }).click();
    await expectPageSays(page, /Signed in/u);
    const features = featuresOf(page);

    await act(page, 'Place a combined order', /^Done: Place a combined order\.$/u);
    await expect(features).toContainText('Its parts: Byrektore Lulja, Kodra Burger Co.');
    await act(page, 'Accept Byrektore Lulja’s part', /^Done: Accept\.$/u);
    await act(page, 'Decline Kodra Burger Co.’s part', /^Done: Decline\.$/u);
    await act(page, 'Make the delivery 20 minutes late', /Make the delivery 20 minutes late/u);
    await act(page, 'Place a pickup order', /^Done: Place a pickup order\.$/u);
    await act(page, 'Place a scheduled order', /^Done: Place a scheduled order\.$/u);
});

test('the money controls refuse a charge, run a membership and change credits', async ({
    page,
}) => {
    await openWithOrder(page);
    const features = featuresOf(page);

    await expect(features).toContainText('No refund to a card is on its way.');
    await act(page, 'Refuse the next card charge', /^Done/u);
    await act(page, 'Start a membership', /^Done: Start a membership\.$/u);
    await expect(features).toContainText('Membership: free trial');
    await act(page, 'Renew now', /Renew now/u);
    await act(page, 'End the membership now', /End the membership now/u);
    await act(page, /^Expire Goodwill/u, /^Done: Expire\.$/u);
    await features.getByLabel('Goodwill amount in ALL').fill('250');
    await act(page, 'Grant goodwill credits', /^Done: Grant goodwill credits\.$/u);
    await expect(features).toContainText('Goodwill · 250 ALL left');
});

test('the promotions and restaurants controls act, and a reset restores the sample data', async ({
    page,
}) => {
    await openWithOrder(page);
    const features = featuresOf(page);
    const shopsSwitch = features.getByRole('switch');

    await act(page, 'Add the code to the wallet', /^Done: Add the code to the wallet\.$/u);
    await features.getByLabel('Stamp card').selectOption({ index: 1 });
    await act(page, 'Add a stamp', /^Done: Add a stamp\.$/u);
    await shopsSwitch.click();
    const status = page.getByRole('status');
    await expect(status).toHaveText('Done: List the sample shops.');
    await expect(shopsSwitch).toHaveAttribute('aria-checked', 'true');
    await features.getByLabel('Quantity', { exact: true }).fill('3');
    await act(page, 'Set the stock', /^Done: Set the stock\.$/u);
    await expect(features).toContainText('In stock now: 3.');
    await act(page, 'Empty it', /^Done: Set the stock\.$/u);
    await expect(features).toContainText('In stock now: 0.');
    await features.getByLabel('Reply as the restaurant').first().fill('Thank you, see you soon.');
    await act(page, /^Send the reply to /u, /^Done: Reply\.$/u);
    await act(page, /^Hide /u, /^Done: Hide\.$/u);

    await page.getByRole('button', { name: 'Reset demo data' }).click();
    // A reset goes Home and then reloads the app; the reload's load event shows it is done.
    const reloaded = page.waitForEvent('load');
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await reloaded;
    await expect(page).toHaveURL('/');
    await page.goto('/demo');

    await expect(shopsSwitch).toHaveAttribute('aria-checked', 'false');
    await expect(features).toContainText('In stock now: 120.');
});

test('a friend joins the sample group order, adds an item, and changes and removes it', async ({
    page,
}) => {
    await openWithOrder(page);
    const features = featuresOf(page);
    const anaLine = 'Ana: Caesar salad × 2';
    await expect(features).toContainText('Open group order: 2 members, 2 lines.');

    await act(page, 'A friend joins', /^Done: A friend joins\.$/u);
    await expect(features).toContainText('Open group order: 3 members, 2 lines.');
    await act(page, 'A friend adds an item', /^Done: A friend adds an item\.$/u);
    await expect(features).toContainText(anaLine);
    await features.getByLabel(`Quantity of ${anaLine}`, { exact: true }).fill('3');
    await act(page, `Change the quantity of ${anaLine}`, /^Done: A friend changes a quantity\.$/u);
    await expect(features).toContainText('Ana: Caesar salad × 3');
    await act(page, 'Remove Ana: Caesar salad × 3', /^Done: A friend removes a line\.$/u);

    await expect(features).toContainText('Open group order: 3 members, 1 line.');
    await expect(features).toContainText('No friend has added an item.');
});

test('Ubigo approves a partial refund for the sample problem report, paid as credits', async ({
    page,
}) => {
    await openWithOrder(page);
    const features = featuresOf(page);
    await expect(features).toContainText('Damaged item: Classic burger');

    await features.getByLabel('Refund in ALL', { exact: true }).fill('500');
    await act(
        page,
        'Approve the refund for Damaged item: Classic burger',
        /^Done: Approve the refund\.$/u,
    );

    await expect(features).toContainText('No report waits for review.');
    await expect(features).toContainText('Support refund · 500 ALL left');
});

test('a refused control says why in plain words, with its failure code', async ({ page }) => {
    await page.goto('/demo');

    await act(
        page,
        'Start a membership',
        /^Start a membership failed\. Nobody is signed in, or the session has ended \(session\.ended\)\.$/u,
    );
});

test('every control has an accessible name and a touch target of at least 48 px', async ({
    page,
}) => {
    await openWithOrder(page);
    const features = featuresOf(page);
    const controls = features.locator('button, input, select');
    const count = await controls.count();
    expect(count).toBeGreaterThan(30);

    for (let index = 0; index < count; index += 1) {
        const control = controls.nth(index);
        await expect(control).toHaveAccessibleName(/\S/u);
        const target = await touchTargetOf(control);
        expect(target.height).toBeGreaterThanOrEqual(TOUCH_TARGET_PX);
        expect(target.width).toBeGreaterThanOrEqual(TOUCH_TARGET_PX);
    }
});

test('the controls work from the keyboard', async ({ page }) => {
    await openWithOrder(page);
    const features = featuresOf(page);
    const firstControl = features.getByRole('button', { name: 'Place a combined order' });
    const secondControl = features.getByRole('button', { name: 'Place a scheduled order' });
    const refuse = features.getByRole('button', { name: 'Refuse the next card charge' });
    const shopsSwitch = features.getByRole('switch');
    const status = page.getByRole('status');

    await firstControl.focus();
    await page.keyboard.press('Tab');
    await expect(secondControl).toBeFocused();
    await refuse.focus();
    await page.keyboard.press('Enter');
    await expect(status).toHaveText('Done: Refuse the next card charge.');
    await shopsSwitch.focus();
    await page.keyboard.press('Space');
    await expect(shopsSwitch).toHaveAttribute('aria-checked', 'true');
    await features.getByLabel('Goodwill amount in ALL').focus();
    await page.keyboard.press('Control+A');
    await page.keyboard.type('120');
    await page.keyboard.press('Tab');
    const grant = features.getByRole('button', { name: 'Grant goodwill credits' });
    await expect(grant).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(status).toHaveText('Done: Grant goodwill credits.');
});
