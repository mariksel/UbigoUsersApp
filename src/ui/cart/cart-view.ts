import type { IRestaurantPage } from '../../application-core/restaurants/restaurant-page';
import type { Cart } from '../../domain/cart/cart';
import type { CartLine } from '../../domain/cart/cart-line';
import { addMoney } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { formatLek } from '../system/text/format';
import { TEXT } from '../system/text/text';

/** One line of the cart as the page shows it. */
export interface ICartLineView {
    /** What tells the line apart, to track it by. */
    readonly key: string;
    /** The item's name. */
    readonly name: string;
    /** The chosen options, joined, such as "Medium · 30 cm, Extra mozzarella"; empty for none. */
    readonly options: string;
    /** The whole line's price, such as "2,600 ALL". */
    readonly price: string;
    /** How many. */
    readonly quantity: number;
}

/** What the cart page shows of a cart with items (REQ-CART-5, FND-39). */
export interface ICartView {
    /** The restaurant's name, under the title. */
    readonly restaurantName: string;
    /** The link back to the restaurant's menu. */
    readonly restaurantLink: string;
    /** The lines, in the order they were added. */
    readonly lines: readonly ICartLineView[];
    /** The note for the restaurant; empty for none. */
    readonly note: string;
    /** "Items (3)", counting each line's quantity. */
    readonly itemsLabel: string;
    /** The items subtotal. */
    readonly subtotal: string;
    /** The delivery fee, or that it is shown at checkout when it is not known yet. */
    readonly fee: string;
    /** The total, or null while the fee is not known. */
    readonly total: string | null;
    /** The price on the checkout button: the total, or the subtotal while the fee is unknown. */
    readonly checkoutPrice: string;
}

/** The link to a restaurant's page: `/restaurants/pizzeria-vesa`. */
export const restaurantLink = (restaurantId: RestaurantId): string =>
    `/restaurants/${encodeURIComponent(restaurantId)}`;

/** A cart line as the page shows it, with its options joined as the mockup does. */
function lineView(line: CartLine): ICartLineView {
    const names = line.options.map((option) => option.name);
    const price = line.linePrice();
    return {
        key: line.key(),
        name: line.name,
        options: names.join(', '),
        price: formatLek(price),
        quantity: line.quantity,
    };
}

/**
 * What the cart page shows of a cart with items: its lines and the items subtotal, the delivery
 * fee to the current address and the total, or the subtotal alone while the fee is not known.
 */
export function cartView(cart: Cart, fee: Money | null): ICartView {
    const lines = cart.lines.map(lineView).toArray();
    const subtotal = cart.subtotal();
    const itemCount = cart.itemCount();
    const subtotalText = formatLek(subtotal);
    const total = fee === null ? null : addMoney(subtotal, fee);
    const totalText = total === null ? null : formatLek(total);
    const feeText = fee === null ? TEXT.cart.feeAtCheckout : formatLek(fee);
    return {
        restaurantName: cart.restaurantName,
        restaurantLink: restaurantLink(cart.restaurantId),
        lines,
        note: cart.note,
        itemsLabel: TEXT.cart.items(itemCount),
        subtotal: subtotalText,
        fee: feeText,
        total: totalText,
        checkoutPrice: totalText ?? subtotalText,
    };
}

/**
 * The delivery fee from a restaurant's page read for the current address's place, or null when
 * the page could not be read or the restaurant does not deliver there.
 */
export function deliveryFeeOf(page: Result<IRestaurantPage, FailureCode>): Money | null {
    if (!page.isOk || page.value.delivery === null) {
        return null;
    }
    return page.value.delivery.fee;
}
