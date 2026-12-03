import { formatLek } from '../../text/format';
import { TEXT } from '../../text/text';

/** What the cart bar shows, as plain data from the cart. */
export interface ICartBar {
    readonly restaurant: string;
    readonly itemCount: number;
    /** The items subtotal, in whole lek (REQ-CART-7). */
    readonly subtotalLek: number;
}

/** The cart bar's words. */
export interface ICartBarView {
    readonly subtotal: string;
    readonly label: string;
}

/** The subtotal in lek, and the whole bar read out as one link. */
export function cartBarView(cart: ICartBar): ICartBarView {
    const subtotal = formatLek(cart.subtotalLek);
    return {
        subtotal,
        label: TEXT.cartBar.label(cart.itemCount, cart.restaurant, subtotal),
    };
}
