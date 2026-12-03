import { describe, expect, it } from 'vitest';

import { cartBarView } from './cart-bar-view';

describe('cartBarView', () => {
    it('shows the subtotal in lek', () => {
        const view = cartBarView({ restaurant: 'Pizzeria Vesa', itemCount: 3, subtotalLek: 3250 });

        expect(view.subtotal).toBe('3,250 ALL');
    });

    it('reads the bar out whole', () => {
        const view = cartBarView({ restaurant: 'Pizzeria Vesa', itemCount: 3, subtotalLek: 3250 });

        expect(view.label).toBe('View cart: 3 items from Pizzeria Vesa, 3,250 ALL');
    });

    it('reads one item in the singular', () => {
        const view = cartBarView({ restaurant: 'Kafe Drita', itemCount: 1, subtotalLek: 250 });

        expect(view.label).toBe('View cart: 1 item from Kafe Drita, 250 ALL');
    });
});
