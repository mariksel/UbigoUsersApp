import { describe, expect, it } from 'vitest';

import { Cuisine } from '../../domain/restaurants/cuisine';
import { addressHeader, categoryTiles, homeView } from './home-view';
import { CURRENT_PLACE, DISCOVERY, NOW } from './restaurants.testing';

describe("Home's view", () => {
    it('lists every restaurant as the backend orders them, with the count', () => {
        const view = homeView(DISCOVERY, null, NOW);

        const ids = view.all.map((listing) => listing.id);
        expect(ids).toEqual(['pizzeria-vesa', 'kodra-burger', 'kafe-drita']);
        expect(view.count).toBe('3 deliver to you');
        expect(view.isEmpty).toBe(false);
    });

    it('puts the open restaurants quickest first in the quick row', () => {
        const view = homeView(DISCOVERY, null, NOW);

        const ids = view.quick.map((listing) => listing.id);
        expect(ids).toEqual(['kodra-burger', 'pizzeria-vesa']);
    });

    it('says when no restaurant delivers', () => {
        const discovery = { restaurants: [], categories: [], shopKinds: [] };

        const view = homeView(discovery, null, NOW);

        expect(view.isEmpty).toBe(true);
    });

    it('counts one restaurant in the singular', () => {
        const discovery = {
            restaurants: [DISCOVERY.restaurants[0]!],
            categories: [],
            shopKinds: [],
        };

        const view = homeView(discovery, null, NOW);

        expect(view.count).toBe('1 delivers to you');
    });

    it('offers "All" and each category, marking the one chosen', () => {
        const tiles = categoryTiles([Cuisine.Pizza, Cuisine.Desserts], Cuisine.Desserts);

        expect(tiles).toEqual([
            { category: null, label: 'All', art: 'all', isSelected: false },
            { category: Cuisine.Pizza, label: 'Pizza', art: 'pizza-category', isSelected: false },
            { category: Cuisine.Desserts, label: 'Desserts', art: 'cake', isSelected: true },
        ]);
    });

    it('shows the current address in the header', () => {
        const header = addressHeader(CURRENT_PLACE);

        expect(header).toEqual({
            line: 'Rruga Myslym Shyri 24, Tirana',
            label: 'Deliver to Rruga Myslym Shyri 24, Tirana. Change the address',
        });
    });

    it('asks for an address before one is set', () => {
        const header = addressHeader(null);

        expect(header.line).toBe('Set your delivery address');
    });
});
