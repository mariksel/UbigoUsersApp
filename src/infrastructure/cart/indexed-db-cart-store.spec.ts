import { afterEach, describe, expect, it, vi } from 'vitest';

import { CartStoreFailure } from '../../application-core/cart/cart-store-failure';
import { Cart } from '../../domain/cart/cart';
import { ItemChoice } from '../../domain/restaurants/item-choice';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toOptionId } from '../../domain/restaurants/option-id';
import { toCount } from '../../domain/system/math/math';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { sampleRestaurant, SampleRestaurantId } from '../restaurants/sample-restaurants';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { FakeStore } from '../system/fake-backend/fake-store';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { fromPersistedCart, toPersistedCart } from './cart-mapping';
import { CART_KEY, CART_STORE, IndexedDbCartStore } from './indexed-db-cart-store';
import { isPersistedCart } from './persisted-cart';

const VESA = sampleRestaurant(SampleRestaurantId.PizzeriaVesa)!;

/** The value of a result that must have succeeded. */
function succeeded<T>(result: Result<T, FailureCode>): T {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}

/** One of Pizzeria Vesa's items by ID, with options chosen by ID. */
function chosen(itemId: string, ...optionIds: readonly string[]): ItemChoice {
    const id = toMenuItemId(itemId);
    const item: MenuItem = VESA.menu.item(id)!;
    const ids = optionIds.map(toOptionId);
    const choice = ItemChoice.choose(item, ids);
    return succeeded(choice);
}

/** The mockups' sample cart, with a note. */
function sampleCart(): Cart {
    const empty = Cart.createNew(VESA.restaurant);
    const pizza = chosen('vesa-pepperoni-pizza', 'size-medium', 'extra-mozzarella');
    const salad = chosen('vesa-caesar-salad');
    const two = toCount(2);
    const one = toCount(1);
    const addingPizza = empty.add(VESA.restaurant.id, pizza, two);
    const withPizza = succeeded(addingPizza);
    const addingSalad = withPizza.add(VESA.restaurant.id, salad, one);
    const withSalad = succeeded(addingSalad);
    return withSalad.withNote('No onions, please.');
}

let opened: ITestFakeBackend[] = [];

function backendFor(factory?: IDBFactory): ITestFakeBackend {
    const test = testFakeBackend(factory);
    opened = [...opened, test];
    return test;
}

afterEach(async () => {
    vi.restoreAllMocks();
    const closing = opened.map(({ backend }) => backend.close());
    opened = [];
    await Promise.all(closing);
});

