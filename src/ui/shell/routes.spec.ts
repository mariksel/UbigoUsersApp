import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import type { DemoControls } from '../../application-core/demo/demo-controls';
import { ClockSpeed } from '../../application-core/system/time/clock-speed';
import type { DemoFeatureControls } from '../../application-core/demo/demo-feature-controls';
import { DemoFeatureService } from '../../application/demo/demo-feature-service';
import { DemoService } from '../../application/demo/demo-service';
import { ACCOUNT_SCREEN_PROVIDERS } from '../account/account.testing';
import { ADDRESS_PICKER_PROVIDERS } from '../addresses/addresses.testing';
import { PROFILE_ADDRESSES_PROVIDERS } from '../addresses/profile-addresses/profile-addresses.testing';
import { CART_SCREEN_PROVIDERS } from '../cart/cart.testing';
import { NOTIFICATION_SCREEN_PROVIDERS } from '../notifications/notifications.testing';
import { ORDER_SCREEN_PROVIDERS } from '../orders/orders-api.testing';
import { RESTAURANT_SCREEN_PROVIDERS } from '../restaurants/restaurants.testing';
import { SUPPORT_SCREEN_PROVIDERS } from '../support/support.testing';
import { AppReload } from '../system/app-reload';
import { OrderPart } from '../orders/order-page/order-parts';
import { ORDER_PARTS, PROFILE_SECTION_LOADERS, ROUTES } from './routes';

/** Demo controls with nothing to do, for opening the demo page. */
const IDLE_CONTROLS = {
    clockSpeed: () => ClockSpeed.One,
    isNextCallFailing: () => false,
    ordersInProgress: () => Promise.resolve([]),
} as unknown as DemoControls;

/** The controls for the extended features with nothing to show, for opening the demo page. */
const IDLE_FEATURES = {
    parts: () => Promise.resolve([]),
    membership: () => Promise.resolve(undefined),
    creditGrants: () => Promise.resolve([]),
    promoCodes: () => [],
    stampCards: () => [],
    areSampleShopsIncluded: () => Promise.resolve(false),
    ubigoProducts: () => [],
    warehouses: () => Promise.resolve([]),
    reviews: () => Promise.resolve([]),
    openGroupOrder: () => Promise.resolve(undefined),
    reportsToReview: () => Promise.resolve([]),
    refundsOnTheWay: () => Promise.resolve([]),
} as unknown as DemoFeatureControls;

/** The routes, with what the demo page needs. */
const PROVIDERS = [
    provideRouter(ROUTES),
    { provide: DemoService, useValue: new DemoService(IDLE_CONTROLS) },
    { provide: DemoFeatureService, useValue: new DemoFeatureService(IDLE_FEATURES) },
    { provide: AppReload, useValue: { reload: (): void => undefined } },
    ...RESTAURANT_SCREEN_PROVIDERS,
    ...ADDRESS_PICKER_PROVIDERS,
    ...ACCOUNT_SCREEN_PROVIDERS,
    ...PROFILE_ADDRESSES_PROVIDERS,
    ...NOTIFICATION_SCREEN_PROVIDERS,
    ...SUPPORT_SCREEN_PROVIDERS,
    ...ORDER_SCREEN_PROVIDERS,
    ...CART_SCREEN_PROVIDERS,
];

/*
 * Every lazy chunk the routes name, each screen and the parts the profile and an order's screen
 * load, is loaded while Vitest collects this file, before any test starts. Vite compiles a lazy
 * chunk through the Angular plugin on its first import; inside a test that counts against the
 * test's timeout, and a part a screen loads without waiting can still be compiling when the file's
 * environment is torn down. When the whole suite runs in parallel the compiling alone can take
 * seconds. Loading the chunks here keeps it out of the tests, which then time only routing.
 */
async function loadEveryChunk(): Promise<void> {
    const screens = ROUTES.map((route): Promise<unknown> => {
        const screen = route.loadComponent?.();
        return Promise.resolve(screen);
    });
    const sections = PROFILE_SECTION_LOADERS.map((load) => load());
    const tracking = ORDER_PARTS.load(OrderPart.Tracking);
    const rating = ORDER_PARTS.load(OrderPart.Rating);
    await Promise.all([...screens, ...sections, tracking, rating]);
}

await loadEveryChunk();

async function headingAt(url: string): Promise<string | undefined> {
    const harness = await RouterTestingHarness.create(url);
    return (harness.routeNativeElement as HTMLElement).querySelector('h1')?.textContent;
}

describe('the routes', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: PROVIDERS });
    });

    it('loads every screen only when it is opened', () => {
        const eager = ROUTES.filter((route) => route.component !== undefined);
        const lazy = ROUTES.filter((route) => route.loadComponent !== undefined);

        expect(eager).toEqual([]);
        expect(lazy).toHaveLength(ROUTES.length);
    });

    it('has every route of the UI page', () => {
        const paths = ROUTES.map((route) => route.path);

        expect(paths).toEqual([
            '',
            'search',
            'restaurants/:restaurantId',
            'addresses/pick',
            'notifications',
            'cart',
            'checkout',
            'sign-in',
            'orders',
            'orders/:orderId',
            'support',
            'support/:conversationId',
            'profile',
            'demo',
            'demo/components',
            '**',
        ]);
    });

    it.each([
        ['/', 'Home'],
        ['/search', 'Search'],
        ['/restaurants/vesa', 'Restaurant'],
        ['/addresses/pick', 'Choose a delivery address'],
        ['/notifications', 'Notifications'],
        ['/cart', 'Your cart'],
        ['/checkout', 'Checkout'],
        ['/sign-in', 'Sign in'],
        ['/orders', 'Orders'],
        ['/orders/UB-4821', 'Order'],
        ['/support', 'Support chat'],
        ['/support/c-1', 'Support chat'],
        ['/profile', 'Profile'],
        ['/demo', 'Demo controls'],
    ])('opens %s with its title', async (url, expected) => {
        const heading = await headingAt(url);

        expect(heading).toBe(expected);
    });

    it('opens the component gallery', async () => {
        const harness = await RouterTestingHarness.create('/demo/components');

        const element = harness.routeNativeElement as HTMLElement;
        const gallery = element.querySelector('.gallery');
        expect(gallery).not.toBeNull();
    });

    it('shows the not-found page for an unknown address', async () => {
        const harness = await RouterTestingHarness.create('/no-such-page');

        const element = harness.routeNativeElement as HTMLElement;
        expect(element.querySelector('h1')?.textContent).toBe('Page not found');
        expect(element.querySelector('a')?.getAttribute('href')).toBe('/');
    });

    it('names the browser tab after the screen', async () => {
        await RouterTestingHarness.create('/orders');

        const title = TestBed.inject(Title).getTitle();
        expect(title).toBe('Orders · Ubigo');
    });
});
