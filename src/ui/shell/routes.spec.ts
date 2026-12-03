import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import type { DemoControls } from '../../application-core/demo/demo-controls';
import { ClockSpeed } from '../../application-core/system/time/clock-speed';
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
import { ROUTES } from './routes';

/** Demo controls with nothing to do, for opening the demo page. */
const IDLE_CONTROLS = {
    clockSpeed: () => ClockSpeed.One,
    isNextCallFailing: () => false,
    ordersInProgress: () => Promise.resolve([]),
} as unknown as DemoControls;

/** The routes, with what the demo page needs. */
const PROVIDERS = [
    provideRouter(ROUTES),
    { provide: DemoService, useValue: new DemoService(IDLE_CONTROLS) },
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
