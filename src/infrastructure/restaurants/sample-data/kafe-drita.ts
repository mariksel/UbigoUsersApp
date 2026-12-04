import { Cuisine } from '../../../domain/restaurants/cuisine';
import { Illustration } from '../../../domain/restaurants/illustration';
import { itemWithOptions, plainItem } from './sample-items';
import type { ISampleOptionGroupData, ISampleRestaurantData } from './sample-restaurant-data';

/** The milk in a milk coffee, one required. */
const MILK: ISampleOptionGroupData = {
    id: 'milk',
    name: 'Milk',
    minChoices: 1,
    maxChoices: 1,
    options: [
        { id: 'milk-whole', name: 'Whole milk', extraLek: 0 },
        { id: 'milk-oat', name: 'Oat milk', extraLek: 50 },
        { id: 'milk-lactose-free', name: 'Lactose-free milk', extraLek: 30 },
    ],
};

/** An omelette's fillings, up to three. */
const FILLINGS: ISampleOptionGroupData = {
    id: 'fillings',
    name: 'Fillings',
    minChoices: 0,
    maxChoices: 3,
    options: [
        { id: 'filling-cheese', name: 'Cheese', extraLek: 50 },
        { id: 'filling-ham', name: 'Ham', extraLek: 80 },
        { id: 'filling-mushrooms', name: 'Mushrooms', extraLek: 60 },
        { id: 'filling-peppers', name: 'Peppers', extraLek: 50 },
    ],
};

/** Kafe Drita: coffee and breakfast, open from early morning. */
export const KAFE_DRITA: ISampleRestaurantData = {
    id: 'kafe-drita',
    name: 'Kafe Drita',
    cuisines: [Cuisine.Coffee, Cuisine.Breakfast],
    illustration: Illustration.Coffee,
    neighbourhood: 'Komuna e Parisit',
    latitude: 41.32,
    longitude: 19.803,
    opensAt: '07:00',
    closesAt: '22:00',
    preparationMinutes: 10,
    baseDeliveryFeeLek: 100,
    priceLevel: 1,
    seededAverage: 4.7,
    seededRatingCount: 230,
    isAlwaysDeclining: false,
    menu: [
        {
            id: 'coffee',
            name: 'Coffee',
            items: [
                plainItem({
                    id: 'drita-espresso',
                    name: 'Espresso',
                    description: 'A double shot of our house blend.',
                    priceLek: 100,
                    illustration: Illustration.Coffee,
                }),
                plainItem({
                    id: 'drita-macchiato',
                    name: 'Macchiato',
                    description: 'Espresso with a spoon of foamed milk.',
                    priceLek: 120,
                    illustration: Illustration.Coffee,
                }),
                itemWithOptions(
                    {
                        id: 'drita-cappuccino',
                        name: 'Cappuccino',
                        description: 'Espresso with steamed milk and foam.',
                        priceLek: 180,
                        illustration: Illustration.Coffee,
                    },
                    [MILK],
                ),
                itemWithOptions(
                    {
                        id: 'drita-freddo-cappuccino',
                        name: 'Freddo cappuccino',
                        description: 'Iced espresso under cold milk foam.',
                        priceLek: 220,
                        illustration: Illustration.Coffee,
                    },
                    [MILK],
                ),
            ],
        },
        {
            id: 'breakfast',
            name: 'Breakfast',
            items: [
                itemWithOptions(
                    {
                        id: 'drita-omelette',
                        name: 'Omelette',
                        description: 'Three eggs, with toast and a small salad.',
                        priceLek: 450,
                        illustration: Illustration.Breakfast,
                    },
                    [FILLINGS],
                ),
                plainItem({
                    id: 'drita-pancakes',
                    name: 'Pancakes with honey',
                    description: 'Three fluffy pancakes with honey and walnuts.',
                    priceLek: 400,
                    illustration: Illustration.Breakfast,
                }),
                plainItem({
                    id: 'drita-croissant',
                    name: 'Butter croissant',
                    description: 'Baked this morning.',
                    priceLek: 150,
                    illustration: Illustration.Pastry,
                }),
                plainItem({
                    id: 'drita-yogurt',
                    name: 'Yogurt with honey',
                    description: 'Thick sheep yogurt with honey and walnuts.',
                    priceLek: 350,
                    illustration: Illustration.Breakfast,
                }),
            ],
        },
    ],
};
