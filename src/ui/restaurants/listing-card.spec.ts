import { describe, expect, it } from 'vitest';

import { Duration } from '../../domain/system/time/duration';
import { cuisineLine, listingCard, restaurantLink, wholeMinutes } from './listing-card';
import { CLOSED, NOW, testListing } from './restaurants.testing';

describe('a restaurant card from a listing', () => {
    it('shows the name, cuisines, rating, fee and time of an open restaurant', () => {
        const listing = testListing('pizzeria-vesa');

        const card = listingCard(listing, NOW);

        expect(card).toEqual({
            id: 'pizzeria-vesa',
            art: 'pizza',
            card: {
                name: 'pizzeria-vesa',
                cuisine: 'Pizza · Italian',
                rating: 4.7,
                deliveryFeeLek: 150,
                deliveryMinutesFrom: 25,
                deliveryMinutesTo: 35,
                isClosed: false,
                nextOpening: '',
                link: '/restaurants/pizzeria-vesa',
            },
        });
    });

    it('marks a closed restaurant with when it opens', () => {
        const listing = testListing('kafe-drita', CLOSED);

        const { card } = listingCard(listing, NOW);

        expect(card.isClosed).toBe(true);
        expect(card.nextOpening).toBe('Opens tomorrow at 11:00');
    });

    it('rounds a duration to whole minutes', () => {
        const duration = Duration.ofSeconds(1530);

        const minutes = wholeMinutes(duration);

        expect(minutes).toBe(26);
    });

    it('escapes the restaurant ID in its link', () => {
        const link = restaurantLink('a b');

        expect(link).toBe('/restaurants/a%20b');
    });

    it('joins the cuisines with a dot', () => {
        const { restaurant } = testListing('pizzeria-vesa');

        const line = cuisineLine(restaurant);

        expect(line).toBe('Pizza · Italian');
    });
});
