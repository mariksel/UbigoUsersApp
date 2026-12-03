import { Cuisine } from '../../domain/restaurants/cuisine';
import type { Illustration } from '../../domain/restaurants/illustration';

/** The "All" tile's picture, which no restaurant or dish has. */
export const ALL_CATEGORIES_ART = 'all';

/** Each food category tile's picture, as the home mockup draws them. */
const CATEGORY_ART: Readonly<Record<Cuisine, string>> = {
    [Cuisine.Pizza]: 'pizza-category',
    [Cuisine.Italian]: 'pizza-category',
    [Cuisine.Byrek]: 'byrek',
    [Cuisine.Bakery]: 'pastry',
    [Cuisine.Grill]: 'grill',
    [Cuisine.Albanian]: 'stew',
    [Cuisine.Burgers]: 'burger',
    [Cuisine.Sushi]: 'sushi',
    [Cuisine.Asian]: 'sushi',
    [Cuisine.Healthy]: 'bowl',
    [Cuisine.Salads]: 'salad',
    [Cuisine.Coffee]: 'coffee',
    [Cuisine.Breakfast]: 'breakfast',
    [Cuisine.Desserts]: 'cake',
};

/** A food category tile's picture. */
export const categoryArt = (category: Cuisine): string => CATEGORY_ART[category];

/** The picture of a restaurant or dish: its illustration's file has the illustration's key. */
export const illustrationArt = (illustration: Illustration): string => illustration;
