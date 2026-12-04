import { OrderedMap } from 'immutable';

import { Menu } from '../../domain/restaurants/menu';
import { MenuCategory } from '../../domain/restaurants/menu-category';
import { MenuItem } from '../../domain/restaurants/menu-item';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { Restaurant } from '../../domain/restaurants/restaurant';
import { RestaurantKind } from '../../domain/restaurants/restaurant-kind';
import { Warehouse } from '../../domain/restaurants/warehouse';
import { toWarehouseId } from '../../domain/restaurants/warehouse-id';
import { WarehouseStock } from '../../domain/restaurants/warehouse-stock';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Count } from '../../domain/system/math/math';
import { toCount } from '../../domain/system/math/math';
import { GeoPoint } from '../../domain/system/places/geo-point';
import type { ISampleWarehouseData } from './sample-data/ubigo-warehouses';
import { UBIGO_WAREHOUSES } from './sample-data/ubigo-warehouses';
import type { ISampleRestaurant } from './sample-restaurants';
import { UBIGO_STORE } from './sample-restaurants';

/** Ubigo's own store, a shop of Ubigo's kind (FND-97, FND-99). */
export const UBIGO_STORE_ID: RestaurantId = UBIGO_STORE.restaurant.id;

/**
 * Ubigo's own products, by category: the menu of its store, which its warehouses stock (FND-97).
 * They are in the code, not stored, as the sample restaurants' menus are.
 */
export const UBIGO_PRODUCTS_MENU: Menu = UBIGO_STORE.menu;

/** Whether a sample restaurant is Ubigo's own store, whose orders a warehouse serves (FND-97). */
export const isUbigoStore = (sample: ISampleRestaurant): boolean =>
    sample.restaurant.kind === RestaurantKind.Ubigo;

function warehouseOf(data: ISampleWarehouseData): Warehouse {
    const id = toWarehouseId(data.id);
    const position = GeoPoint.at(data.latitude, data.longitude);
    return Warehouse.create({ id, name: data.name, area: data.area, city: data.city, position });
}

const BUILT_WAREHOUSES = UBIGO_WAREHOUSES.map(warehouseOf);

/** Ubigo's sample warehouses, in different areas and cities (FND-97), in the code. */
export const SAMPLE_WAREHOUSES: readonly Warehouse[] = Object.freeze(BUILT_WAREHOUSES);

/** A sample warehouse's stock as it starts, in the sample data's order. */
function sampleStockOf(data: ISampleWarehouseData): WarehouseStock {
    const warehouseId = toWarehouseId(data.id);
    const entries = Object.entries(data.stock).map(
        ([productId, quantity]): [MenuItemId, Count] => {
            const id = toMenuItemId(productId);
            const count = toCount(quantity);
            return [id, count];
        },
    );
    const quantities = OrderedMap(entries);
    return WarehouseStock.create({ warehouseId, quantities });
}

const BUILT_STOCK = UBIGO_WAREHOUSES.map(sampleStockOf);

/** Each sample warehouse's stock as the sample data starts it, and a reset restores it. */
export const SAMPLE_STOCK: readonly WarehouseStock[] = Object.freeze(BUILT_STOCK);

/**
 * Ubigo's store as served from one of its warehouses (U204): where it is, its area and its city
 * are the warehouse's, so its range, its ride and the route's stop are the warehouse's.
 */
export function ubigoStoreAt(warehouse: Warehouse): ISampleRestaurant {
    const { restaurant } = UBIGO_STORE;
    const moved = Restaurant.create({
        id: restaurant.id,
        name: restaurant.name,
        kind: restaurant.kind,
        cuisines: restaurant.cuisines,
        priceLevel: restaurant.priceLevel,
        illustration: restaurant.illustration,
        neighbourhood: warehouse.area,
        city: warehouse.city,
        position: warehouse.position,
        openingHours: restaurant.openingHours,
    });
    const sample: ISampleRestaurant = { ...UBIGO_STORE, restaurant: moved };
    return Object.freeze(sample);
}

/** An item as it is, or unavailable, shown Out of stock and not addable, when none is held. */
function stockedItem(item: MenuItem, inStock: ReadonlySet<MenuItemId>): MenuItem {
    if (inStock.has(item.id) || !item.isAvailable) {
        return item;
    }
    return MenuItem.create({
        id: item.id,
        name: item.name,
        description: item.description,
        price: item.price,
        illustration: item.illustration,
        optionGroups: item.optionGroups,
        isAvailable: false,
        dietaryTags: item.dietaryTags,
        restrictedGoods: item.restrictedGoods,
    });
}

/**
 * The store's products with those no warehouse in range holds made unavailable: they show Out of
 * stock and cannot be added (U204).
 */
export function stockedMenu(menu: Menu, inStock: ReadonlySet<MenuItemId>): Menu {
    const categories = menu.categories.map((category) => {
        const items = category.items.map((item) => stockedItem(item, inStock));
        return MenuCategory.create({ id: category.id, name: category.name, items });
    });
    return Menu.create({ categories });
}
