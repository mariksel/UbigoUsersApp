import { Illustration } from '../../../domain/restaurants/illustration';
import { RestaurantKind } from '../../../domain/restaurants/restaurant-kind';
import { plainItem } from './sample-items';
import type { ISampleRestaurantData } from './sample-restaurant-data';

/**
 * Farmacia Kamomil, a sample pharmacy (FND-86): it lists over-the-counter products only, and no
 * prescription medicine (FND-87).
 */
export const FARMACIA_KAMOMIL: ISampleRestaurantData = {
    id: 'farmacia-kamomil',
    name: 'Farmacia Kamomil',
    kind: RestaurantKind.Pharmacy,
    cuisines: [],
    illustration: Illustration.Drink,
    neighbourhood: 'Rruga Sami Frashëri',
    latitude: 41.32,
    longitude: 19.818,
    opensAt: '08:00',
    closesAt: '22:00',
    preparationMinutes: 5,
    baseDeliveryFeeLek: 150,
    priceLevel: null,
    seededAverage: 4.7,
    seededRatingCount: 40,
    isAlwaysDeclining: false,
    menu: [
        {
            id: 'over-the-counter',
            name: 'Over the counter',
            items: [
                plainItem({
                    id: 'kamomil-paracetamol',
                    name: 'Paracetamol 500 mg, 20 tablets',
                    description: 'For pain and fever. Read the leaflet before use.',
                    priceLek: 250,
                    illustration: null,
                }),
                plainItem({
                    id: 'kamomil-plasters',
                    name: 'Plasters, box of 20',
                    description: 'Fabric plasters in assorted sizes.',
                    priceLek: 300,
                    illustration: null,
                }),
                plainItem({
                    id: 'kamomil-vitamin-c',
                    name: 'Vitamin C, 20 effervescent tablets',
                    description: 'A food supplement of 1000 mg vitamin C a tablet.',
                    priceLek: 450,
                    illustration: null,
                }),
            ],
        },
    ],
};
