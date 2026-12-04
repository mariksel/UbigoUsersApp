import type { Warehouse } from '../../domain/restaurants/warehouse';
import type { WarehouseStock } from '../../domain/restaurants/warehouse-stock';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';

/** One of Ubigo's warehouses as the demo controls show it, with its stock now. */
export interface IDemoWarehouse {
    /** The warehouse. */
    readonly warehouse: Warehouse;
    /** Its stock now; null when the fake backend holds none for it. */
    readonly stock: WarehouseStock | null;
}

/** One restaurant's part of an order as the demo controls list it. */
export interface IDemoPart {
    /** The part's restaurant. */
    readonly restaurantId: RestaurantId;
    /** Its name. */
    readonly restaurantName: string;
}
