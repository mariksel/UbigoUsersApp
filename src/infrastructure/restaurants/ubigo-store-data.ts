import { Illustration } from '../../domain/restaurants/illustration';
import { RestaurantKind } from '../../domain/restaurants/restaurant-kind';
import { required } from '../../domain/system/validation/required';
import { UBIGO_PRODUCTS, UBIGO_STORE_KEY } from './sample-data/ubigo-products';
import type { ISampleRestaurantData } from './sample-data/sample-restaurant-data';
import { UBIGO_WAREHOUSES } from './sample-data/ubigo-warehouses';

/** The warehouse the store is placed at until an order chooses one: the first of them. */
const HOME_WAREHOUSE = required(UBIGO_WAREHOUSES[0], "Ubigo's first warehouse");

/**
 * Ubigo's own store as the fake backend holds it (FND-97, FND-99): a shop of Ubigo's kind whose
 * menu is Ubigo's products, open around the clock (U197). It has no place of its own: each order
 * is served from one of its warehouses, so where it is, and so its range and its ride, are the
 * chosen warehouse's (U204). Until one is chosen it stands at the first. Its base fee is the flat
 * fee of an order of Ubigo products alone, whatever the distance (FND-97). How long a warehouse
 * takes to pack an order is the builder's call.
 */
export const UBIGO_STORE_DATA: ISampleRestaurantData = {
    id: UBIGO_STORE_KEY,
    name: 'Ubigo Store',
    kind: RestaurantKind.Ubigo,
    cuisines: [],
    illustration: Illustration.Drink,
    neighbourhood: HOME_WAREHOUSE.area,
    latitude: HOME_WAREHOUSE.latitude,
    longitude: HOME_WAREHOUSE.longitude,
    opensAt: '00:00',
    closesAt: '00:00',
    preparationMinutes: 5,
    baseDeliveryFeeLek: 100,
    priceLevel: null,
    seededAverage: 0,
    seededRatingCount: 0,
    isAlwaysDeclining: false,
    menu: UBIGO_PRODUCTS,
};
