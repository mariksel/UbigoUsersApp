/**
 * A placeholder picture for a restaurant or a dish: a flat illustration bundled with the app,
 * named by its key, since no food photos exist (docs/design/ui/design-system.md). The UI draws
 * the illustration a key names, so pictures load offline.
 */
export const Illustration = {
    Pizza: 'pizza',
    Salad: 'salad',
    Dessert: 'dessert',
    Drink: 'drink',
    Byrek: 'byrek',
    Pastry: 'pastry',
    Grill: 'grill',
    Stew: 'stew',
    Burger: 'burger',
    Fries: 'fries',
    Sushi: 'sushi',
    Soup: 'soup',
    Bowl: 'bowl',
    Coffee: 'coffee',
    Breakfast: 'breakfast',
    Cake: 'cake',
    IceCream: 'ice-cream',
} as const;

/** One of the values of {@link Illustration}. */
export type Illustration = (typeof Illustration)[keyof typeof Illustration];
