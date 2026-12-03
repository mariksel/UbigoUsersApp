import { BannerTone } from '../../system/components/notification-banner/banner';
import type { IBanner } from '../../system/components/notification-banner/banner';
import type { ICartBar } from '../../system/components/cart-bar/cart-bar-view';
import { ChatAuthor } from '../../system/components/chat-bubble/chat-message-view';
import type { IChatMessage } from '../../system/components/chat-bubble/chat-message-view';
import type { IMenuItem } from '../../system/components/menu-item-row/menu-item-view';
import { OptionChoice } from '../../system/components/option-selector/option-group-view';
import type { IOptionGroup } from '../../system/components/option-selector/option-group-view';
import type { IRestaurantCard } from '../../system/components/restaurant-card/restaurant-card-view';
import { StepState } from '../../system/components/status-stepper/status-steps-view';
import type { IStatusStep } from '../../system/components/status-stepper/status-steps-view';

/**
 * The gallery's sample content: the mockups' fictional restaurants and order (mockups README,
 * "Sample order used throughout"). It is demo data, like the fakes' sample data, not app text,
 * and the gallery exists for developers only.
 */
export const GALLERY = {
    headings: {
        buttons: 'Buttons',
        inputs: 'Inputs',
        chips: 'Chips, categories, badges and rating',
        restaurantCards: 'Restaurant cards',
        menu: 'Menu item rows and steppers',
        options: 'Option selectors',
        cart: 'Cart bar and sheet',
        status: 'Order-status stepper',
        chat: 'Support chat bubbles',
        banners: 'Notification banners',
    },
    buttons: {
        primary: 'Primary',
        secondary: 'Secondary',
        outline: 'Outline',
        danger: 'Cancel order',
        text: 'Text',
        disabled: 'Disabled',
        small: 'Small',
        split: 'Add to cart',
        splitPrice: '1,300 ALL',
        back: 'Back',
        notifications: 'Notifications',
    },
    inputs: {
        apartment: 'Apartment, floor',
        apartmentPlaceholder: 'e.g. Apartment 5, 2nd floor',
        phone: 'Phone number',
        phoneHelp: 'Albanian mobile numbers only.',
        phoneError: 'Enter a full Albanian mobile number.',
        code: 'SMS code',
        note: 'Note for the restaurant',
    },
    chips: { all: 'All', openNow: 'Open now', filters: 'Filters' },
    categories: { all: 'All', pizza: 'Pizza', byrek: 'Byrek' },
    badges: {
        required: 'Required',
        optional: 'Optional',
        accepted: 'Accepted',
        declined: 'Declined',
        fresh: '2 new',
        time: '25–35 min',
    },
    sheet: {
        open: 'Open the sheet',
        heading: 'Pepperoni pizza',
        body: 'Slides up on phones; a centred dialog on tablets.',
        confirm: 'Confirm',
    },
} as const;

/** Two restaurants: one open, one closed. */
export const SAMPLE_RESTAURANTS: readonly (IRestaurantCard & { readonly id: string })[] = [
    {
        id: 'vesa',
        name: 'Pizzeria Vesa',
        cuisine: 'Pizza · Italian',
        rating: 4.7,
        deliveryFeeLek: 150,
        deliveryMinutesFrom: 25,
        deliveryMinutesTo: 35,
        isClosed: false,
        nextOpening: '',
        link: '/restaurants/vesa',
    },
    {
        id: 'mira',
        name: 'Mira Sweets',
        cuisine: 'Desserts',
        rating: 4.9,
        deliveryFeeLek: 100,
        deliveryMinutesFrom: 20,
        deliveryMinutesTo: 30,
        isClosed: true,
        nextOpening: 'Opens tomorrow at 08:00',
        link: '/restaurants/mira',
    },
];

/** Two dishes, one already in the cart. */
export const SAMPLE_ITEMS: readonly (IMenuItem & { readonly id: string })[] = [
    {
        id: 'pepperoni',
        name: 'Pepperoni pizza',
        description: 'Tomato sauce, mozzarella, spicy pepperoni and oregano. Stone-baked.',
        priceLek: 950,
        countInCart: 2,
    },
    {
        id: 'lemonade',
        name: 'Homemade lemonade',
        description: 'Fresh lemons, mint and a little sugar. 0.5 L.',
        priceLek: 250,
        countInCart: 0,
    },
];

/** The pizza's sizes and extras. */
export const SAMPLE_OPTIONS: readonly IOptionGroup[] = [
    {
        id: 'size',
        title: 'Size',
        choice: OptionChoice.One,
        maxChoices: 1,
        isRequired: true,
        options: [
            { id: 'small', label: 'Small · 26 cm', extraPriceLek: 0, isSelected: false },
            { id: 'medium', label: 'Medium · 30 cm', extraPriceLek: 200, isSelected: true },
        ],
    },
    {
        id: 'extras',
        title: 'Extras',
        choice: OptionChoice.UpTo,
        maxChoices: 3,
        isRequired: false,
        options: [
            { id: 'mozzarella', label: 'Extra mozzarella', extraPriceLek: 150, isSelected: true },
            { id: 'olives', label: 'Olives', extraPriceLek: 100, isSelected: false },
        ],
    },
];

/** The sample order's cart. */
export const SAMPLE_CART: ICartBar = {
    restaurant: 'Pizzeria Vesa',
    itemCount: 3,
    subtotalLek: 3250,
};

/** The sample order, being prepared. */
export const SAMPLE_STEPS: readonly IStatusStep[] = [
    { id: 'placed', label: 'Order placed', detail: '19:12', state: StepState.Done },
    {
        id: 'accepted',
        label: 'Accepted by Pizzeria Vesa',
        detail: 'Ready in about 20 min',
        state: StepState.Done,
    },
    { id: 'preparing', label: 'Preparing', detail: '', state: StepState.Current },
    { id: 'on-the-way', label: 'On the way', detail: '', state: StepState.Upcoming },
    { id: 'delivered', label: 'Delivered', detail: '', state: StepState.Upcoming },
];

/** A short chat with support. */
export const SAMPLE_CHAT: readonly (IChatMessage & { readonly id: string })[] = [
    { id: 'm0', author: ChatAuthor.System, text: 'Chat about order UB-4821', time: '' },
    {
        id: 'm1',
        author: ChatAuthor.Customer,
        text: 'Hi, can I add a drink to my order?',
        time: '19:20',
    },
    {
        id: 'm2',
        author: ChatAuthor.Support,
        text: 'Hello! The restaurant has started preparing it, so we cannot change it now.',
        time: '19:21',
    },
];

/** An order accepted, and one declined. */
export const SAMPLE_BANNERS: readonly (IBanner & { readonly id: string })[] = [
    {
        id: 'accepted',
        source: 'Ubigo',
        time: 'now',
        title: 'Pizzeria Vesa accepted your order',
        text: 'Ready in about 20 min.',
        tone: BannerTone.Normal,
    },
    {
        id: 'declined',
        source: 'Ubigo',
        time: 'now',
        title: 'Pizzeria Vesa declined your order',
        text: 'Reason: the kitchen is closing early tonight.',
        tone: BannerTone.Error,
    },
];
