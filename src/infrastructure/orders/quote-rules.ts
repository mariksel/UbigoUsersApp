import { List } from 'immutable';

import type { IOrderItemRequest } from '../../application-core/orders/order-item-request';
import type { QuoteFailure } from '../../application-core/orders/orders-api';
import type { IDeliveryPlace } from '../../application-core/restaurants/delivery-place';
import type { IDeliveryQuote } from '../../application-core/restaurants/delivery-quote';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderLine } from '../../domain/orders/order-line';
import { PriceBreakdown } from '../../domain/orders/price-breakdown';
import { ItemChoice } from '../../domain/restaurants/item-choice';
import type { Menu } from '../../domain/restaurants/menu';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { deliveryQuote } from '../restaurants/delivery-rules';
import { opennessAt } from '../restaurants/openness-rules';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';

/** What the fake backend prices an order at: its lines, its breakdown and its delivery. */
export interface IPricedOrder {
    /** The restaurant, with what the backend knows of it. */
    readonly sample: ISampleRestaurant;
    /** The items at the menu's current prices. */
    readonly lines: List<OrderLine>;
    /** The subtotal, delivery fee and total. */
    readonly prices: PriceBreakdown;
    /** The delivery's fee, time range and distance. */
    readonly delivery: IDeliveryQuote;
}

/** One requested item as a line at the menu's current prices, or undefined when it cannot be. */
function lineOf(menu: Menu, request: IOrderItemRequest): OrderLine | undefined {
    const item = menu.item(request.menuItemId);
    if (item === undefined) {
        return undefined;
    }
    const choice = ItemChoice.choose(item, request.optionIds);
    return choice.isOk ? OrderLine.ofChoice(choice.value, request.quantity) : undefined;
}

/**
 * Prices an order as the backend would, from the restaurant's current menu and delivery rules
 * (docs/design/integrations/fake-backend.md#order-progression). It is refused, with nothing made,
 * when it has no items, the restaurant is closed, the place is out of its range, or an item or
 * option is no longer on the menu.
 */
export function priceOrder(
    sample: ISampleRestaurant,
    items: readonly IOrderItemRequest[],
    place: IDeliveryPlace,
    now: Instant,
): Result<IPricedOrder, QuoteFailure> {
    if (items.length === 0 || items.some((item) => item.quantity < 1)) {
        return fail(OrderFailure.NoItems);
    }
    const openness = opennessAt(sample.restaurant, now);
    if (!openness.isOpen) {
        return fail(OrderFailure.RestaurantClosed);
    }
    const delivery = deliveryQuote(sample, place);
    if (delivery === undefined) {
        return fail(OrderFailure.OutOfRange);
    }
    const lines = items.map((item) => lineOf(sample.menu, item));
    const priced = lines.filter((line): line is OrderLine => line !== undefined);
    if (priced.length !== lines.length) {
        return fail(OrderFailure.ItemUnavailable);
    }
    const linePrices = priced.map((line) => line.linePrice());
    const prices = PriceBreakdown.of(linePrices, delivery.fee);
    const pricedLines = List(priced);
    return succeed({ sample, lines: pricedLines, prices, delivery });
}
