import { describe, expect, it } from 'vitest';

import type { QuoteFailure } from '../../application-core/orders/orders-api';
import { Address } from '../../domain/addresses/address';
import { OrderFailure } from '../../domain/orders/order-failure';
import { PickupFailure } from '../../domain/orders/pickup-failure';
import { ScheduleFailure } from '../../domain/orders/schedule-failure';
import { City } from '../../domain/system/albania/city';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { fail, succeed } from '../../domain/system/results/result';
import { sampleCart } from '../cart/sample-cart.testing';
import { sampleQuote } from './sample-quote.testing';
import { addressView, checkoutView, quoteFailureText } from './checkout-view';
import type { ICheckoutState } from './checkout-view';

function address(
    floor: string | null,
    apartment: string | null,
    instructions: string | null = null,
): Address {
    const position = GeoPoint.at(41.3262, 19.8152);
    return Address.create({
        position,
        city: City.Tirana,
        street: 'Rruga Myslym Shyri',
        houseNumber: '24',
        floor,
        apartment,
        instructions,
        label: null,
    });
}

const HOME = address('2nd floor', '5');

function state(fields: Partial<ICheckoutState>): ICheckoutState {
    const cart = sampleCart();
    const quote = sampleQuote();
    return { cart, address: HOME, quote: succeed(quote), isSignedIn: false, ...fields };
}

describe('the checkout view', () => {
    it('shows the quote’s lines, prices and delivery time', () => {
        const checkout = state({});

        const view = checkoutView(checkout);

        expect(view).toMatchObject({
            restaurantName: 'Pizzeria Vesa',
            estimate: 'Estimated 25–35 min after the restaurant accepts',
            payInCash: 'Pay 3,400 ALL in cash when the order arrives',
            lines: [
                { label: '2× pepperoni-pizza', price: '2,600 ALL' },
                { label: '1× caesar-salad', price: '650 ALL' },
            ],
            itemsLabel: 'Items (3)',
            subtotal: '3,250 ALL',
            fee: '150 ALL',
            total: '3,400 ALL',
            failure: null,
        });
    });

    it('asks a signed-out customer to sign in to place the order', () => {
        const checkout = state({ isSignedIn: false });

        const view = checkoutView(checkout);

        expect([view.placeLabel, view.placePrice]).toEqual([
            'Sign in to place order',
            '3,400 ALL',
        ]);
    });

    it('offers a signed-in customer to place the order', () => {
        const checkout = state({ isSignedIn: true });

        const view = checkoutView(checkout);

        expect(view.placeLabel).toBe('Place order');
    });

    it('shows the cart’s lines and subtotal without an address', () => {
        const checkout = state({ address: null, quote: null });

        const view = checkoutView(checkout);

        expect(view).toMatchObject({
            address: null,
            estimate: null,
            fee: null,
            total: null,
            subtotal: '3,250 ALL',
            placePrice: '3,250 ALL',
            payInCash: 'Pay in cash when the order arrives',
            failure: null,
        });
        expect(view.lines).toHaveLength(2);
    });

    it('says why the quote failed', () => {
        const checkout = state({ quote: fail(OrderFailure.RestaurantClosed) });

        const view = checkoutView(checkout);

        expect([view.failure, view.total]).toEqual([
            'The restaurant is closed now, so the order cannot be placed.',
            null,
        ]);
    });

    it('shows the cart’s note', () => {
        const cart = sampleCart('No onions');
        const checkout = state({ cart });

        const view = checkoutView(checkout);

        expect(view.note).toBe('No onions');
    });
});

describe('the address at checkout', () => {
    it('shows the street, then the city, apartment and floor', () => {
        const view = addressView(HOME);

        expect(view).toEqual({
            street: 'Rruga Myslym Shyri 24',
            details: 'Tirana · Apartment 5, 2nd floor',
            instructions: '',
        });
    });

    it('shows the city alone without an apartment or floor, and the instructions', () => {
        const plain = address(null, null, 'Ring twice');

        const view = addressView(plain);

        expect([view.details, view.instructions]).toEqual(['Tirana', 'Ring twice']);
    });
});

describe('a quote failure', () => {
    it.each<[QuoteFailure, string]>([
        [
            OrderFailure.RestaurantClosed,
            'The restaurant is closed now, so the order cannot be placed.',
        ],
        [OrderFailure.OutOfRange, 'The restaurant does not deliver to this address.'],
        [OrderFailure.ItemUnavailable, 'An item in your cart is no longer available.'],
        [
            OrderFailure.NetworkUnavailable,
            'The prices could not be checked. Check your connection and try again.',
        ],
        [
            OrderFailure.NoItems,
            'The order could not be priced. Go back to the cart and try again.',
        ],
        [
            OrderFailure.RestaurantNotFound,
            'The order could not be priced. Go back to the cart and try again.',
        ],
        [
            ScheduleFailure.TooSoon,
            'The order could not be priced. Go back to the cart and try again.',
        ],
        [
            PickupFailure.OneRestaurantOnly,
            'The order could not be priced. Go back to the cart and try again.',
        ],
    ])('%s reads in words', (code, words) => {
        const text = quoteFailureText(code);

        expect(text).toBe(words);
    });
});
