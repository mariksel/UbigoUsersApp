import { Cuisine } from '../../../domain/restaurants/cuisine';
import { DietaryTag } from '../../../domain/restaurants/dietary-tag';
import { Illustration } from '../../../domain/restaurants/illustration';
import { itemWithOptions, plainItem } from './sample-items';
import type { ISampleOptionGroupData, ISampleRestaurantData } from './sample-restaurant-data';

/** A bowl's base, one required. */
const BASE: ISampleOptionGroupData = {
    id: 'base',
    name: 'Base',
    minChoices: 1,
    maxChoices: 1,
    options: [
        { id: 'base-quinoa', name: 'Quinoa', extraLek: 0 },
        { id: 'base-brown-rice', name: 'Brown rice', extraLek: 0 },
        { id: 'base-mixed-greens', name: 'Mixed greens', extraLek: 0 },
    ],
};

/** A bowl's toppings, up to two. */
const TOPPINGS: ISampleOptionGroupData = {
    id: 'toppings',
    name: 'Toppings',
    minChoices: 0,
    maxChoices: 2,
    options: [
        { id: 'topping-avocado', name: 'Avocado', extraLek: 150 },
        { id: 'topping-feta', name: 'Feta', extraLek: 100 },
        { id: 'topping-boiled-egg', name: 'Boiled egg', extraLek: 80 },
    ],
};

const BOWL_OPTIONS: readonly ISampleOptionGroupData[] = [BASE, TOPPINGS];

/** Bowl & Leaf: a short menu, and closed late in the evening. */
export const BOWL_AND_LEAF: ISampleRestaurantData = {
    id: 'bowl-and-leaf',
    name: 'Bowl & Leaf',
    cuisines: [Cuisine.Healthy, Cuisine.Salads],
    illustration: Illustration.Bowl,
    neighbourhood: 'Selvia',
    latitude: 41.3235,
    longitude: 19.82,
    opensAt: '09:00',
    closesAt: '21:00',
    preparationMinutes: 15,
    baseDeliveryFeeLek: 150,
    priceLevel: 2,
    seededAverage: 4.6,
    seededRatingCount: 90,
    isAlwaysDeclining: false,
    menu: [
        {
            id: 'bowls',
            name: 'Bowls',
            items: [
                itemWithOptions(
                    {
                        id: 'leaf-chicken-bowl',
                        name: 'Chicken bowl',
                        description: 'Grilled chicken, roasted vegetables, hummus and tahini.',
                        priceLek: 850,
                        dietaryTags: [DietaryTag.GlutenFree, DietaryTag.Halal],
                        illustration: Illustration.Bowl,
                    },
                    BOWL_OPTIONS,
                ),
                itemWithOptions(
                    {
                        id: 'leaf-falafel-bowl',
                        name: 'Falafel bowl',
                        description: 'Falafel, pickled red cabbage, cucumber and yogurt sauce.',
                        priceLek: 750,
                        illustration: Illustration.Bowl,
                        dietaryTags: [DietaryTag.Vegetarian],
                    },
                    BOWL_OPTIONS,
                ),
                itemWithOptions(
                    {
                        id: 'leaf-salmon-poke-bowl',
                        name: 'Salmon poke bowl',
                        description: 'Raw salmon, edamame, mango, sesame and soy dressing.',
                        priceLek: 1100,
                        illustration: Illustration.Bowl,
                    },
                    BOWL_OPTIONS,
                ),
            ],
        },
        {
            id: 'salads',
            name: 'Salads',
            items: [
                plainItem({
                    id: 'leaf-garden-salad',
                    name: 'Garden salad',
                    description: 'Leaves, cherry tomatoes, cucumber, seeds and lemon dressing.',
                    priceLek: 550,
                    illustration: Illustration.Salad,
                    dietaryTags: [DietaryTag.Vegetarian, DietaryTag.Vegan, DietaryTag.GlutenFree],
                }),
            ],
        },
        {
            id: 'drinks',
            name: 'Drinks',
            items: [
                plainItem({
                    id: 'leaf-green-smoothie',
                    name: 'Green smoothie',
                    description: 'Spinach, apple, banana and ginger. 0.4 L.',
                    priceLek: 400,
                    dietaryTags: [DietaryTag.Vegetarian, DietaryTag.Vegan, DietaryTag.GlutenFree],
                    illustration: Illustration.Drink,
                }),
                plainItem({
                    id: 'leaf-orange-juice',
                    name: 'Fresh orange juice',
                    description: 'Squeezed to order. 0.3 L.',
                    priceLek: 300,
                    dietaryTags: [DietaryTag.Vegetarian, DietaryTag.Vegan, DietaryTag.GlutenFree],
                    illustration: Illustration.Drink,
                }),
            ],
        },
    ],
};
