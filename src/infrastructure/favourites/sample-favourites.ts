import { DEMO_CUSTOMER_ID } from '../account/persisted-account';
import type { IPersistedFavourites } from './persisted-favourites';
import { FAVOURITES_SCHEMA_VERSION } from './persisted-favourites';

/**
 * The favourites the fake backend starts with, and a reset restores: the demo customer's Pizzeria
 * Vesa and Kodra Burger Co.'s classic burger, so the profile's list and Home's row can be shown
 * at once. Favourites does not use Restaurants, so the sample restaurant and dish are named by
 * their IDs as text.
 */
export const SAMPLE_FAVOURITES: readonly IPersistedFavourites[] = [
    {
        schemaVersion: FAVOURITES_SCHEMA_VERSION,
        customerId: DEMO_CUSTOMER_ID,
        restaurants: ['pizzeria-vesa'],
        dishes: [{ restaurantId: 'kodra-burger-co', dishId: 'kodra-classic-burger' }],
    },
];
