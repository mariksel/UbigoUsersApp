import { describe, expect, it } from 'vitest';

import type { IRestaurantPage } from '../../application-core/restaurants/restaurant-page';
import { RestaurantFailure } from '../../application-core/restaurants/restaurant-failure';
import { fail, succeed } from '../../domain/system/results/result';
import { cartView, deliveryFeeOf } from './cart-view';
import { SAMPLE_FEE, sampleCart } from './sample-cart.testing';

describe('the cart view', () => {
    it('shows each line with its options joined, its price and quantity', () => {
        const cart = sampleCart();

        const view = cartView(cart, SAMPLE_FEE);

        expect(view.lines).toMatchObject([
            {
                name: 'pepperoni-pizza',
                options: 'size-medium, extra-mozzarella',
                price: '2,600 ALL',
                quantity: 2,
            },
            { name: 'caesar-salad', options: '', price: '650 ALL', quantity: 1 },
        ]);
    });

    it('shows the subtotal, the fee and the total (FND-39)', () => {
        const cart = sampleCart();

        const view = cartView(cart, SAMPLE_FEE);

        expect(view).toMatchObject({
            restaurantName: 'Pizzeria Vesa',
            restaurantLink: '/restaurants/pizzeria-vesa',
            itemsLabel: 'Items (3)',
            subtotal: '3,250 ALL',
            fee: '150 ALL',
            total: '3,400 ALL',
            checkoutPrice: '3,400 ALL',
        });
    });

    it('leaves the fee to checkout and shows no total while the fee is not known', () => {
        const cart = sampleCart();

        const view = cartView(cart, null);

        expect(view).toMatchObject({
            fee: 'Shown at checkout',
            total: null,
            checkoutPrice: '3,250 ALL',
        });
    });

    it('shows the note', () => {
        const cart = sampleCart('No onions');

        const view = cartView(cart, null);

        expect(view.note).toBe('No onions');
    });
});

describe('the delivery fee from a restaurant page', () => {
    it('is the page’s fee to the place', () => {
        const page = succeed({ delivery: { fee: SAMPLE_FEE } } as unknown as IRestaurantPage);

        const fee = deliveryFeeOf(page);

        expect(fee).toBe(SAMPLE_FEE);
    });

    it('is unknown when the restaurant does not deliver there', () => {
        const page = succeed({ delivery: null } as unknown as IRestaurantPage);

        const fee = deliveryFeeOf(page);

        expect(fee).toBeNull();
    });

    it('is unknown when the page could not be read', () => {
        const page = fail(RestaurantFailure.NotFound);

        const fee = deliveryFeeOf(page);

        expect(fee).toBeNull();
    });
});