describe('the cart kept on the device', () => {
    it('is not there at first', async () => {
        const { backend } = backendFor();
        const store = new IndexedDbCartStore(backend);

        const cart = await store.load();

        expect(cart).toBeUndefined();
    });

    it('is kept as it was saved, and survives reloading the app', async () => {
        const first = backendFor();
        const store = new IndexedDbCartStore(first.backend);
        const cart = sampleCart();
        const saved = await store.save(cart);
        await first.backend.close();
        const second = backendFor(first.factory);
        const reloaded = new IndexedDbCartStore(second.backend);

        const loaded = await reloaded.load();

        expect(saved).toEqual({ isOk: true, value: cart });
        expect(loaded).toEqual(cart);
        expect(loaded?.subtotal()).toBe(3250);
        expect(loaded?.note).toBe('No onions, please.');
    });

    it('replaces the cart saved before', async () => {
        const { backend } = backendFor();
        const store = new IndexedDbCartStore(backend);
        const cart = sampleCart();
        const pizzaKey = cart.lines.first()!.key();
        const emptier = cart.without(pizzaKey);
        await store.save(cart);

        await store.save(emptier);

        const loaded = await store.load();
        expect(loaded?.itemCount()).toBe(1);
    });

    it('is dropped when cleared', async () => {
        const { backend } = backendFor();
        const store = new IndexedDbCartStore(backend);
        const cart = sampleCart();
        await store.save(cart);

        await store.clear();

        const loaded = await store.load();
        expect(loaded).toBeUndefined();
    });

    it('is dropped by a reset', async () => {
        const { backend } = backendFor();
        const store = new IndexedDbCartStore(backend);
        const cart = sampleCart();
        await store.save(cart);

        await backend.reset();

        const loaded = await store.load();
        expect(loaded).toBeUndefined();
    });

    it('is dropped when it breaks the cart’s rules, so the app still starts', async () => {
        const { backend } = backendFor();
        const store = new IndexedDbCartStore(backend);
        const cart = sampleCart();
        const record = toPersistedCart(cart);
        const line = record.lines[0]!;
        const raw = backend.store(CART_STORE);
        await raw.put({ ...record, lines: [line, line] });

        const loaded = await store.load();

        const kept = await raw.get(CART_KEY);
        expect(loaded).toBeUndefined();
        expect(kept).toBeUndefined();
    });

    it('says when the device’s storage is full, and keeps nothing', async () => {
        const { backend } = backendFor();
        const store = new IndexedDbCartStore(backend);
        const full = new DOMException('The quota has been exceeded.', 'QuotaExceededError');
        vi.spyOn(FakeStore.prototype, 'put').mockRejectedValueOnce(full);
        const cart = sampleCart();

        const saved = await store.save(cart);

        const loaded = await store.load();
        expect(saved).toEqual({ isOk: false, code: CartStoreFailure.StorageFull });
        expect(loaded).toBeUndefined();
    });

    it('lets any other storage failure through, as a bug', async () => {
        const { backend } = backendFor();
        const store = new IndexedDbCartStore(backend);
        const broken = new Error('Storage broke.');
        vi.spyOn(FakeStore.prototype, 'put').mockRejectedValueOnce(broken);
        const cart = sampleCart();

        const saving = store.save(cart);

        await expect(saving).rejects.toBe(broken);
    });
});

describe('the cart as it is kept', () => {
    const kept = sampleCart();
    const record = toPersistedCart(kept);
    const line = record.lines[0]!;
    const option = line.options[0]!;

    it('maps back to the same cart', () => {
        const cart = sampleCart();

        const back = fromPersistedCart(record);

        expect(back).toEqual(cart);
    });

    it.each<[string, unknown, boolean]>([
        ['the cart', record, true],
        ['an empty cart', { ...record, lines: [] }, true],
        ['a line with no picture', { ...record, lines: [{ ...line, illustration: null }] }, true],
        ['a later version', { ...record, schemaVersion: 2 }, false],
        ['a malformed restaurant', { ...record, restaurantId: 'not an id' }, false],
        ['no restaurant name', { ...record, restaurantName: ' ' }, false],
        ['no note', { ...record, note: undefined }, false],
        ['lines that are not a list', { ...record, lines: 'none' }, false],
        ['a line of 0', { ...record, lines: [{ ...line, quantity: 0 }] }, false],
        ['an unknown picture', { ...record, lines: [{ ...line, illustration: 'photo' }] }, false],
        ['a fractional price', { ...record, lines: [{ ...line, priceLek: 9.5 }] }, false],
        [
            'an option with a negative price',
            { ...record, lines: [{ ...line, options: [{ ...option, extraPriceLek: -1 }] }] },
            false,
        ],
        ['a line that is not an object', { ...record, lines: [null] }, false],
        ['nothing', null, false],
    ])('reads %s as a kept cart: %s', (_case, value, isExpected) => {
        const isCart = isPersistedCart(value);

        expect(isCart).toBe(isExpected);
    });

    it('maps a line with no picture', () => {
        const pictureless = { ...record, lines: [{ ...line, illustration: null }] };

        const cart = fromPersistedCart(pictureless);

        const illustration = cart.lines.first()?.illustration;
        expect(illustration).toBeNull();
    });

    it('refuses to map a picture this release does not know', () => {
        const unknown = { ...record, lines: [{ ...line, illustration: 'photo' }] };

        const mapping = (): Cart => fromPersistedCart(unknown);

        expect(mapping).toThrow(RangeError);
    });
});
