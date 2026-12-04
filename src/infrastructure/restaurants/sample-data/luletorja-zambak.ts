import { Illustration } from '../../../domain/restaurants/illustration';
import { RestaurantKind } from '../../../domain/restaurants/restaurant-kind';
import { plainItem } from './sample-items';
import type { ISampleRestaurantData } from './sample-restaurant-data';

/**
 * Lulëtorja Zambak, a sample florist (FND-86): bouquets and plants at fixed prices. It lies in
 * Blloku, within 2 km of every mockup restaurant, so it can join a combined delivery (FND-57).
 */
export const LULETORJA_ZAMBAK: ISampleRestaurantData = {
    id: 'luletorja-zambak',
    name: 'Lulëtorja Zambak',
    kind: RestaurantKind.Florist,
    cuisines: [],
    illustration: Illustration.Salad,
    neighbourhood: 'Rruga Ismail Qemali',
    latitude: 41.3195,
    longitude: 19.8145,
    opensAt: '08:00',
    closesAt: '20:00',
    preparationMinutes: 15,
    baseDeliveryFeeLek: 150,
    priceLevel: null,
    seededAverage: 4.8,
    seededRatingCount: 30,
    isAlwaysDeclining: false,
    menu: [
        {
            id: 'bouquets',
            name: 'Bouquets',
            items: [
                plainItem({
                    id: 'zambak-roses-12',
                    name: 'Red roses, 12 stems',
                    description: 'Twelve red roses, wrapped in paper with a ribbon.',
                    priceLek: 2400,
                    illustration: null,
                }),
                plainItem({
                    id: 'zambak-tulips-10',
                    name: 'Mixed tulips, 10 stems',
                    description: 'Ten tulips in mixed colours, wrapped in paper.',
                    priceLek: 1500,
                    illustration: null,
                }),
                plainItem({
                    id: 'zambak-seasonal-bouquet',
                    name: 'Seasonal bouquet',
                    description: 'The florist’s choice of the season’s flowers.',
                    priceLek: 1800,
                    illustration: null,
                }),
            ],
        },
        {
            id: 'plants',
            name: 'Plants',
            items: [
                plainItem({
                    id: 'zambak-orchid',
                    name: 'White orchid in a pot',
                    description: 'A white orchid with two stems, in a 12 cm ceramic pot.',
                    priceLek: 2200,
                    illustration: null,
                }),
                plainItem({
                    id: 'zambak-greeting-card',
                    name: 'Greeting card',
                    description: 'A blank card and envelope to go with the flowers.',
                    priceLek: 200,
                    illustration: null,
                }),
            ],
        },
    ],
};
