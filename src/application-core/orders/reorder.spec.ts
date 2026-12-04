import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { Cart } from '../../domain/cart/cart';
import { toCustomerId } from '../../domain/account/customer-id';
import { Address } from '../../domain/addresses/address';
import { toOrderNumber } from '../../domain/orders/numbers';
import { Order } from '../../domain/orders/order';
import { OrderLine } from '../../domain/orders/order-line';
import { PriceBreakdown } from '../../domain/orders/price-breakdown';
import { ItemChoice } from '../../domain/restaurants/item-choice';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import {
    CAESAR_SALAD,
    PEPPERONI,
    TEST_MENU,
    testOption,
    testRestaurant,
} from '../../domain/restaurants/menu.testing';
import { toOptionId } from '../../domain/restaurants/option-id';
import { City } from '../../domain/system/albania/city';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { Instant } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import { orderItemsOf } from './cart-items';
import { reorderCart } from './reorder';

const RESTAURANT = testRestaurant();
const MEDIUM_ID = toOptionId('size-medium');
const OLIVES_ID = toOptionId('extra-olives');
const TWO = toCount(2);
const ONE = toCount(1);

function chosen(choice: ReturnType<typeof ItemChoice.choose>): ItemChoice {
    return required(choice.isOk ? choice.value : undefined, 'a valid choice');
}

const PIZZA_CHOICE = ItemChoice.choose(PEPPERONI, [MEDIUM_ID, OLIVES_ID]);
const PIZZA = chosen(PIZZA_CHOICE);
const PIZZA_LINE = OrderLine.ofChoice(PIZZA, TWO);
const SALAD_CHOICE = ItemChoice.choose(CAESAR_SALAD, []);
const SALAD = chosen(SALAD_CHOICE);
const SALAD_LINE = OrderLine.ofChoice(SALAD, ONE);
const GONE_LINE = OrderLine.create({
    menuItemId: toMenuItemId('calzone'),
    name: 'Calzone',
    price: toMoney(900),
    options: List(),
    quantity: ONE,
    isAgeRestricted: false,
});
const TRUFFLE = testOption('extra-truffle', 400);
const LOST_OPTION_LINE = OrderLine.create({
    menuItemId: PEPPERONI.id,
    name: PEPPERONI.name,
    price: PEPPERONI.price,
    options: List([TRUFFLE]),
    quantity: ONE,
    isAgeRestricted: false,
});

function pastOrder(lines: readonly OrderLine[]): Order {
    const orderLines = List(lines);
    const linePrices = orderLines.map((line) => line.linePrice());
    const fee = toMoney(150);
    const prices = PriceBreakdown.of(linePrices, fee);
    const position = GeoPoint.at(41.3262, 19.8152);
    const deliveryAddress = Address.create({
        position,
        city: City.Tirana,
        street: 'Rruga Myslym Shyri',
        houseNumber: '24',
        floor: null,
        apartment: null,
        instructions: null,
        label: null,
    });
    return Order.create({
        id: toOrderId('order-1'),
        number: toOrderNumber(1),
        customerId: toCustomerId('demo-customer'),
        restaurantId: RESTAURANT.id,
        restaurantName: RESTAURANT.name,
        lines: orderLines,
        prices,
        payWith: null,
        noteForRestaurant: '',
        deliveryAddress,
        placedAt: Instant.ofEpochMilliseconds(1_796_299_200_000),
    });
}

describe('reordering', () => {
    it("puts the order's items in a new cart, with their options and quantities", () => {
        const order = pastOrder([PIZZA_LINE, SALAD_LINE]);

        const { cart, leftOut } = reorderCart(order, RESTAURANT, TEST_MENU);

        const items = orderItemsOf(cart);
        expect(items).toEqual([
            { menuItemId: PEPPERONI.id, optionIds: [MEDIUM_ID, OLIVES_ID], quantity: TWO },
            { menuItemId: CAESAR_SALAD.id, optionIds: [], quantity: ONE },
        ]);
        expect(leftOut.size).toBe(0);
        expect(cart.restaurantId).toBe(RESTAURANT.id);
    });

    it.each<[string, OrderLine]>([
        ['an item no longer on the menu', GONE_LINE],
        ['an item whose options are no longer offered', LOST_OPTION_LINE],
    ])('leaves out %s, and says so', (_name, line) => {
        const order = pastOrder([SALAD_LINE, line]);

        const { cart, leftOut } = reorderCart(order, RESTAURANT, TEST_MENU);

        const items = orderItemsOf(cart);
        const left = leftOut.toArray();
        expect(items).toHaveLength(1);
        expect(left).toEqual([line]);
    });
});

describe("a cart's items for an order", () => {
    it('are none for an empty cart', () => {
        const cart = Cart.createNew(RESTAURANT);

        const items = orderItemsOf(cart);

        expect(items).toEqual([]);
    });
});
