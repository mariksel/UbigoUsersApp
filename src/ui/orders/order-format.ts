import type { Order } from '../../domain/orders/order';
import { OrderStatus } from '../../domain/orders/order-status';
import type { Instant } from '../../domain/system/time/instant';
import { formatTimeOfDay, tiraneTimeOf } from '../../domain/system/time/tirane-time';
import { unreachable } from '../../domain/system/validation/unreachable';
import { BadgeTone } from '../system/components/badge/badge';
import { formatLek } from '../system/text/format';
import { TEXT } from '../system/text/text';

const WORDS = TEXT.orderScreens;

/** An order's number as the customer reads it: `UB-4821`. */
export const orderNumberText = (order: Order): string => WORDS.number(order.number);

/** How many items an order has, counting each one of a line: `3 items`. */
export function itemCountText(order: Order): string {
    const count = order.lines.reduce((sum, line) => sum + line.quantity, 0);
    return WORDS.itemCount(count);
}

/** An order's items and total: `3 items · 3,400 ALL`. */
export function orderSummaryText(order: Order): string {
    const items = itemCountText(order);
    const total = formatLek(order.prices.total);
    return WORDS.summary(items, total);
}

/** A moment as a day and a time in Tirana: `3 Dec, 19:12`. */
export function dateText(instant: Instant): string {
    const { day, month } = tiraneTimeOf(instant);
    const time = formatTimeOfDay(instant);
    const monthName = WORDS.months[month - 1] ?? '';
    return WORDS.date(day, monthName, time);
}

/** A status's label: `On the way`. */
export const statusText = (status: OrderStatus): string => TEXT.orders.status[status];

/** The badge colour of a status: green while in progress or delivered, red when it failed. */
export function statusTone(status: OrderStatus): BadgeTone {
    switch (status) {
        case OrderStatus.Declined:
        case OrderStatus.Cancelled:
            return BadgeTone.Error;
        case OrderStatus.Delivered:
        case OrderStatus.Collected:
            return BadgeTone.Neutral;
        case OrderStatus.AwaitingAcceptance:
        case OrderStatus.Preparing:
        case OrderStatus.OnTheWay:
        case OrderStatus.ReadyForPickup:
            return BadgeTone.Soft;
        default:
            return unreachable(status);
    }
}
