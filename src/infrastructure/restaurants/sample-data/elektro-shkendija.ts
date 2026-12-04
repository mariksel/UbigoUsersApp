import { Illustration } from '../../../domain/restaurants/illustration';
import { RestaurantKind } from '../../../domain/restaurants/restaurant-kind';
import { plainItem } from './sample-items';
import type { ISampleRestaurantData } from './sample-restaurant-data';

/**
 * Elektro Shkëndija, a sample electronics shop (FND-86): chargers, cables and audio. It lies on
 * Rruga e Dibrës to the north, more than 2 km from Pizzeria Vesa, Hana Sushi Bar and the demo
 * Home address, so the 2 km limit of a combined delivery can be shown (FND-57), and its delivery
 * fee to Home adds a started kilometre past 2 km.
 */
export const ELEKTRO_SHKENDIJA: ISampleRestaurantData = {
    id: 'elektro-shkendija',
    name: 'Elektro Shkëndija',
    kind: RestaurantKind.Electronics,
    cuisines: [],
    illustration: Illustration.Drink,
    neighbourhood: 'Rruga e Dibrës',
    latitude: 41.3425,
    longitude: 19.821,
    opensAt: '09:00',
    closesAt: '21:00',
    preparationMinutes: 10,
    baseDeliveryFeeLek: 200,
    priceLevel: null,
    seededAverage: 4.3,
    seededRatingCount: 50,
    isAlwaysDeclining: false,
    menu: [
        {
            id: 'chargers-and-cables',
            name: 'Chargers and cables',
            items: [
                plainItem({
                    id: 'shkendija-usb-c-charger',
                    name: 'USB-C charger, 20 W',
                    description: 'A wall charger with one USB-C port, for phones and tablets.',
                    priceLek: 1600,
                    illustration: null,
                }),
                plainItem({
                    id: 'shkendija-usb-c-cable',
                    name: 'USB-C cable, 1 m',
                    description: 'A braided USB-C to USB-C cable, 1 metre long.',
                    priceLek: 700,
                    illustration: null,
                }),
                plainItem({
                    id: 'shkendija-power-bank',
                    name: 'Power bank, 10,000 mAh',
                    description: 'A slim power bank with one USB-C and one USB-A port.',
                    priceLek: 2900,
                    illustration: null,
                }),
            ],
        },
        {
            id: 'audio',
            name: 'Audio',
            items: [
                plainItem({
                    id: 'shkendija-earphones',
                    name: 'Wired earphones',
                    description: 'In-ear earphones with a microphone and a 3.5 mm plug.',
                    priceLek: 900,
                    illustration: null,
                }),
                plainItem({
                    id: 'shkendija-batteries-aa',
                    name: 'AA batteries, pack of 4',
                    description: 'Four alkaline AA batteries.',
                    priceLek: 400,
                    illustration: null,
                }),
            ],
        },
    ],
};
