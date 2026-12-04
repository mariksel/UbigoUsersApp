import type { OrderedMap } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { Count } from '../system/math/math';
import { toCount } from '../system/math/math';
import type { MenuItemId } from './menu-item-id';
import type { WarehouseId } from './warehouse-id';

const NONE = toCount(0);

/**
 * How many of each of Ubigo's products one warehouse has in stock (FND-97). A product it does not
 * list has none.
 */
export class WarehouseStock {
    /** Stock from its fields. */
    static create({ warehouseId, quantities }: FieldsOf<WarehouseStock>): WarehouseStock {
        return new WarehouseStock(warehouseId, quantities);
    }

    declare private readonly brand: never;

    private constructor(
        /** The warehouse it is in. */
        readonly warehouseId: WarehouseId,
        /** How many of each product it has, by product, in the catalogue's order. */
        readonly quantities: OrderedMap<MenuItemId, Count>,
    ) {
        Object.freeze(this);
    }

    /** How many of a product it has: none when it does not list the product. */
    quantityOf(productId: MenuItemId): Count {
        return this.quantities.get(productId) ?? NONE;
    }

    /** Whether it has at least the quantity asked for of every product asked for. */
    holds(wanted: OrderedMap<MenuItemId, Count>): boolean {
        return wanted.every((quantity, productId) => this.quantityOf(productId) >= quantity);
    }

    /**
     * This stock with the quantities asked for taken out, as an order placed with these products
     * reserves them (FND-100). It must hold them all.
     */
    less(wanted: OrderedMap<MenuItemId, Count>): WarehouseStock {
        if (!this.holds(wanted)) {
            throw new RangeError(`Warehouse ${this.warehouseId} does not hold what is taken out.`);
        }
        const quantities = wanted.reduce((left, quantity, productId) => {
            const remaining = toCount(this.quantityOf(productId) - quantity);
            return left.set(productId, remaining);
        }, this.quantities);
        return new WarehouseStock(this.warehouseId, quantities);
    }

    /**
     * This stock with quantities put back, as an order's reserved products are when the order
     * does not go ahead (U197).
     */
    plus(returned: OrderedMap<MenuItemId, Count>): WarehouseStock {
        const quantities = returned.reduce((stock, quantity, productId) => {
            const total = toCount(this.quantityOf(productId) + quantity);
            return stock.set(productId, total);
        }, this.quantities);
        return new WarehouseStock(this.warehouseId, quantities);
    }

    /** This stock with a product's quantity set, as Demo's control sets it. */
    withQuantity(productId: MenuItemId, quantity: Count): WarehouseStock {
        const quantities = this.quantities.set(productId, quantity);
        return new WarehouseStock(this.warehouseId, quantities);
    }
}
