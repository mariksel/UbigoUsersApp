import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { deepFrozen } from '../system/classes/deep-freeze.testing';
import { toRestaurantId } from '../system/ids/restaurant-id';
import { toCount } from '../system/math/math';
import type { FailureCode, Result } from '../system/results/result';
import { ItemChoice } from '../restaurants/item-choice';
import type { MenuItem } from '../restaurants/menu-item';
import { CAESAR_SALAD, PEPPERONI, testRestaurant } from '../restaurants/menu.testing';
import { toOptionId } from '../restaurants/option-id';
import { Cart } from './cart';
import { CartFailure } from './cart-failure';
import { CartLine } from './cart-line';

const VESA = testRestaurant();
const NONE = toCount(0);

/** The value of a result that must have succeeded. */
function succeeded<T>(result: Result<T, FailureCode>): T {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}

/** An item with options chosen by ID, which must be a valid choice. */
function chosen(item: MenuItem, ...optionIds: readonly string[]): ItemChoice {
    const ids = optionIds.map(toOptionId);
    const choice = ItemChoice.choose(item, ids);
    return succeeded(choice);
}

/** A cart with an item added to it, which must succeed. */
function adding(cart: Cart, choice: ItemChoice, quantity: number): Cart {
    const count = toCount(quantity);
    const added = cart.add(VESA.id, choice, count);
    return succeeded(added);
}

/** The mockups' sample cart: 2 medium pepperoni with extra mozzarella, and 1 Caesar salad. */
function sampleCart(): Cart {
    const empty = Cart.createNew(VESA);
    const pizza = chosen(PEPPERONI, 'size-medium', 'extra-mozzarella');
    const salad = chosen(CAESAR_SALAD);
    const withPizza = adding(empty, pizza, 2);
    const cart = adding(withPizza, salad, 1);
    return deepFrozen(cart);
}

describe('a new cart', () => {
    it('is empty, for one restaurant, with no note', () => {
        const cart = Cart.createNew(VESA);

        const isEmpty = cart.isEmpty();
        const itemCount = cart.itemCount();
        const subtotal = cart.subtotal();
        expect(cart).toMatchObject({
            restaurantId: VESA.id,
            restaurantName: 'Pizzeria Vesa',
            note: '',
        });
        expect(isEmpty).toBe(true);
        expect(itemCount).toBe(0);
        expect(subtotal).toBe(0);
    });
});

describe('the mockups’ sample cart', () => {
    it('holds 3 items for a subtotal of 3,250 ALL', () => {
        const cart = sampleCart();

        const itemCount = cart.itemCount();
        const subtotal = cart.subtotal();

        expect(itemCount).toBe(3);
        expect(subtotal).toBe(3250);
    });

    it('prices each line as the menu showed it', () => {
        const cart = sampleCart();

        const prices = cart.lines.map((line) => [line.unitPrice(), line.linePrice()]).toArray();

        expect(prices).toEqual([
            [1300, 2600],
            [650, 650],
        ]);
    });

    it('cannot change', () => {
        const cart = sampleCart();

        const isFrozen = Object.isFrozen(cart);

        expect(isFrozen).toBe(true);
    });
});

describe('adding to a cart', () => {
    it('adds to the line of the same item and options, whatever their order', () => {
        const cart = sampleCart();
        const samePizza = chosen(PEPPERONI, 'extra-mozzarella', 'size-medium');

        const added = adding(cart, samePizza, 1);

        const quantities = added.lines.map((line) => line.quantity).toArray();
        const subtotal = added.subtotal();
        expect(quantities).toEqual([3, 1]);
        expect(subtotal).toBe(4550);
    });

    it('makes a new line for the same item with other options', () => {
        const cart = sampleCart();
        const smallPizza = chosen(PEPPERONI, 'size-small');

        const added = adding(cart, smallPizza, 1);

        const keys = added.lines.map((line) => line.key()).toArray();
        expect(keys).toEqual([
            'pepperoni-pizza|extra-mozzarella,size-medium',
            'caesar-salad|',
            'pepperoni-pizza|size-small',
        ]);
    });

    it('refuses an item from another restaurant, and keeps the cart', () => {
        const cart = sampleCart();
        const salad = chosen(CAESAR_SALAD);
        const other = toRestaurantId('kodra-burger-co');
        const one = toCount(1);

        const added = cart.add(other, salad, one);

        const itemCount = cart.itemCount();
        expect(added).toEqual({ isOk: false, code: CartFailure.OtherRestaurant });
        expect(itemCount).toBe(3);
    });
});

