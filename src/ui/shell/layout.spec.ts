import { describe, expect, it } from 'vitest';

import {
    BadgePlace,
    Layout,
    layoutFor,
    pathOf,
    shellView,
    StripPlace,
    TABLET_MEDIA_QUERY,
} from './layout';

describe('layoutFor', () => {
    it('uses the phone layout below 600 px', () => {
        const layout = layoutFor(false);

        expect(layout).toBe(Layout.Phone);
    });

    it('uses the tablet layout from 600 px', () => {
        const layout = layoutFor(true);

        expect(layout).toBe(Layout.Tablet);
    });

    it('switches at 600 px', () => {
        expect(TABLET_MEDIA_QUERY).toBe('(min-width: 600px)');
    });
});

describe('pathOf', () => {
    it.each([
        ['/orders?page=2', '/orders'],
        ['/orders#top', '/orders'],
        ['/', '/'],
        ['', '/'],
        ['?x=1', '/'],
    ])('reads %s as %s', (url, expected) => {
        const path = pathOf(url);

        expect(path).toBe(expected);
    });
});

describe('shellView', () => {
    it.each(['/', '/search', '/orders', '/profile', '/orders?filter=all'])(
        'shows the bottom bar on %s on a phone',
        (url) => {
            const view = shellView(false, url, false);

            expect(view.isBottomNavShown).toBe(true);
            expect(view.isSideNavShown).toBe(false);
        },
    );

    it.each([
        '/restaurants/vesa',
        '/cart',
        '/checkout',
        '/orders/UB-4821',
        '/support',
        '/support/c-1',
        '/sign-in',
        '/demo',
        '/unknown',
    ])('hides the bottom bar on %s on a phone', (url) => {
        const view = shellView(false, url, false);

        expect(view.isBottomNavShown).toBe(false);
    });

    it('shows the side navigation and no bottom bar on a tablet', () => {
        const view = shellView(true, '/', false);

        expect(view).toEqual({
            layout: Layout.Tablet,
            isBottomNavShown: false,
            isSideNavShown: true,
            orderStrip: StripPlace.None,
            demoBadge: BadgePlace.Corner,
        });
    });

    it('puts the demo badge on top of the bottom bar and its strip on a phone', () => {
        const view = shellView(false, '/', true);

        expect(view.demoBadge).toBe(BadgePlace.AboveBottomBar);
    });

    it('puts the demo badge in the corner on a phone screen without the bottom bar', () => {
        const view = shellView(false, '/restaurants/vesa', true);

        expect(view.demoBadge).toBe(BadgePlace.Corner);
    });

    it('puts the order strip above the bottom bar on a phone', () => {
        const view = shellView(false, '/', true);

        expect(view.orderStrip).toBe(StripPlace.Bottom);
    });

    it('leaves the order strip off a phone screen without the bottom bar', () => {
        const view = shellView(false, '/checkout', true);

        expect(view.orderStrip).toBe(StripPlace.None);
    });

    it('puts the order strip at the top of the content on a tablet', () => {
        const view = shellView(true, '/checkout', true);

        expect(view.orderStrip).toBe(StripPlace.Top);
    });
});
