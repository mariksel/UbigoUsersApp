import { DietaryTag } from '../../../domain/restaurants/dietary-tag';
import { Cuisine } from '../../../domain/restaurants/cuisine';
import { Illustration } from '../../../domain/restaurants/illustration';
import { itemWithOptions, plainItem } from './sample-items';
import type { ISampleOptionGroupData, ISampleRestaurantData } from './sample-restaurant-data';

/** How a beef burger is cooked, one required. */
const COOKING: ISampleOptionGroupData = {
    id: 'cooking',
    name: 'Cooking',
    minChoices: 1,
    maxChoices: 1,
    options: [
        { id: 'cooking-medium', name: 'Medium', extraLek: 0 },
        { id: 'cooking-well-done', name: 'Well done', extraLek: 0 },
    ],
};

/** The side every burger comes with, one required. */
const SIDE: ISampleOptionGroupData = {
    id: 'side',
    name: 'Side',
    minChoices: 1,
    maxChoices: 1,
    options: [
        { id: 'side-fries', name: 'Fries', extraLek: 0 },
        { id: 'side-salad', name: 'Salad', extraLek: 0 },
        { id: 'side-sweet-potato-fries', name: 'Sweet potato fries', extraLek: 120 },
    ],
};

/** A burger's add-ons, up to four. */
const ADD_ONS: ISampleOptionGroupData = {
    id: 'add-ons',
    name: 'Add-ons',
    minChoices: 0,
    maxChoices: 4,
    options: [
        { id: 'add-on-cheese', name: 'Cheese', extraLek: 100 },
        { id: 'add-on-bacon', name: 'Bacon', extraLek: 150 },
        { id: 'add-on-egg', name: 'Egg', extraLek: 80 },
        { id: 'add-on-caramelised-onion', name: 'Caramelised onion', extraLek: 70 },
    ],
};

const BEEF_BURGER_OPTIONS: readonly ISampleOptionGroupData[] = [COOKING, SIDE, ADD_ONS];
const OTHER_BURGER_OPTIONS: readonly ISampleOptionGroupData[] = [SIDE, ADD_ONS];

/**
 * Kodra Burger Co.: required choices and add-ons, open past midnight, and the demo customer's
 * past order (docs/design/integrations/fake-backend.md#sample-data).
 */
export const KODRA_BURGER_CO: ISampleRestaurantData = {
    id: 'kodra-burger-co',
    name: 'Kodra Burger Co.',
    cuisines: [Cuisine.Burgers],
    illustration: Illustration.Burger,
    neighbourhood: 'Myslym Shyri',
    latitude: 41.325,
    longitude: 19.8131,
    opensAt: '10:00',
    closesAt: '02:00',
    preparationMinutes: 15,
    baseDeliveryFeeLek: 150,
    priceLevel: 2,
    seededAverage: 4.5,
    seededRatingCount: 190,
    isAlwaysDeclining: false,
    menu: [
        {
            id: 'burgers',
            name: 'Burgers',
            items: [
                itemWithOptions(
                    {
                        id: 'kodra-classic-burger',
                        name: 'Classic burger',
                        description: 'Beef patty, lettuce, tomato, pickles and our house sauce.',
                        priceLek: 650,
                        illustration: Illustration.Burger,
                    },
                    BEEF_BURGER_OPTIONS,
                ),
                itemWithOptions(
                    {
                        id: 'kodra-double-cheeseburger',
                        name: 'Double cheeseburger',
                        description: 'Two beef patties, two slices of cheddar, onion and pickles.',
                        priceLek: 950,
                        illustration: Illustration.Burger,
                    },
                    BEEF_BURGER_OPTIONS,
                ),
                itemWithOptions(
                    {
                        id: 'kodra-crispy-chicken-burger',
                        name: 'Crispy chicken burger',
                        description: 'Fried chicken thigh, slaw and a spicy mayonnaise.',
                        priceLek: 750,
                        dietaryTags: [DietaryTag.Spicy],
                        illustration: Illustration.Burger,
                    },
                    OTHER_BURGER_OPTIONS,
                ),
                itemWithOptions(
                    {
                        id: 'kodra-veggie-burger',
                        name: 'Veggie burger',
                        description: 'Chickpea and herb patty, roasted pepper and yogurt sauce.',
                        priceLek: 700,
                        dietaryTags: [DietaryTag.Vegetarian],
                        illustration: Illustration.Burger,
                    },
                    OTHER_BURGER_OPTIONS,
                ),
            ],
        },
        {
            id: 'sides',
            name: 'Sides',
            items: [
                plainItem({
                    id: 'kodra-fries',
                    name: 'Fries',
                    description: 'Skin-on fries with sea salt.',
                    priceLek: 250,
                    illustration: Illustration.Fries,
                }),
                plainItem({
                    id: 'kodra-sweet-potato-fries',
                    name: 'Sweet potato fries',
                    description: 'With a smoked paprika dip.',
                    priceLek: 350,
                    illustration: Illustration.Fries,
                }),
                plainItem({
                    id: 'kodra-onion-rings',
                    name: 'Onion rings',
                    description: 'Eight beer-battered onion rings.',
                    priceLek: 300,
                    illustration: Illustration.Fries,
                }),
            ],
        },
        {
            id: 'drinks',
            name: 'Drinks',
            items: [
                plainItem({
                    id: 'kodra-chocolate-milkshake',
                    name: 'Chocolate milkshake',
                    description: 'Vanilla ice cream, milk and dark chocolate. 0.4 L.',
                    priceLek: 400,
                    illustration: Illustration.Drink,
                }),
                plainItem({
                    id: 'kodra-cola',
                    name: 'Cola',
                    description: '0.33 L can.',
                    priceLek: 150,
                    illustration: Illustration.Drink,
                }),
            ],
        },
    ],
};
