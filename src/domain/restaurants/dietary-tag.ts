/**
 * A dietary tag a dish can carry (FND-84). There are no allergen lists. A list can be filtered by
 * the first four, as dietary options (FND-83).
 */
export const DietaryTag = {
    Vegetarian: 'vegetarian',
    Vegan: 'vegan',
    GlutenFree: 'gluten-free',
    Halal: 'halal',
    Spicy: 'spicy',
} as const;

/** One of the values of {@link DietaryTag}. */
export type DietaryTag = (typeof DietaryTag)[keyof typeof DietaryTag];
