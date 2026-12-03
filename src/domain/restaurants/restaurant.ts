import type { List } from 'immutable';

import type { City } from '../system/albania/city';
import type { FieldsOf } from '../system/classes/fields-of';
import type { RestaurantId } from '../system/ids/restaurant-id';
import type { GeoPoint } from '../system/places/geo-point';
import { required } from '../system/validation/required';
import type { Cuisine } from './cuisine';
import type { Illustration } from './illustration';
import type { OpeningHours } from './opening-hours';

/**
 * A restaurant as customers see it: its name, picture, cuisines, where it is, and when it is open
 * (REQ-DISC-2, REQ-MENU-1). Its menu, fee and rating come with it from the backend.
 */
export class Restaurant {
    /** A restaurant from its fields, which must have a name and at least one cuisine. */
    static create(fields: FieldsOf<Restaurant>): Restaurant {
        const { id, name, cuisines } = fields;
        if (name.trim() === '' || cuisines.isEmpty()) {
            throw new RangeError(`Restaurant ${id} needs a name and a cuisine.`);
        }
        return new Restaurant(
            id,
            name,
            cuisines,
            fields.illustration,
            fields.neighbourhood,
            fields.city,
            fields.position,
            fields.openingHours,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** Which restaurant it is. */
        readonly id: RestaurantId,
        /** Its name, such as "Pizzeria Vesa". */
        readonly name: string,
        /** What it cooks, its food category first: Pizza, then Italian. */
        readonly cuisines: List<Cuisine>,
        /** Its placeholder picture. */
        readonly illustration: Illustration,
        /** Where it is, as its page shows it, such as "Rruga e Kavajës". */
        readonly neighbourhood: string,
        /** The city it is in. */
        readonly city: City,
        /** Where it is on the map. */
        readonly position: GeoPoint,
        /** When it is open, in Europe/Tirane. */
        readonly openingHours: OpeningHours,
    ) {
        Object.freeze(this);
    }

    /** Its food category, which the home screen filters by: its first cuisine. */
    foodCategory(): Cuisine {
        const first = this.cuisines.first();
        return required(first, `${this.name}'s first cuisine`);
    }
}
