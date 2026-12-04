import { Cuisine } from '../../../domain/restaurants/cuisine';
import { Illustration } from '../../../domain/restaurants/illustration';
import { plainItem, unavailableItem } from './sample-items';
import type { ISampleRestaurantData } from './sample-restaurant-data';

/**
 * Byrektore Lulja: items with no options, and the lowest fee. Its leek byrek is sold out, to show
 * an item the restaurant marked unavailable (REQ-MENU-7).
 */
export const BYREKTORE_LULJA: ISampleRestaurantData = {
    id: 'byrektore-lulja',
    name: 'Byrektore Lulja',
    cuisines: [Cuisine.Byrek, Cuisine.Bakery],
    illustration: Illustration.Byrek,
    neighbourhood: 'Pazari i Ri',
    latitude: 41.329,
    longitude: 19.8215,
    opensAt: '06:00',
    closesAt: '22:00',
    preparationMinutes: 10,
    baseDeliveryFeeLek: 100,
    priceLevel: 1,
    seededAverage: 4.8,
    seededRatingCount: 510,
    isAlwaysDeclining: false,
    menu: [
        {
            id: 'byrek',
            name: 'Byrek',
            items: [
                plainItem({
                    id: 'lulja-byrek-spinach',
                    name: 'Byrek with spinach',
                    description: 'Thin layered pastry with spinach and fresh gjizë cheese.',
                    priceLek: 150,
                    illustration: Illustration.Byrek,
                }),
                plainItem({
                    id: 'lulja-byrek-cheese',
                    name: 'Byrek with cheese',
                    description: 'Thin layered pastry with white cheese and a little butter.',
                    priceLek: 150,
                    illustration: Illustration.Byrek,
                }),
                plainItem({
                    id: 'lulja-byrek-meat',
                    name: 'Byrek with minced meat',
                    description: 'Thin layered pastry with minced beef and onion.',
                    priceLek: 180,
                    illustration: Illustration.Byrek,
                }),
                plainItem({
                    id: 'lulja-byrek-tomato',
                    name: 'Byrek with tomato and onion',
                    description: 'Thin layered pastry with tomato, onion and a little mint.',
                    priceLek: 150,
                    illustration: Illustration.Byrek,
                }),
                unavailableItem({
                    id: 'lulja-byrek-leek',
                    name: 'Byrek with leeks',
                    description: 'Thin layered pastry with leeks and gjizë. Sold out today.',
                    priceLek: 150,
                    illustration: Illustration.Byrek,
                }),
            ],
        },
        {
            id: 'bakery',
            name: 'Bakery',
            items: [
                plainItem({
                    id: 'lulja-petulla',
                    name: 'Petulla with honey',
                    description: 'Five fried dough puffs with honey and a sprinkle of sugar.',
                    priceLek: 200,
                    illustration: Illustration.Pastry,
                }),
                plainItem({
                    id: 'lulja-simit',
                    name: 'Simit',
                    description: 'A ring of bread crusted with sesame seeds.',
                    priceLek: 80,
                    illustration: Illustration.Pastry,
                }),
                plainItem({
                    id: 'lulja-kulac',
                    name: 'Kulaç',
                    description: 'A round loaf of soft white bread, baked this morning.',
                    priceLek: 100,
                    illustration: Illustration.Pastry,
                }),
            ],
        },
        {
            id: 'drinks',
            name: 'Drinks',
            items: [
                plainItem({
                    id: 'lulja-dhalle',
                    name: 'Dhallë',
                    description: 'A cold, lightly salted yogurt drink. 0.3 L.',
                    priceLek: 100,
                    illustration: Illustration.Drink,
                }),
                plainItem({
                    id: 'lulja-boza',
                    name: 'Boza',
                    description: 'A sweet, thick drink of fermented corn. 0.3 L.',
                    priceLek: 120,
                    illustration: Illustration.Drink,
                }),
            ],
        },
    ],
};