describe('changing a cart', () => {
    const pizzaKey = 'pepperoni-pizza|extra-mozzarella,size-medium';
    const saladKey = 'caesar-salad|';

    it('finds a line by its key', () => {
        const cart = sampleCart();

        const line = cart.line(saladKey);
        const none = cart.line('calzone|');

        expect(line?.name).toBe('caesar-salad');
        expect(none).toBeUndefined();
    });

    it('changes a line’s quantity', () => {
        const cart = sampleCart();
        const five = toCount(5);

        const changed = cart.withQuantity(saladKey, five);

        const itemCount = changed.itemCount();
        const subtotal = changed.subtotal();
        expect(itemCount).toBe(7);
        expect(subtotal).toBe(5850);
    });

    it.each<[string, (cart: Cart) => Cart]>([
        ['a quantity of 0', (cart): Cart => cart.withQuantity(pizzaKey, NONE)],
        ['removing it', (cart): Cart => cart.without(pizzaKey)],
    ])('drops a line for %s', (_case, change) => {
        const cart = sampleCart();

        const changed = change(cart);

        const keys = changed.lines.map((line) => line.key()).toArray();
        const subtotal = changed.subtotal();
        expect(keys).toEqual([saladKey]);
        expect(subtotal).toBe(650);
    });

    it('becomes empty when its last line goes, and keeps its restaurant', () => {
        const cart = sampleCart();

        const emptied = cart.without(pizzaKey).without(saladKey);

        const isEmpty = emptied.isEmpty();
        expect(isEmpty).toBe(true);
        expect(emptied.restaurantId).toBe(VESA.id);
    });

    it('keeps a note for the restaurant', () => {
        const cart = sampleCart();

        const noted = cart.withNote('Ring the bell twice.');

        expect(noted.note).toBe('Ring the bell twice.');
        expect(noted.lines).toBe(cart.lines);
    });
});

describe('a cart from its fields', () => {
    it('refuses two lines of the same item and options', () => {
        const cart = sampleCart();
        const first = cart.lines.first()!;
        const lines = List([first, first]);

        const making = (): Cart =>
            Cart.create({
                restaurantId: cart.restaurantId,
                restaurantName: cart.restaurantName,
                lines,
                note: '',
            });

        expect(making).toThrow(RangeError);
    });
});

describe('a cart line', () => {
    it.each<[string, string, number]>([
        ['no name', ' ', 1],
        ['a quantity of 0', 'Caesar salad', 0],
    ])('refuses %s', (_case, name, quantity) => {
        const line = sampleCart().lines.last()!;

        const making = (): CartLine =>
            CartLine.create({
                menuItemId: line.menuItemId,
                name,
                illustration: line.illustration,
                price: line.price,
                options: line.options,
                quantity: toCount(quantity),
            });

        expect(making).toThrow(RangeError);
    });

    it('refuses the same option twice', () => {
        const line = sampleCart().lines.first()!;
        const options = line.options.concat(line.options);

        const making = (): CartLine =>
            CartLine.create({
                menuItemId: line.menuItemId,
                name: line.name,
                illustration: line.illustration,
                price: line.price,
                options,
                quantity: line.quantity,
            });

        expect(making).toThrow(RangeError);
    });
});
