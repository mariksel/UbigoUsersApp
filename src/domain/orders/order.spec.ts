import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toCustomerId } from '../account/customer-id';
import { toMenuItemId } from '../restaurants/menu-item-id';
import { City } from '../system/albania/city';
import { toOrderId } from '../system/ids/order-id';
import { toRestaurantId } from '../system/ids/restaurant-id';
import { toCount } from '../system/math/math';
import type { Money } from '../system/money/numbers';
import { toMoney } from '../system/money/numbers';
import { GeoPoint } from '../system/places/geo-point';
import { Duration } from '../system/time/duration';
import { Instant } from '../system/time/instant';
import { Address } from '../addresses/address';
import { toOrderNumber } from './numbers';
import { Order } from './order';
import { OrderLine } from './order-line';
import { OrderQuote } from './order-quote';
import { PriceBreakdown } from './price-breakdown';

const BYREK = OrderLine.create({
    menuItemId: toMenuItemId('byrek'),
    name: 'Byrek',
    price: toMoney(150),
    options: List(),
    quantity: toCount(2),
    isAgeRestricted: false,
});
const FEE = toMoney(100);
const PRICES = PriceBreakdown.create({
    itemsSubtotal: toMoney(300),
    deliveryFee: FEE,
    total: toMoney(400),
});
const WRONG_PRICES = PriceBreakdown.create({
    itemsSubtotal: toMoney(150),
    deliveryFee: FEE,
    total: toMoney(250),
});
const HOME = {
    position: GeoPoint.at(41.3262, 19.8152),
    city: City.Tirana,
    street: 'Rruga Myslym Shyri',
    houseNumber: '24',
    floor: '2',
    apartment: '5',
    instructions: 'Ring twice.',
    label: 'Home',
};
const ADDRESS = Address.create(HOME);
const PLACED_AT = Instant.ofEpochMilliseconds(1_796_299_200_000);

function orderOf(
    lines: List<OrderLine>,
    prices: PriceBreakdown,
    payWith: Money | null = null,
): Order {
    return Order.create({
        id: toOrderId('order-1'),
        number: toOrderNumber(1),
        customerId: toCustomerId('demo-customer'),
        restaurantId: toRestaurantId('byrektore-lulja'),
        restaurantName: 'Byrektore Lulja',
        lines,
        prices,
        payWith,
        noteForRestaurant: '',
        deliveryAddress: ADDRESS,
        placedAt: PLACED_AT,
    });
}

function quoteOf(lines: List<OrderLine>, prices: PriceBreakdown, latest: number): OrderQuote {
    return OrderQuote.create({
        restaurantId: toRestaurantId('byrektore-lulja'),
        restaurantName: 'Byrektore Lulja',
        lines,
        prices,
        earliestDelivery: Duration.ofMinutes(25),
        latestDelivery: Duration.ofMinutes(latest),
    });
}

describe('an order', () => {
    it.each<[string, Money | null, Money | null]>([
        ['gives the change from what the customer pays with', toMoney(500), toMoney(100)],
        ['gives no change when the customer pays nothing ahead', null, null],
    ])('%s', (_name, payWith, change) => {
        const lines = List([BYREK]);
        const order = orderOf(lines, PRICES, payWith);

        const due = order.changeDue();

        expect(due).toBe(change);
    });

    it.each<[string, List<OrderLine>, PriceBreakdown, Money | null]>([
        ['no lines', List(), PRICES, null],
        ['lines that do not make its subtotal', List([BYREK]), WRONG_PRICES, null],
        ['an amount to pay with below its total', List([BYREK]), PRICES, toMoney(300)],
    ])('refuses %s', (_name, lines, prices, payWith) => {
        const making = (): Order => orderOf(lines, prices, payWith);

        expect(making).toThrow(RangeError);
    });
});

describe('a quote', () => {
    it('keeps the prices and the delivery time range', () => {
        const lines = List([BYREK]);

        const quote = quoteOf(lines, PRICES, 35);

        expect(quote.prices.total).toBe(400);
        expect(quote.latestDelivery.milliseconds).toBe(35 * 60_000);
    });

    it.each<[string, List<OrderLine>, PriceBreakdown, number]>([
        ['no lines', List(), PRICES, 35],
        ['lines that do not make its subtotal', List([BYREK]), WRONG_PRICES, 35],
        ['a range that ends before it starts', List([BYREK]), PRICES, 20],
    ])('refuses %s', (_name, lines, prices, latest) => {
        const making = (): OrderQuote => quoteOf(lines, prices, latest);

        expect(making).toThrow(RangeError);
    });
});
