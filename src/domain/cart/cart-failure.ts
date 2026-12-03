/** Why a change to the cart was refused (docs/design/modules/cart.md). */
export const CartFailure = {
    /**
     * The item is from another restaurant than the cart's. The customer is asked whether to empty
     * the cart and start a new one (REQ-CART-2).
     */
    OtherRestaurant: 'cart.otherRestaurant',
} as const;

/** One of the values of {@link CartFailure}. */
export type CartFailure = (typeof CartFailure)[keyof typeof CartFailure];
