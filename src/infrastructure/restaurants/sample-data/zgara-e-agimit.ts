import { Cuisine } from '../../../domain/restaurants/cuisine';
import { Illustration } from '../../../domain/restaurants/illustration';
import { itemWithOptions, plainItem } from './sample-items';
import type { ISampleOptionGroupData, ISampleRestaurantData } from './sample-restaurant-data';

/** The side every grilled dish comes with, one required. */
const GRILL_SIDE: ISampleOptionGroupData = {
    id: 'side',
    name: 'Side',
    minChoices: 1,
    maxChoices: 1,
    options: [
        { id: 'side-fries', name: 'Fries', extraLek: 0 },
        { id: 'side-rice', name: 'Rice', extraLek: 0 },
        { id: 'side-grilled-vegetables', name: 'Grilled vegetables', extraLek: 100 },
    ],
};

/** Sauces for grilled dishes, up to two. */
const GRILL_SAUCES: ISampleOptionGroupData = {
    id: 'sauces',
    name: 'Sauces',
    minChoices: 0,
    maxChoices: 2,
    options: [
        { id: 'sauce-yogurt', name: 'Yogurt and garlic', extraLek: 50 },
        { id: 'sauce-pepper', name: 'Roasted pepper', extraLek: 50 },
        { id: 'sauce-ajvar', name: 'Ajvar', extraLek: 60 },
    ],
};

const GRILL_OPTIONS: readonly ISampleOptionGroupData[] = [GRILL_SIDE, GRILL_SAUCES];

/**
 * Zgara e Agimit: an Albanian grill that declines every order, so the declined order can be shown
 * (docs/design/integrations/fake-backend.md#decline-and-cancel).
 */
export const ZGARA_E_AGIMIT: ISampleRestaurantData = {
    id: 'zgara-e-agimit',
    name: 'Zgara e Agimit',
    cuisines: [Cuisine.Grill, Cuisine.Albanian],
    illustration: Illustration.Grill,
    neighbourhood: 'Blloku',
    latitude: 41.3225,
    longitude: 19.816,
    opensAt: '11:00',
    closesAt: '23:00',
    preparationMinutes: 25,
    baseDeliveryFeeLek: 200,
    seededAverage: 4.6,
    seededRatingCount: 280,
    isAlwaysDeclining: true,
    menu: [
        {
            id: 'grill',
            name: 'Grill',
            items: [
                itemWithOptions(
                    {
                        id: 'agimi-qofte',
                        name: 'Qofte',
                        description: 'Eight grilled meatballs of beef and lamb, with onion.',
                        priceLek: 650,
                        illustration: Illustration.Grill,
                    },
                    GRILL_OPTIONS,
                ),
                itemWithOptions(
                    {
                        id: 'agimi-chicken-skewers',
                        name: 'Chicken skewers',
                        description: 'Two skewers of marinated chicken thigh, peppers and onion.',
                        priceLek: 700,
                        illustration: Illustration.Grill,
                    },
                    GRILL_OPTIONS,
                ),
                itemWithOptions(
                    {
                        id: 'agimi-lamb-chops',
                        name: 'Lamb chops',
                        description: 'Four lamb chops with rosemary and sea salt.',
                        priceLek: 1300,
                        illustration: Illustration.Grill,
                    },
                    GRILL_OPTIONS,
                ),
                plainItem({
                    id: 'agimi-mixed-grill',
                    name: 'Mixed grill for two',
                    description: 'Qofte, chicken, pork neck and sausage, with fries and salad.',
                    priceLek: 1800,
                    illustration: Illustration.Grill,
                }),
            ],
        },
        {
            id: 'albanian-classics',
            name: 'Albanian classics',
            items: [
                plainItem({
                    id: 'agimi-tave-kosi',
                    name: 'Tavë kosi',
                    description: 'Baked lamb and rice under a set yogurt and egg crust.',
                    priceLek: 750,
                    illustration: Illustration.Stew,
                }),
                plainItem({
                    id: 'agimi-fergese',
                    name: 'Fërgesë',
                    description: 'Peppers, tomato and gjizë cheese, baked in a clay dish.',
                    priceLek: 550,
                    illustration: Illustration.Stew,
                }),
                plainItem({
                    id: 'agimi-stuffed-peppers',
                    name: 'Stuffed peppers',
                    description: 'Peppers filled with rice, minced meat and herbs.',
                    priceLek: 600,
                    illustration: Illustration.Stew,
                }),
            ],
        },
        {
            id: 'salads-and-drinks',
            name: 'Salads and drinks',
            items: [
                plainItem({
                    id: 'agimi-shepherd-salad',
                    name: "Shepherd's salad",
                    description: 'Tomato, cucumber, onion, peppers and white cheese.',
                    priceLek: 350,
                    illustration: Illustration.Salad,
                }),
                plainItem({
                    id: 'agimi-mineral-water',
                    name: 'Mineral water',
                    description: '0.5 L bottle.',
                    priceLek: 100,
                    illustration: Illustration.Drink,
                }),
            ],
        },
    ],
};
