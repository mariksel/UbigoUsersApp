import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';

/**
 * How placing an order finds the restaurants and shops it is from: as the sample data holds them,
 * except Ubigo's store, which is placed at the warehouse serving the order (FND-97, U204).
 * `undefined` for an ID the backend does not know.
 */
export type SampleLookup = (restaurantId: RestaurantId) => ISampleRestaurant | undefined;
