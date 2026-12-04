import type { QuoteFailure } from '../../application-core/orders/orders-api';
import type { Address } from '../../domain/addresses/address';
import type { Cart } from '../../domain/cart/cart';
import { OrderFailure } from '../../domain/orders/order-failure';
import type { OrderQuote } from '../../domain/orders/order-quote';
import { PickupFailure } from '../../domain/orders/pickup-failure';
import { ScheduleFailure } from '../../domain/orders/schedule-failure';
import type { Money } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import type { Duration } from '../../domain/system/time/duration';
import { formatLek } from '../system/text/format';
import { TEXT } from '../system/text/text';

const MS_PER_MINUTE = 60_000;

/** What checkout has read: the cart, the current address, the quote and whether signed in. */
export interface ICheckoutState {
    /** The cart checked out, with items. */
    readonly cart: Cart;
    /** The current delivery address; null before one is set. */
    readonly address: Address | null;
    /** The backend's quote for the cart to the address; null while there is no address. */
    readonly quote: Result<OrderQuote, QuoteFailure> | null;
    /** Whether the customer is signed in, which placing the order needs (FND-14). */
    readonly isSignedIn: boolean;
}

/** The delivery address as checkout shows it. */
export interface IAddressView {
    /** The street and number: "Rruga Myslym Shyri 24". */
    readonly street: string;
    /** The city, apartment and floor: "Tirana · Apartment 5, 2nd floor". */
    readonly details: string;
    /** The instructions for the driver; empty for none. */
    readonly instructions: string;
}

/** One line of the order summary: "2× Pepperoni pizza" and its price. */
export interface ISummaryLineView {
    /** What tells the line apart. */
    readonly key: string;
    /** How many of what. */
    readonly label: string;
    /** The line's price. */
    readonly price: string;
}

/** What the checkout page shows (REQ-CHK, docs/design/modules/orders.md). */
export interface ICheckoutView {
    /** The restaurant's name, under the title. */
    readonly restaurantName: string;
    /** The delivery address, or null before one is set. */
    readonly address: IAddressView | null;
    /** "Estimated 25–35 min after the restaurant accepts", or null without a quote. */
    readonly estimate: string | null;
    /** Cash on delivery's line, with the total when it is known. */
    readonly payInCash: string;
    /** The lines: the quote's at current prices, or the cart's without a quote. */
    readonly lines: readonly ISummaryLineView[];
    /** "Items (3)". */
    readonly itemsLabel: string;
    /** The items subtotal. */
    readonly subtotal: string;
    /** The delivery fee, or null without a quote. */
    readonly fee: string | null;
    /** The total to pay in cash, or null without a quote. */
    readonly total: string | null;
    /** The cart's note for the restaurant; empty for none. */
    readonly note: string;
    /** Why the quote could not be given, or null. */
    readonly failure: string | null;
    /** Whether the customer is signed in. */
    readonly isSignedIn: boolean;
    /** The place-order button's label: "Place order", or "Sign in to place order". */
    readonly placeLabel: string;
    /** The price on the place-order button: the total, or the subtotal without a quote. */
    readonly placePrice: string;
}

const minutesOf = (duration: Duration): number =>
    Math.round(duration.milliseconds / MS_PER_MINUTE);

/** The address as checkout shows it, with the apartment and floor after the city. */
export function addressView(address: Address): IAddressView {
    const { apartment, floor } = address;
    const apartmentText = apartment === null ? null : TEXT.checkout.apartment(apartment);
    const home = [apartmentText, floor].filter((part) => part !== null).join(', ');
    const details = home === '' ? address.city : `${address.city} · ${home}`;
    return {
        street: TEXT.checkout.street(address.street, address.houseNumber),
        details,
        instructions: address.instructions ?? '',
    };
}

/** Why a scheduled or pickup order could not be priced. */
type ScheduleOrPickupFailure =
    ScheduleFailure | typeof PickupFailure.OneRestaurantOnly | typeof PickupFailure.NotOffered;

const SCHEDULE_OR_PICKUP_FAILURES: ReadonlySet<QuoteFailure> = new Set<QuoteFailure>([
    ScheduleFailure.NotToday,
    ScheduleFailure.TooSoon,
    ScheduleFailure.OutsideOpeningHours,
    PickupFailure.OneRestaurantOnly,
    PickupFailure.NotOffered,
]);

