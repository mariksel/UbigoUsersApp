/** The cart page's words (docs/design/modules/cart.md), as the approved mockup words them. */
export const CART_TEXT = {
    title: 'Your cart',
    backToRestaurant: 'Back to the restaurant',
    loading: 'Loading your cart…',
    lines: 'Items in your cart',
    addMore: 'Add more items',
    noteLabel: 'Note for the restaurant',
    notePlaceholder: 'Allergies, no onions, ring the bell twice…',
    noteHelp: 'The restaurant sees this note with your order.',
    summary: 'Summary',
    items: (count: number): string => `Items (${count})`,
    deliveryFee: 'Delivery fee',
    feeAtCheckout: 'Shown at checkout',
    total: 'Total',
    payInCash: 'You pay in cash when the order arrives.',
    goToCheckout: 'Go to checkout',
    empty: {
        title: 'Your cart is empty',
        text: 'Add dishes from a restaurant to start an order.',
        browse: 'Browse restaurants',
    },
} as const;
