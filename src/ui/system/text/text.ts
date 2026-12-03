import { CART_TEXT } from './cart-text';
import { CHECKOUT_TEXT } from './checkout-text';
import { DEMO_TEXT } from './demo-text';
import { ACCOUNT_TEXT } from './account-text';
import { NOTIFICATION_LIST_TEXT } from './notification-list-text';
import { ORDER_SCREENS_TEXT } from './order-screens-text';
import { SUPPORT_TEXT } from './support-text';
import { RESTAURANTS_TEXT } from './restaurants-text';
import { ADDRESSES_TEXT } from './addresses-text';

/**
 * The text catalogue: every piece of text the app shows, in English (FND-10). Templates and
 * components read their words from here, never from literals, so another language can be added
 * later by giving this object a sibling. Text that holds a value is a function of that value.
 */
export const TEXT = {
    app: {
        name: 'Ubigo',
        logo: 'Ubigo',
        pageTitle: (page: string): string => `${page} · Ubigo`,
    },
    nav: {
        label: 'Main',
        home: 'Home',
        search: 'Search',
        orders: 'Orders',
        profile: 'Profile',
        supportChat: 'Support chat',
    },
    pages: {
        home: 'Home',
        search: 'Search',
        restaurant: 'Restaurant',
        addressPicker: 'Choose a delivery address',
        notifications: 'Notifications',
        cart: 'Cart',
        checkout: 'Checkout',
        signIn: 'Sign in',
        orders: 'Orders',
        order: 'Order',
        supportChat: 'Support chat',
        profile: 'Profile',
        demo: 'Demo controls',
        componentGallery: 'Components',
        notFound: 'Page not found',
    },
    notFound: {
        message: 'This page does not exist.',
        goHome: 'Go to Home',
    },
    shell: {
        banners: 'Notifications',
        demoBadge: 'Demo',
        demoBadgeWithSpeed: (speed: number): string => `Demo · ${speed}×`,
        orderInProgress: 'Order in progress',
    },
    common: {
        back: 'Back',
        close: 'Close',
        dismiss: 'Dismiss',
        required: 'Required',
        optional: 'Optional',
        closed: 'Closed',
        now: 'now',
    },
    money: {
        lek: (amount: string): string => `${amount} ALL`,
    },
    time: {
        minutesRange: (fromMinutes: number, toMinutes: number): string =>
            `${fromMinutes}–${toMinutes} min`,
    },
    search: {
        label: 'Search restaurants or dishes',
        placeholder: 'Search restaurants or dishes',
    },
    phone: {
        prefix: '+355',
    },
    rating: {
        label: (score: string): string => `Rated ${score} out of 5`,
        none: 'New',
        noneLabel: 'Not rated yet',
    },
    restaurantCard: {
        deliveryFee: (fee: string): string => `Delivery ${fee}`,
        deliveryTimeLabel: (time: string): string => `Delivery time ${time}`,
    },
    menuItem: {
        add: (name: string): string => `Add ${name}`,
        inCart: (count: number): string => `${count} in cart`,
    },
    options: {
        chooseOne: 'Choose 1',
        chooseUpTo: (count: number): string => `Choose up to ${count}`,
        extraPrice: (price: string): string => `+${price}`,
    },
    stepper: {
        decrease: 'Decrease quantity',
        increase: 'Increase quantity',
        remove: 'Remove from cart',
        quantity: 'Quantity',
    },
    cartBar: {
        viewCart: 'View cart',
        label: (count: number, restaurant: string, subtotal: string): string =>
            `View cart: ${count} ${count === 1 ? 'item' : 'items'} from ${restaurant}, ${subtotal}`,
    },
    cart: CART_TEXT,
    checkout: CHECKOUT_TEXT,
    orderStatus: {
        progressLabel: (current: number, total: number): string => `Step ${current} of ${total}`,
        done: 'Done',
        current: 'Current step',
        upcoming: 'Upcoming',
    },
    chat: {
        fromCustomer: 'You',
        fromSupport: 'Ubigo support',
        supportMeta: (time: string): string => `Ubigo support · ${time}`,
    },
    banner: {
        dismiss: 'Dismiss notification',
    },
    map: {
        label: 'Map',
        restaurant: 'Restaurant',
        customer: 'Delivery address',
        driver: 'Driver',
    },
    /**
     * Orders' words, keyed by the codes of Orders' `OrderStatus`, `DeclineReason` and
     * `CancelledBy`. System may not use Orders, so the keys are the codes' text; indexing by a
     * code fails to compile if one is missing, and `src/ui/orders/order-text.spec.ts` checks
     * that the keys match the codes.
     */
    orders: {
        /** Each order status's label (REQ-TRK-4), by its code. */
        status: {
            awaitingAcceptance: 'Waiting for the restaurant',
            preparing: 'Preparing',
            onTheWay: 'On the way',
            delivered: 'Delivered',
            declined: 'Declined',
            cancelled: 'Cancelled',
        },
        /** Why the restaurant declined, by the reason's code. */
        declineReason: {
            kitchenBusy: 'The kitchen is too busy right now.',
            itemUnavailable: 'An item you ordered is no longer available.',
        },
        /** Who cancelled, by the code. */
        cancelledBy: {
            customer: 'Cancelled by you',
            support: 'Cancelled by support',
        },
    },
    orderScreens: ORDER_SCREENS_TEXT,
    notifications: {
        source: 'Ubigo',
        theRestaurant: 'The restaurant',
        accepted: (restaurant: string): string => `${restaurant} accepted your order`,
        acceptedText: (minutes: number): string => `Ready in about ${minutes} min.`,
        declined: (restaurant: string): string => `${restaurant} declined your order`,
        declinedText: (reason: string): string => `Reason: ${reason}`,
        onTheWay: 'Your order is on the way',
        onTheWayText: (restaurant: string): string =>
            `The driver has picked up your order from ${restaurant}.`,
        delivered: 'Your order was delivered',
        deliveredText: (restaurant: string): string => `Enjoy your meal from ${restaurant}.`,
        supportReply: 'Ubigo support replied',
    },
    sms: {
        source: 'Demo SMS · simulated',
        code: (digits: string): string => `Your Ubigo code is ${digits}`,
        note: 'No real SMS is sent while the app runs on its fake backend.',
    },
    account: ACCOUNT_TEXT,
    support: SUPPORT_TEXT,
    notificationList: NOTIFICATION_LIST_TEXT,
    demoDataReset: {
        title: 'The demo data was reset',
        text: 'The saved demo data could not be read, so the sample data was restored.',
    },
    profile: {
        demoControls: 'Demo controls',
    },
    demo: DEMO_TEXT,
    restaurants: RESTAURANTS_TEXT,
    addresses: ADDRESSES_TEXT,
} as const;
