import { BreakpointObserver } from '@angular/cdk/layout';
import type { BreakpointState } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import type { Observable } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { OrdersApi } from '../../../application-core/orders/orders-api';
import { ACCOUNT_SCREEN_PROVIDERS } from '../../account/account.testing';
import { ADDRESS_PICKER_PROVIDERS } from '../../addresses/addresses.testing';
import { CART_SCREEN_PROVIDERS } from '../../cart/cart.testing';
import { ORDER_SCREEN_PROVIDERS } from '../../orders/orders-api.testing';
import type { StubOrdersApi } from '../../orders/orders-api.testing';
import { RESTAURANT_SCREEN_PROVIDERS } from '../../restaurants/restaurants.testing';
import { BannerTone } from '../../system/components/notification-banner/banner';
import { ROUTES } from '../routes';
import { ShellSlots } from '../shell-slots';
import { App } from './app';

/** A screen of a fixed width: tablet or wider, or a phone. */
class FixedWidth {
    constructor(private readonly isTablet: boolean) {}

    isMatched(): boolean {
        return this.isTablet;
    }

    observe(): Observable<BreakpointState> {
        return of({ matches: this.isTablet, breakpoints: {} });
    }
}

const BANNER = Object.freeze({
    banner: {
        source: 'Ubigo',
        time: 'now',
        title: 'Your order is on the way',
        text: 'Arriving at 19:52.',
        tone: BannerTone.Normal,
    },
    link: '/orders/UB-4821',
});

async function render(isTablet: boolean, url = '/'): Promise<ComponentFixture<App>> {
    TestBed.configureTestingModule({
        providers: [
            provideRouter(ROUTES),
            { provide: BreakpointObserver, useValue: new FixedWidth(isTablet) },
            ...ORDER_SCREEN_PROVIDERS,
            ...RESTAURANT_SCREEN_PROVIDERS,
            ...ADDRESS_PICKER_PROVIDERS,
            ...CART_SCREEN_PROVIDERS,
            ...ACCOUNT_SCREEN_PROVIDERS,
        ],
    });
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return fixture;
}

