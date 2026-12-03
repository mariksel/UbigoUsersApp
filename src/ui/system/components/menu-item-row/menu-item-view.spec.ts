import { describe, expect, it } from 'vitest';

import { menuItemView } from './menu-item-view';

const PEPPERONI = Object.freeze({
    name: 'Pepperoni pizza',
    description: 'Tomato sauce, mozzarella, spicy pepperoni and oregano.',
    priceLek: 950,
    countInCart: 2,
});

describe('menuItemView', () => {
    it('words the price in lek', () => {
        const view = menuItemView(PEPPERONI);

        expect(view.price).toBe('950 ALL');
    });

    it('names the add button after the item', () => {
        const view = menuItemView(PEPPERONI);

        expect(view.addLabel).toBe('Add Pepperoni pizza');
    });

    it('reads out how many are in the cart', () => {
        const view = menuItemView(PEPPERONI);

        expect(view.hasCount).toBe(true);
        expect(view.countLabel).toBe('2 in cart');
    });

    it('shows no count when none is in the cart', () => {
        const view = menuItemView({ ...PEPPERONI, countInCart: 0 });

        expect(view.hasCount).toBe(false);
    });
});
