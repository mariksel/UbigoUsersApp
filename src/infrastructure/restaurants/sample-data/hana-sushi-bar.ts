import { DietaryTag } from '../../../domain/restaurants/dietary-tag';
import { Cuisine } from '../../../domain/restaurants/cuisine';
import { Illustration } from '../../../domain/restaurants/illustration';
import { itemWithOptions, plainItem } from './sample-items';
import type { ISampleOptionGroupData, ISampleRestaurantData } from './sample-restaurant-data';

/** The soy sauce a roll comes with, one required. */
const SOY_SAUCE: ISampleOptionGroupData = {
    id: 'soy-sauce',
    name: 'Soy sauce',
    minChoices: 1,
    maxChoices: 1,
    options: [
        { id: 'soy-regular', name: 'Regular', extraLek: 0 },
        { id: 'soy-low-salt', name: 'Low salt', extraLek: 0 },
    ],
};

/** A roll's extras, up to two. */
const ROLL_EXTRAS: ISampleOptionGroupData = {
    id: 'extras',
    name: 'Extras',
    minChoices: 0,
    maxChoices: 2,
    options: [
        { id: 'extra-wasabi', name: 'Extra wasabi', extraLek: 50 },
        { id: 'extra-ginger', name: 'Extra ginger', extraLek: 50 },
        { id: 'extra-spicy-mayo', name: 'Spicy mayonnaise', extraLek: 80 },
    ],
};

const ROLL_OPTIONS: readonly ISampleOptionGroupData[] = [SOY_SAUCE, ROLL_EXTRAS];

/** Hana Sushi Bar: closed in the morning, and the highest fee. */
export const HANA_SUSHI_BAR: ISampleRestaurantData = {
    id: 'hana-sushi-bar',
    name: 'Hana Sushi Bar',
    cuisines: [Cuisine.Sushi, Cuisine.Asian],
    illustration: Illustration.Sushi,
    neighbourhood: 'Near the Grand Park lake',
    latitude: 41.318,
    longitude: 19.8095,
    opensAt: '12:00',
    closesAt: '23:30',
    preparationMinutes: 30,
    baseDeliveryFeeLek: 250,
    priceLevel: 3,
    seededAverage: 4.4,
    seededRatingCount: 140,
    isAlwaysDeclining: false,
    menu: [
        {
            id: 'rolls',
            name: 'Rolls',
            items: [
                itemWithOptions(
                    {
                        id: 'hana-salmon-avocado-roll',
                        name: 'Salmon avocado roll',
                        description: 'Eight pieces of salmon, avocado and sesame.',
                        priceLek: 950,
                        illustration: Illustration.Sushi,
                    },
                    ROLL_OPTIONS,
                ),
                itemWithOptions(
                    {
                        id: 'hana-california-roll',
                        name: 'California roll',
                        description: 'Eight pieces of crab stick, cucumber, avocado and roe.',
                        priceLek: 900,
                        illustration: Illustration.Sushi,
                    },
                    ROLL_OPTIONS,
                ),
                itemWithOptions(
                    {
                        id: 'hana-spicy-tuna-roll',
                        name: 'Spicy tuna roll',
                        description: 'Eight pieces of tuna, chilli, spring onion and cucumber.',
                        priceLek: 1050,
                        dietaryTags: [DietaryTag.Spicy],
                        illustration: Illustration.Sushi,
                    },
                    ROLL_OPTIONS,
                ),
                itemWithOptions(
                    {
                        id: 'hana-cucumber-maki',
                        name: 'Cucumber maki',
                        description: 'Six small rolls of cucumber and sesame.',
                        priceLek: 550,
                        dietaryTags: [DietaryTag.Vegetarian, DietaryTag.Vegan],
                        illustration: Illustration.Sushi,
                    },
                    ROLL_OPTIONS,
                ),
            ],
        },
        {
            id: 'nigiri',
            name: 'Nigiri',
            items: [
                plainItem({
                    id: 'hana-salmon-nigiri',
                    name: 'Salmon nigiri',
                    description: 'Two pieces of salmon on pressed rice.',
                    priceLek: 500,
                    illustration: Illustration.Sushi,
                }),
                plainItem({
                    id: 'hana-tuna-nigiri',
                    name: 'Tuna nigiri',
                    description: 'Two pieces of tuna on pressed rice.',
                    priceLek: 600,
                    illustration: Illustration.Sushi,
                }),
            ],
        },
        {
            id: 'hot-dishes',
            name: 'Hot dishes',
            items: [
                plainItem({
                    id: 'hana-chicken-teriyaki',
                    name: 'Chicken teriyaki',
                    description: 'Glazed chicken thigh with steamed rice and greens.',
                    priceLek: 1100,
                    illustration: Illustration.Bowl,
                }),
                plainItem({
                    id: 'hana-miso-soup',
                    name: 'Miso soup',
                    description: 'Tofu, wakame and spring onion.',
                    priceLek: 350,
                    illustration: Illustration.Soup,
                }),
            ],
        },
        {
            id: 'drinks',
            name: 'Drinks',
            items: [
                plainItem({
                    id: 'hana-green-tea',
                    name: 'Green tea',
                    description: 'A pot of hot sencha.',
                    priceLek: 200,
                    dietaryTags: [DietaryTag.Vegetarian, DietaryTag.Vegan, DietaryTag.GlutenFree],
                    illustration: Illustration.Drink,
                }),
            ],
        },
    ],
};
