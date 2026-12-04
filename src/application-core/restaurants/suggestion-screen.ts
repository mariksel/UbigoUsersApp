/**
 * The screens Ubigo's own products are suggested on, to add to an order (FND-97): the cart,
 * checkout, and tracking while the order is prepared ("Add to your delivery"). Which products
 * each screen suggests is I03-E30's to settle.
 */
export const SuggestionScreen = {
    /** The cart. */
    Cart: 'cart',
    /** Checkout. */
    Checkout: 'checkout',
    /** The tracking screen, while the order is prepared. */
    Tracking: 'tracking',
} as const;

/** One of the values of {@link SuggestionScreen}. */
export type SuggestionScreen = (typeof SuggestionScreen)[keyof typeof SuggestionScreen];
