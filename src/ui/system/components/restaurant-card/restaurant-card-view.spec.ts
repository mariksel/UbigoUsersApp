import { describe, expect, it } from 'vitest';

import { restaurantCardView } from './restaurant-card-view';
import type { IRestaurantCard } from './restaurant-card-view';

const PIZZERIA: IRestaurantCard = Object.freeze({
    name: 'Pizzeria Vesa',
    cuisine: 'Pizza · Italian',
    rating: 4.7,
    deliveryFeeLek: 150,
    deliveryMinutesFrom: 25,
    deliveryMinutesTo: 35,
    isClosed: false,
    nextOpening: '',
    link: '/restaurants/vesa',
});

describe('restaurantCardView', () => {
    it('words the delivery time as a range of minutes', () => {
        const view = restaurantCardView(PIZZERIA);

        expect(view.deliveryTime).toBe('25–35 min');
        expect(view.deliveryTimeLabel).toBe('Delivery time 25–35 min');
    });

    it('words the delivery fee in lek', () => {
        const view = restaurantCardView({ ...PIZZERIA, deliveryFeeLek: 1200 });

        expect(view.deliveryFee).toBe('Delivery 1,200 ALL');
    });

    it('says closed in words, not only in grey', () => {
        const view = restaurantCardView(PIZZERIA);

        expect(view.closed).toBe('Closed');
    });
});
