/**
 * What a restaurant cooks, as its cards show it: "Pizza · Italian". The first of a restaurant's
 * cuisines is its food category, which the home screen filters by (REQ-DISC-4).
 */
export const Cuisine = {
    Pizza: 'Pizza',
    Italian: 'Italian',
    Byrek: 'Byrek',
    Bakery: 'Bakery',
    Grill: 'Grill',
    Albanian: 'Albanian',
    Burgers: 'Burgers',
    Sushi: 'Sushi',
    Asian: 'Asian',
    Healthy: 'Healthy',
    Salads: 'Salads',
    Coffee: 'Coffee',
    Breakfast: 'Breakfast',
    Desserts: 'Desserts',
} as const;

/** One of the values of {@link Cuisine}. */
export type Cuisine = (typeof Cuisine)[keyof typeof Cuisine];

const FOOD_CATEGORY_LIST: readonly Cuisine[] = [
    Cuisine.Pizza,
    Cuisine.Byrek,
    Cuisine.Grill,
    Cuisine.Burgers,
    Cuisine.Sushi,
    Cuisine.Healthy,
    Cuisine.Coffee,
    Cuisine.Desserts,
];

/** The food categories the home screen offers as tiles, in the mockups' order (REQ-DISC-4). */
export const FOOD_CATEGORIES: readonly Cuisine[] = Object.freeze(FOOD_CATEGORY_LIST);
