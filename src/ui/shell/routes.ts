import type { Type } from '@angular/core';
import type { Routes } from '@angular/router';

import { OrderPart, OrderParts } from '../orders/order-page/order-parts';
import { PROFILE_SECTIONS } from '../account/profile-page/profile-sections';
import type { ProfileSectionLoader } from '../account/profile-page/profile-sections';
import { TEXT } from '../system/text/text';
import { resolveDeliveryPlace } from './delivery-place';
import { AppPath } from './paths';

const title = TEXT.app.pageTitle;

/**
 * The profile's sections from Addresses and Notifications, which Account may not use, in the
 * order the profile shows them, each loaded with its own chunk when the profile opens.
 */
export const PROFILE_SECTION_LOADERS: readonly ProfileSectionLoader[] = [
    (): Promise<Type<unknown>> =>
        import('../addresses/profile-addresses/profile-addresses').then(
            (section) => section.ProfileAddresses,
        ),
    (): Promise<Type<unknown>> =>
        import('../notifications/notification-settings-section/notification-settings-section').then(
            (section) => section.NotificationSettingsSection,
        ),
];

/**
 * The parts of an order's screen that Tracking and Ratings draw, which Orders may not use, each
 * loaded with its own chunk when first shown.
 */
export const ORDER_PARTS: OrderParts = {
    load: (part: OrderPart): Promise<Type<unknown>> =>
        part === OrderPart.Tracking
            ? import('../tracking/tracking-panel/tracking-panel').then(
                  (panel): Type<unknown> => panel.TrackingPanel,
              )
            : import('../ratings/rating-form/rating-form').then(
                  (form): Type<unknown> => form.RatingForm,
              ),
};

/**
 * The routes of the UI page's route table. Each loads its screen only when it is opened, so each
 * section is a chunk of its own; an unknown address shows the not-found page. The screens are
 * placeholders until their features are built in I03, which also adds the sign-in guard.
 */
export const ROUTES: Routes = [
    {
        path: AppPath.Home,
        pathMatch: 'full',
        title: title(TEXT.pages.home),
        resolve: { place: resolveDeliveryPlace },
        loadComponent: () =>
            import('../restaurants/home-page/home-page').then((page) => page.HomePage),
    },
    {
        path: AppPath.Search,
        title: title(TEXT.pages.search),
        resolve: { place: resolveDeliveryPlace },
        loadComponent: () =>
            import('../restaurants/search-page/search-page').then((page) => page.SearchPage),
    },
    {
        path: AppPath.Restaurant,
        title: title(TEXT.pages.restaurant),
        resolve: { place: resolveDeliveryPlace },
        loadComponent: () =>
            import('../restaurants/restaurant-page/restaurant-page').then(
                (page) => page.RestaurantPage,
            ),
    },
    {
        path: AppPath.AddressPicker,
        title: title(TEXT.pages.addressPicker),
        loadComponent: () =>
            import('../addresses/address-picker-page/address-picker-page').then(
                (page) => page.AddressPickerPage,
            ),
    },
    {
        path: AppPath.Notifications,
        title: title(TEXT.pages.notifications),
        loadComponent: () =>
            import('../notifications/notifications-page/notifications-page').then(
                (page) => page.NotificationsPage,
            ),
    },
    {
        path: AppPath.Cart,
        title: title(TEXT.pages.cart),
        resolve: { place: resolveDeliveryPlace },
        loadComponent: () => import('../cart/cart-page/cart-page').then((page) => page.CartPage),
    },
    {
        path: AppPath.Checkout,
        title: title(TEXT.pages.checkout),
        loadComponent: () =>
            import('../orders/checkout-page/checkout-page').then((page) => page.CheckoutPage),
    },
    {
        path: AppPath.SignIn,
        title: title(TEXT.pages.signIn),
        loadComponent: () =>
            import('../account/sign-in-page/sign-in-page').then((page) => page.SignInPage),
    },
    {
        path: AppPath.Orders,
        title: title(TEXT.pages.orders),
        loadComponent: () =>
            import('../orders/orders-page/orders-page').then((page) => page.OrdersPage),
    },
    {
        path: AppPath.Order,
        title: title(TEXT.pages.order),
        providers: [{ provide: OrderParts, useValue: ORDER_PARTS }],
        loadComponent: () =>
            import('../orders/order-page/order-page').then((page) => page.OrderPage),
    },
    {
        path: AppPath.Support,
        title: title(TEXT.pages.supportChat),
        loadComponent: () =>
            import('../support/support-page/support-page').then((page) => page.SupportPage),
    },
    {
        path: AppPath.Conversation,
        title: title(TEXT.pages.supportChat),
        loadComponent: () =>
            import('../support/support-page/support-page').then((page) => page.SupportPage),
    },
    {
        path: AppPath.Profile,
        title: title(TEXT.pages.profile),
        providers: [{ provide: PROFILE_SECTIONS, useValue: PROFILE_SECTION_LOADERS }],
        loadComponent: () =>
            import('../account/profile-page/profile-page').then((page) => page.ProfilePage),
    },
    {
        path: AppPath.Demo,
        title: title(TEXT.pages.demo),
        loadComponent: () => import('../demo/demo-page/demo-page').then((page) => page.DemoPage),
    },
    {
        path: AppPath.ComponentGallery,
        title: title(TEXT.pages.componentGallery),
        loadComponent: () =>
            import('../demo/component-gallery/component-gallery').then(
                (page) => page.ComponentGallery,
            ),
    },
    {
        path: '**',
        title: title(TEXT.pages.notFound),
        loadComponent: () =>
            import('./not-found-page/not-found-page').then((page) => page.NotFoundPage),
    },
];
