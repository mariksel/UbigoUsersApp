import { describe, expect, it } from 'vitest';

import { NOW, testResults } from './restaurants.testing';
import { searchView } from './search-view';

describe("the search screen's view", () => {
    it('lists the restaurants and the dishes found, each leading to its restaurant', () => {
        const results = testResults();

        const view = searchView(results, ' pizza ', NOW);

        const ids = view.restaurants.map((listing) => listing.id);
        expect(ids).toEqual(['pizzeria-vesa']);
        expect(view.dishes).toEqual([
            {
                id: 'pizzeria-vesa/pepperoni-pizza',
                art: 'pizza',
                name: 'pepperoni-pizza',
                restaurant: 'At pizzeria-vesa',
                price: '950 ALL',
                link: '/restaurants/pizzeria-vesa',
            },
        ]);
        expect(view.isEmpty).toBe(false);
    });

    it('says when nothing matches', () => {
        const results = { restaurants: [], dishes: [] };

        const view = searchView(results, ' sushi ', NOW);

        expect(view.isEmpty).toBe(true);
        expect(view.emptyMessage).toBe('Nothing that delivers to you matches “sushi”.');
    });
});
