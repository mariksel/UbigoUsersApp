import type { City } from '../system/albania/city';
import type { FieldsOf } from '../system/classes/fields-of';
import type { GeoPoint } from '../system/places/geo-point';
import type { WarehouseId } from './warehouse-id';

/**
 * One of Ubigo's warehouses, a location of Ubigo's own store with its own stock of Ubigo's
 * products (FND-97, FND-99). Ubigo has several, in different areas and cities.
 */
export class Warehouse {
    /** A warehouse from its fields, which must have a name and an area. */
    static create(fields: FieldsOf<Warehouse>): Warehouse {
        const { id, name, area } = fields;
        if (name.trim() === '' || area.trim() === '') {
            throw new RangeError(`Warehouse ${id} needs a name and an area.`);
        }
        return new Warehouse(id, name, area, fields.city, fields.position);
    }

    declare private readonly brand: never;

    private constructor(
        /** Which warehouse it is. */
        readonly id: WarehouseId,
        /** Its name, such as "Ubigo Tirana East". */
        readonly name: string,
        /** The area of its city it is in, a real place used only as a label. */
        readonly area: string,
        /** The city it is in. */
        readonly city: City,
        /** Where it is on the map. */
        readonly position: GeoPoint,
    ) {
        Object.freeze(this);
    }
}