async function settle(fixture: ComponentFixture<App>): Promise<HTMLElement> {
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

const elementOf = (fixture: ComponentFixture<App>): HTMLElement =>
    fixture.nativeElement as HTMLElement;

describe('the shell on a phone', () => {
    it('shows the bottom bar and no side navigation', async () => {
        const fixture = await render(false);

        expect(elementOf(fixture).classList).toContain('phone');
        const bottomNav = elementOf(fixture).querySelector('app-bottom-nav');
        expect(bottomNav).not.toBeNull();
        const sideNav = elementOf(fixture).querySelector('app-side-nav');
        expect(sideNav).toBeNull();
    });

    it('shows the current screen', async () => {
        const fixture = await render(false, '/orders');

        expect(elementOf(fixture).querySelector('main h1')?.textContent).toBe('Orders');
    });

    it('hides the bottom bar on a screen opened over a section', async () => {
        const fixture = await render(false, '/checkout');

        const bottomNav = elementOf(fixture).querySelector('app-bottom-nav');
        expect(bottomNav).toBeNull();
    });

    it('shows the order in progress above the bottom bar', async () => {
        const fixture = await render(false);

        TestBed.inject(ShellSlots).orderInProgress.set({ status: 'Preparing', link: '/orders/1' });
        const element = await settle(fixture);

        expect(element.querySelector('.bottom app-order-strip')?.textContent).toContain(
            'Preparing',
        );
    });

    it('starts following the orders for the strip as it opens', async () => {
        await render(false);

        const orders = TestBed.inject(OrdersApi) as StubOrdersApi;
        expect(orders.watcherCount).toBe(1);
        expect(orders.listCount).toBe(1);
    });

    it('shows no demo badge while the fakes are not bound', async () => {
        const fixture = await render(false);

        const demoBadge = elementOf(fixture).querySelector('app-demo-badge');
        expect(demoBadge).toBeNull();
    });

    it('shows the demo badge with the clock speed when asked', async () => {
        const fixture = await render(false);

        TestBed.inject(ShellSlots).demo.set({ clockSpeed: 10 });
        const element = await settle(fixture);

        expect(element.querySelector('app-demo-badge')?.textContent).toBe('Demo · 10×');
    });

    it('puts the demo badge on top of the bottom bar, so it never covers the strip', async () => {
        const fixture = await render(false);

        TestBed.inject(ShellSlots).demo.set({ clockSpeed: 1 });
        const element = await settle(fixture);

        const badge = element.querySelector('.bottom > app-demo-badge');
        expect(badge?.classList).toContain('is-above-bottom-bar');
        const badges = element.querySelectorAll('app-demo-badge');
        expect(badges).toHaveLength(1);
    });

    it('puts the demo badge in the corner on a screen without the bottom bar', async () => {
        const fixture = await render(false, '/checkout');

        TestBed.inject(ShellSlots).demo.set({ clockSpeed: 1 });
        const element = await settle(fixture);

        const badge = element.querySelector('app-demo-badge');
        expect(badge?.parentElement).toBe(element);
        expect(badge?.classList).not.toContain('is-above-bottom-bar');
    });
});

describe('the shell on a tablet', () => {
    it('shows the side navigation and no bottom bar', async () => {
        const fixture = await render(true);

        expect(elementOf(fixture).classList).toContain('tablet');
        const sideNav = elementOf(fixture).querySelector('app-side-nav');
        expect(sideNav).not.toBeNull();
        const bottomNav = elementOf(fixture).querySelector('app-bottom-nav');
        expect(bottomNav).toBeNull();
    });

    it('shows the order in progress at the top of the content', async () => {
        const fixture = await render(true);

        TestBed.inject(ShellSlots).orderInProgress.set({
            status: 'On the way',
            link: '/orders/1',
        });
        const element = await settle(fixture);

        expect(element.querySelector('main > app-order-strip')?.textContent).toContain(
            'On the way',
        );
    });
});

describe('the banner area', () => {
    it('is a live region, empty until a banner comes', async () => {
        const fixture = await render(false);

        const area = elementOf(fixture).querySelector('.banner-area')!;
        const ariaLive = area.getAttribute('aria-live');
        expect(ariaLive).toBe('polite');
        const ariaLabel = area.getAttribute('aria-label');
        expect(ariaLabel).toBe('Notifications');
        expect(area.children).toHaveLength(0);
    });

    it('shows the banner the slot holds', async () => {
        const fixture = await render(false);

        TestBed.inject(ShellSlots).banner.set(BANNER);
        const element = await settle(fixture);

        expect(element.querySelector('.banner-area')?.textContent).toContain(
            'Your order is on the way',
        );
    });

    it('opens what the banner is about, and takes it away', async () => {
        const fixture = await render(false);
        TestBed.inject(ShellSlots).banner.set(BANNER);
        await settle(fixture);

        elementOf(fixture).querySelector<HTMLButtonElement>('.banner-area .content')!.click();
        const element = await settle(fixture);

        expect(TestBed.inject(Router).url).toBe('/orders/UB-4821');
        const notificationBanner = element.querySelector('app-notification-banner');
        expect(notificationBanner).toBeNull();
    });

    it('takes a banner with nowhere to go away when tapped', async () => {
        const fixture = await render(false);
        TestBed.inject(ShellSlots).banner.set({ ...BANNER, link: '' });
        await settle(fixture);

        elementOf(fixture).querySelector<HTMLButtonElement>('.banner-area .content')!.click();
        const element = await settle(fixture);

        expect(TestBed.inject(Router).url).toBe('/');
        const notificationBanner = element.querySelector('app-notification-banner');
        expect(notificationBanner).toBeNull();
    });

    it('takes a dismissed banner away', async () => {
        const fixture = await render(false);
        TestBed.inject(ShellSlots).banner.set(BANNER);
        await settle(fixture);

        elementOf(fixture).querySelector<HTMLButtonElement>('.banner-area .dismiss')!.click();
        const element = await settle(fixture);

        const notificationBanner = element.querySelector('app-notification-banner');
        expect(notificationBanner).toBeNull();
    });
});
