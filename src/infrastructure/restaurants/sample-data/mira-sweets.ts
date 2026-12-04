import { Cuisine } from '../../../domain/restaurants/cuisine';
import { Illustration } from '../../../domain/restaurants/illustration';
import { itemWithOptions, plainItem } from './sample-items';
import type { ISampleOptionGroupData, ISampleRestaurantData } from './sample-restaurant-data';

/** An ice cream cup's two flavours, exactly two. */
const FLAVOURS: ISampleOptionGroupData = {
    id: 'flavours',
    name: 'Flavours',
    minChoices: 2,
    maxChoices: 2,
    options: [
        { id: 'flavour-vanilla', name: 'Vanilla', extraLek: 0 },
        { id: 'flavour-chocolate', name: 'Chocolate', extraLek: 0 },
        { id: 'flavour-pistachio', name: 'Pistachio', extraLek: 50 },
        { id: 'flavour-strawberry', name: 'Strawberry', extraLek: 0 },
    ],
};

/** Mira Sweets: closed in the evening, opening the next morning, as in the mockups. */
export const MIRA_SWEETS: ISampleRestaurantData = {
    id: 'mira-sweets',
    name: 'Mira Sweets',
    cuisines: [Cuisine.Desserts],
    illustration: Illustration.Cake,
    neighbourhood: 'Rruga e Durrësit',
    latitude: 41.3308,
    longitude: 19.8029,
    opensAt: '08:00',
    closesAt: '18:00',
    preparationMinutes: 15,
    baseDeliveryFeeLek: 150,
    priceLevel: 2,
    seededAverage: 4.9,
    seededRatingCount: 410,
    isAlwaysDeclining: false,
    menu: [
        {
            id: 'cakes',
            name: 'Cakes',
            items: [
                plainItem({
                    id: 'mira-trilece',
                    name: 'Trileçe',
                    description: 'Sponge soaked in three milks, under a caramel top.',
                    priceLek: 350,
                    illustration: Illustration.Cake,
                }),
                plainItem({
                    id: 'mira-chocolate-cake',
                    name: 'Chocolate cake',
                    description: 'Dark chocolate sponge and ganache.',
                    priceLek: 400,
                    illustration: Illustration.Cake,
                }),
                plainItem({
                    id: 'mira-cheesecake',
                    name: 'Cheesecake',
                    description: 'Baked cheesecake with a forest fruit sauce.',
                    priceLek: 400,
                    illustration: Illustration.Cake,
                }),
            ],
        },
        {
            id: 'traditional',
            name: 'Traditional',
            items: [
                plainItem({
                    id: 'mira-baklava',
                    name: 'Baklava',
                    description: 'Three pieces of walnut baklava in syrup.',
                    priceLek: 300,
                    illustration: Illustration.Dessert,
                }),
                plainItem({
                    id: 'mira-kadaif',
                    name: 'Kadaif',
                    description: 'Shredded pastry with walnuts and syrup.',
                    priceLek: 300,
                    illustration: Illustration.Dessert,
                }),
                plainItem({
                    id: 'mira-revani',
                    name: 'Revani',
                    description: 'Semolina sponge in a light lemon syrup.',
                    priceLek: 250,
                    illustration: Illustration.Dessert,
                }),
            ],
        },
        {
            id: 'ice-cream',
            name: 'Ice cream',
            items: [
                itemWithOptions(
                    {
                        id: 'mira-ice-cream-cup',
                        name: 'Ice cream cup',
                        description: 'Two scoops of ice cream, made here.',
                        priceLek: 300,
                        illustration: Illustration.IceCream,
                    },
                    [FLAVOURS],
                ),
            ],
        },
        {
            id: 'drinks',
            name: 'Drinks',
            items: [
                plainItem({
                    id: 'mira-turkish-coffee',
                    name: 'Turkish coffee',
                    description: 'Boiled in a copper pot, with a lokum.',
                    priceLek: 120,
                    illustration: Illustration.Coffee,
                }),
            ],
        },
    ],
};
