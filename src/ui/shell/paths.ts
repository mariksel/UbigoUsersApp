/** The app's routes, from the UI page's route table. Each section's route loads on its own. */
export const AppPath = {
    Home: '',
    Search: 'search',
    Restaurant: 'restaurants/:restaurantId',
    AddressPicker: 'addresses/pick',
    Notifications: 'notifications',
    Cart: 'cart',
    Checkout: 'checkout',
    SignIn: 'sign-in',
    Orders: 'orders',
    Order: 'orders/:orderId',
    Support: 'support',
    Conversation: 'support/:conversationId',
    Profile: 'profile',
    Demo: 'demo',
    /** The design system's components on sample data, for developers. */
    ComponentGallery: 'demo/components',
} as const;

/** One of the app's routes. */
export type AppPath = (typeof AppPath)[keyof typeof AppPath];

/** The link to a route without parameters: `/orders`. */
export const linkTo = (path: AppPath): string => `/${path}`;

/** The link to an order's screen: `/orders/order-1`. */
export const orderLink = (orderId: string): string => `/orders/${encodeURIComponent(orderId)}`;

/** The link to a support conversation: `/support/conversation-1`. */
export const conversationLink = (conversationId: string): string =>
    `/support/${encodeURIComponent(conversationId)}`;
