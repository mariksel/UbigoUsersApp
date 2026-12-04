import { Illustration } from '../../../domain/restaurants/illustration';
import { plainItem } from './sample-items';
import type { ISampleCategoryData } from './sample-restaurant-data';

/** Ubigo's own store's ID as text: a shop of Ubigo's kind (FND-97, FND-99). */
export const UBIGO_STORE_KEY = 'ubigo';

/**
 * Ubigo's own products, the menu of its store, which its warehouses stock (FND-97). Products sold
 * by weight would be fixed packs, as in any shop (FND-88).
 */
export const UBIGO_PRODUCTS: readonly ISampleCategoryData[] = [
    {
        id: 'drinks',
        name: 'Drinks',
        items: [
            plainItem({
                id: 'ubigo-water-0-5l',
                name: 'Still water, 0.5 L',
                description: 'A 0.5 L bottle of still mineral water.',
                priceLek: 50,
                illustration: Illustration.Drink,
            }),
            plainItem({
                id: 'ubigo-cola-0-33l',
                name: 'Cola, 0.33 L',
                description: 'A cold 0.33 L can of cola.',
                priceLek: 120,
                illustration: Illustration.Drink,
            }),
        ],
    },
    {
        id: 'snacks',
        name: 'Snacks',
        items: [
            plainItem({
                id: 'ubigo-crisps',
                name: 'Salted crisps, 150 g',
                description: 'A 150 g bag of salted potato crisps.',
                priceLek: 200,
                illustration: Illustration.Fries,
            }),
            plainItem({
                id: 'ubigo-chocolate',
                name: 'Milk chocolate, 100 g',
                description: 'A 100 g bar of milk chocolate.',
                priceLek: 180,
                illustration: Illustration.Dessert,
            }),
        ],
    },
    {
        id: 'household',
        name: 'Household',
        items: [
            plainItem({
                id: 'ubigo-napkins',
                name: 'Paper napkins, 100',
                description: 'A pack of 100 white paper napkins.',
                priceLek: 150,
                illustration: null,
            }),
        ],
    },
];
