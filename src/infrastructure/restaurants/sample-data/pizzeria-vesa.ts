import { Cuisine } from '../../../domain/restaurants/cuisine';
import { Illustration } from '../../../domain/restaurants/illustration';
import type {
    ISampleItemData,
    ISampleOptionGroupData,
    ISampleRestaurantData,
} from './sample-restaurant-data';
import type { SampleItemBasics } from './sample-items';
import { itemWithOptions, plainItem } from './sample-items';

/** Every Vesa pizza's three sizes (FND-44): Small, Medium and Large. */
const PIZZA_SIZE: ISampleOptionGroupData = {
    id: 'size',
    name: 'Size',
    minChoices: 1,
    maxChoices: 1,
    options: [
        { id: 'size-small', name: 'Small · 26 cm', extraLek: 0 },
        { id: 'size-medium', name: 'Medium · 30 cm', extraLek: 200 },
        { id: 'size-large', name: 'Large · 36 cm', extraLek: 400 },
    ],
};

/** Every Vesa pizza's extras, up to three. */
const PIZZA_EXTRAS: ISampleOptionGroupData = {
    id: 'extras',
    name: 'Extras',
    minChoices: 0,
    maxChoices: 3,
    options: [
        { id: 'extra-mozzarella', name: 'Extra mozzarella', extraLek: 150 },
        { id: 'extra-olives', name: 'Olives', extraLek: 100 },
        { id: 'extra-mushrooms', name: 'Mushrooms', extraLek: 120 },
        { id: 'extra-chilli-oil', name: 'Chilli oil', extraLek: 50 },
    ],
};

const PIZZA_OPTIONS: readonly ISampleOptionGroupData[] = [PIZZA_SIZE, PIZZA_EXTRAS];

/** A Vesa pizza: every one has the sizes and extras. */
const pizza = (item: Omit<SampleItemBasics, 'illustration'>): ISampleItemData =>
    itemWithOptions({ ...item, illustration: Illustration.Pizza }, PIZZA_OPTIONS);

/**
 * Pizzeria Vesa, the mockups' restaurant and the sample order's: its menu is the mockups' menu,
 * and every pizza has a required size and optional extras.
 */
export const PIZZERIA_VESA: ISampleRestaurantData = {
    id: 'pizzeria-vesa',
    name: 'Pizzeria Vesa',
    cuisines: [Cuisine.Pizza, Cuisine.Italian],
    illustration: Illustration.Pizza,
    neighbourhood: 'Rruga e Kavajës',
    latitude: 41.3265,
    longitude: 19.8065,
    opensAt: '11:00',
    closesAt: '23:00',
    preparationMinutes: 20,
    baseDeliveryFeeLek: 150,
    priceLevel: 2,
    seededAverage: 4.7,
    seededRatingCount: 320,
    isAlwaysDeclining: false,
    menu: [
        {
            id: 'popular',
            name: 'Popular',
            items: [
                pizza({
                    id: 'vesa-pepperoni-pizza',
                    name: 'Pepperoni pizza',
                    description:
                        'Tomato sauce, mozzarella, spicy pepperoni and oregano. Stone-baked.',
                    priceLek: 950,
                }),
                pizza({
                    id: 'vesa-margherita',
                    name: 'Margherita',
                    description:
                        'Tomato sauce, fior di latte mozzarella, fresh basil and olive oil.',
                    priceLek: 750,
                }),
                plainItem({
                    id: 'vesa-caesar-salad',
                    name: 'Caesar salad',
                    description:
                        'Romaine, grilled chicken, parmesan, croutons and our Caesar dressing.',
                    priceLek: 650,
                    illustration: Illustration.Salad,
                }),
            ],
        },
        {
            id: 'pizzas',
            name: 'Pizzas',
            items: [
                pizza({
                    id: 'vesa-quattro-formaggi',
                    name: 'Quattro formaggi',
                    description:
                        'Mozzarella, gorgonzola, parmesan and smoked cheese on a white base.',
                    priceLek: 1050,
                }),
                pizza({
                    id: 'vesa-vegetariana',
                    name: 'Vegetariana',
                    description:
                        'Grilled peppers, courgette, aubergine, black olives and mozzarella.',
                    priceLek: 900,
                }),
            ],
        },
        {
            id: 'salads',
            name: 'Salads',
            items: [
                plainItem({
                    id: 'vesa-greek-salad',
                    name: 'Greek salad',
                    description: 'Tomato, cucumber, red onion, olives and a thick slice of feta.',
                    priceLek: 550,
                    illustration: Illustration.Salad,
                }),
            ],
        },
        {
            id: 'desserts',
            name: 'Desserts',
            items: [
                plainItem({
                    id: 'vesa-tiramisu',
                    name: 'Tiramisu',
                    description: 'Mascarpone cream, coffee-soaked biscuits and cocoa.',
                    priceLek: 450,
                    illustration: Illustration.Dessert,
                }),
            ],
        },
        {
            id: 'drinks',
            name: 'Drinks',
            items: [
                plainItem({
                    id: 'vesa-homemade-lemonade',
                    name: 'Homemade lemonade',
                    description: 'Fresh lemons, mint and a little sugar. 0.5 L.',
                    priceLek: 250,
                    illustration: Illustration.Drink,
                }),
                plainItem({
                    id: 'vesa-sparkling-water',
                    name: 'Sparkling water',
                    description: '0.5 L bottle.',
                    priceLek: 150,
                    illustration: Illustration.Drink,
                }),
            ],
        },
    ],
};