/**
 * Whether a quote failed for a slot or for pickup. Today's checkout neither schedules nor picks
 * up, so no quote it asks for fails so; their words come with those screens in I03.
 */
const isScheduleOrPickupFailure = (code: QuoteFailure): code is ScheduleOrPickupFailure =>
    SCHEDULE_OR_PICKUP_FAILURES.has(code);

/** Why a quote failed, in words. */
export function quoteFailureText(code: QuoteFailure): string {
    const words = TEXT.checkout.quoteFailure;
    if (isScheduleOrPickupFailure(code)) {
        return words.other;
    }
    switch (code) {
        case OrderFailure.RestaurantClosed:
            return words.closed;
        case OrderFailure.OutOfRange:
            return words.outOfRange;
        case OrderFailure.ItemUnavailable:
            return words.unavailable;
        case OrderFailure.NetworkUnavailable:
            return words.network;
        case OrderFailure.NoItems:
        case OrderFailure.RestaurantNotFound:
        default:
            return words.other;
    }
}

/** A line of the summary, from the quote's or the cart's lines. */
interface ISummarySource {
    readonly name: string;
    readonly quantity: number;
    linePrice(): Money;
}

/** The prices checkout shows, from the quote or, without one, from the cart. */
interface IPricesView {
    readonly lines: readonly ISummaryLineView[];
    readonly subtotal: string;
    readonly fee: string | null;
    readonly total: string | null;
    readonly estimate: string | null;
}

function summaryLine(line: ISummarySource, index: number): ISummaryLineView {
    const price = line.linePrice();
    return {
        key: `${index}|${line.name}`,
        label: TEXT.checkout.line(line.quantity, line.name),
        price: formatLek(price),
    };
}

function estimateOf(quote: OrderQuote): string {
    const earliest = minutesOf(quote.earliestDelivery);
    const latest = minutesOf(quote.latestDelivery);
    const range = TEXT.time.minutesRange(earliest, latest);
    return TEXT.checkout.estimate(range);
}

/** The quote's prices, lines and delivery time, as the backend gives them now. */
function quotedPrices(quote: OrderQuote): IPricesView {
    const { prices } = quote;
    return {
        lines: quote.lines.map(summaryLine).toArray(),
        subtotal: formatLek(prices.itemsSubtotal),
        fee: formatLek(prices.deliveryFee),
        total: formatLek(prices.total),
        estimate: estimateOf(quote),
    };
}

/** The cart's lines and subtotal, at the prices the menu showed, while there is no quote. */
function cartPrices(cart: Cart): IPricesView {
    const subtotal = cart.subtotal();
    return {
        lines: cart.lines.map(summaryLine).toArray(),
        subtotal: formatLek(subtotal),
        fee: null,
        total: null,
        estimate: null,
    };
}

/** The quote, when it was given. */
const quoteOf = (state: ICheckoutState): OrderQuote | null =>
    state.quote?.isOk === true ? state.quote.value : null;

/** Why the quote was not given, in words, or null when it was or was not asked for. */
const failureOf = (state: ICheckoutState): string | null =>
    state.quote?.isOk === false ? quoteFailureText(state.quote.code) : null;

/**
 * What checkout shows: the address, the delivery time and the prices from the backend's quote,
 * cash on delivery, and the place-order button, which reads "Sign in to place order" while
 * signed out (docs/design/ui/README.md#sign-in-at-checkout). Without an address or a quote, it
 * shows the cart's lines and subtotal.
 */
export function checkoutView(state: ICheckoutState): ICheckoutView {
    const { cart, address, isSignedIn } = state;
    const quote = quoteOf(state);
    const prices = quote === null ? cartPrices(cart) : quotedPrices(quote);
    const { total } = prices;
    const itemCount = cart.itemCount();
    return {
        restaurantName: cart.restaurantName,
        address: address === null ? null : addressView(address),
        estimate: prices.estimate,
        payInCash: total === null ? TEXT.checkout.payInCashLater : TEXT.checkout.payInCash(total),
        lines: prices.lines,
        itemsLabel: TEXT.checkout.items(itemCount),
        subtotal: prices.subtotal,
        fee: prices.fee,
        total,
        note: cart.note,
        failure: failureOf(state),
        isSignedIn,
        placeLabel: isSignedIn ? TEXT.checkout.placeOrder : TEXT.checkout.signInToPlace,
        placePrice: total ?? prices.subtotal,
    };
}
