import { describe, expect, it } from 'vitest';

import { testItem } from '../../domain/restaurants/menu.testing';
import { dishRow, menuAnchor, restaurantView } from './restaurant-view';
import { CLOSED, NO_RATING, NOW, PAGE } from './restaurants.testing';

describe("the restaurant page's view", () => {
    it('shows the name, cuisines, neighbourhood and when it closes', () => {
        const view = restaurantView(PAGE, NOW);

        expect(view.name).toBe('Pizzeria Vesa');
        expect(view.subtitle).toBe('Pizza · Italian · Rruga e Kavajës');
        expect(view.isOpen).toBe(true);
        expect(view.opening).toBe('Open until 23:00');
    });

    it('shows the rating, delivery time and fee', () => {
        const view = restaurantView(PAGE, NOW);

        expect(view.rating).toEqual({ value: '4.7', caption: '320 ratings' });
        expect(view.time).toEqual({ value: '25–35', caption: 'minutes' });
        expect(view.fee).toEqual({ value: '150 ALL', caption: 'delivery' });
    });

    it('shows no time or fee when the restaurant does not deliver to the address', () => {
        const page = { ...PAGE, delivery: null };

        const view = restaurantView(page, NOW);

        expect(view.time).toBeNull();
        expect(view.fee).toBeNull();
    });

    it('shows a restaurant with no ratings as new', () => {
        const page = { ...PAGE, rating: NO_RATING };

        const view = restaurantView(page, NOW);

        expect(view.rating).toEqual({ value: 'New', caption: 'No ratings yet' });
    });

    it('says when a closed restaurant opens', () => {
        const page = { ...PAGE, openness: CLOSED };

        const view = restaurantView(page, NOW);

        expect(view.isOpen).toBe(false);
        expect(view.opening).toBe('Closed · Opens tomorrow at 11:00');
    });

    it('lists the menu by category, each with its anchor', () => {
        const view = restaurantView(PAGE, NOW);

        const section = view.sections[0]!;
        const names = section.dishes.map((dish) => dish.row.name);
        expect(section.anchor).toBe('menu-popular');
        expect(names).toEqual(['pepperoni-pizza', 'caesar-salad']);
    });

    it('names a section anchor for its category', () => {
        const anchor = menuAnchor('drinks');

        expect(anchor).toBe('menu-drinks');
    });

    it('shows a dish with its price and nothing in the cart', () => {
        const item = testItem('lemonade', 250, [], false);

        const row = dishRow(item, 'drink');

        expect(row).toEqual({
            id: 'lemonade',
            art: 'pizza',
            row: {
                name: 'lemonade',
                description: 'lemonade, for tests.',
                priceLek: 250,
                countInCart: 0,
            },
            isAvailable: false,
        });
    });
});
