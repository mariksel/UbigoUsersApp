import { describe, expect, it } from 'vitest';

import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import { sampleCart } from './sample-cart';

/** The mockups' cart: 2 pizzas at 1,300 ALL and a 650 ALL salad. */
const SAMPLE_SUBTOTAL = 3250;
const SAMPLE_ITEMS = 3;

describe('the sample cart', () => {
    it('is the mockups’ cart from Pizzeria Vesa', () => {
        const cart = sampleCart();

        const names = cart.lines.map((line) => `${line.quantity}× ${line.name}`).toArray();
        const itemCount = cart.itemCount();
        const subtotal = cart.subtotal();
        expect(cart.restaurantId).toBe(SampleRestaurantId.PizzeriaVesa);
        expect(names).toEqual(['2× Pepperoni pizza', '1× Caesar salad']);
        expect(itemCount).toBe(SAMPLE_ITEMS);
        expect(subtotal).toBe(SAMPLE_SUBTOTAL);
        expect(cart.note).toBe('');
    });
});
