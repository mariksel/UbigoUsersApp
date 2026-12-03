import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { Order } from '../../domain/orders/order';
import { OrderStatus } from '../../domain/orders/order-status';
import type { OrderVersion } from '../../domain/orders/order-version';
import { formatTimeOfDay } from '../../domain/system/time/tirane-time';
import type { BadgeTone } from '../system/components/badge/badge';
import { formatLek } from '../system/text/format';
import { TEXT } from '../system/text/text';
import { dateText, orderNumberText, statusText, statusTone } from './order-format';

const WORDS = TEXT.orderScreens.receipt;

/** One line of the receipt: `2×  Pepperoni Pizza  Medium, Olives  2,400 ALL`. */
export interface IReceiptLineView {
    /** Its place on the receipt, as a line has no ID of its own. */
    readonly index: number;
    readonly quantity: string;
    readonly name: string;
    /** The options chosen, by name; empty for none. */
    readonly options: string;
    readonly price: string;
}

/** Why an order ended without being delivered, as its receipt says. */
export interface IOutcomeView {
    readonly title: string;
    readonly text: string;
}

/** One status change with its time. */
export interface ITimeView {
    readonly label: string;
    readonly time: string;
}

/** The receipt of an order that has ended. */
export interface IReceiptView {
    /** `Order UB-4821`. */
    readonly title: string;
    readonly restaurant: string;
    readonly placed: string;
    readonly status: string;
    readonly tone: BadgeTone;
    /** Why it was declined or cancelled; null once delivered. */
    readonly outcome: IOutcomeView | null;
    readonly lines: readonly IReceiptLineView[];
    readonly subtotal: string;
    readonly deliveryFee: string;
    readonly total: string;
    /** How it was paid: in cash, or not at all. */
    readonly payment: string;
    /** What the customer paid with and the change; empty when not said or not delivered. */
    readonly change: string;
    readonly address: string;
    readonly times: readonly ITimeView[];
    /** Whether it was delivered, so it can be rated and ordered again. */
    readonly isDelivered: boolean;
}

/** Why the order was declined or cancelled, in the words of `TEXT.orders`. */
export function outcomeOf(version: OrderVersion): IOutcomeView | null {
    const status = version.status();
    if (status === OrderStatus.Declined && version.declineReason !== null) {
        return { title: WORDS.declined, text: TEXT.orders.declineReason[version.declineReason] };
    }
    if (status === OrderStatus.Cancelled && version.cancelledBy !== null) {
        return { title: WORDS.cancelled, text: TEXT.orders.cancelledBy[version.cancelledBy] };
    }
    return null;
}

function linesOf(order: Order): readonly IReceiptLineView[] {
    const lines = order.lines.map((line, index): IReceiptLineView => {
        const linePrice = line.linePrice();
        const optionNames = line.options.map((option) => option.name);
        return {
            index,
            quantity: WORDS.quantity(line.quantity),
            name: line.name,
            options: optionNames.join(', '),
            price: formatLek(linePrice),
        };
    });
    return lines.toArray();
}

function changeOf(order: Order, isDelivered: boolean): string {
    const change = order.changeDue();
    if (!isDelivered || order.payWith === null || change === null) {
        return '';
    }
    const payWith = formatLek(order.payWith);
    const changeText = formatLek(change);
    return WORDS.payWith(payWith, changeText);
}

/** The receipt of an order: what was ordered, what it cost, where it went and when. */
export function receiptView(snapshot: IOrderSnapshot): IReceiptView {
    const { order, version } = snapshot;
    const status = version.status();
    const isDelivered = status === OrderStatus.Delivered;
    const number = orderNumberText(order);
    const times = version.statusChanges.map((change): ITimeView => ({
        label:
            change.status === OrderStatus.AwaitingAcceptance
                ? TEXT.orderScreens.tracking.placed
                : statusText(change.status),
        time: formatTimeOfDay(change.at),
    }));
    const address = order.deliveryAddress;
    return {
        title: TEXT.orderScreens.order.title(number),
        restaurant: order.restaurantName,
        placed: dateText(order.placedAt),
        status: statusText(status),
        tone: statusTone(status),
        outcome: outcomeOf(version),
        lines: linesOf(order),
        subtotal: formatLek(order.prices.itemsSubtotal),
        deliveryFee: formatLek(order.prices.deliveryFee),
        total: formatLek(order.prices.total),
        payment: isDelivered ? WORDS.paidInCash : WORDS.notPaid,
        change: changeOf(order, isDelivered),
        address: WORDS.addressLine(address.street, address.houseNumber),
        times: times.toArray(),
        isDelivered,
    };
}
