import type { List } from 'immutable';

import type { City } from '../system/albania/city';
import type { FieldsOf } from '../system/classes/fields-of';
import type { RestaurantId } from '../system/ids/restaurant-id';
import type { GeoPoint } from '../system/places/geo-point';
import type { Cuisine } from './cuisine';
import type { Illustration } from './illustration';
import type { PriceLevel } from './numbers';
import type { OpeningHours } from './opening-hours';
import { RestaurantKind } from './restaurant-kind';

/**
 * A restaurant as customers see it: its name, picture, cuisines, where it is, and when it is open
 * (REQ-DISC-2, REQ-MENU-1). Its menu, fee and rating come with it from the backend. A shop of any
 * kind is a restaurant too, with its kind, and its products are its menu (FND-86, FND-99).
 */
export class Restaurant {
    /**
     * A restaurant from its fields, which must have a name. A restaurant of the restaurant kind
     * also needs at least one cuisine and a price level (FND-83); a shop may have no cuisine,
     * and has no price level (U219).
     */
    static create(fields: FieldsOf<Restaurant>): Restaurant {
        const { id, name, kind, cuisines, priceLevel } = fields;
        const isRestaurant = kind === RestaurantKind.Restaurant;
        const hasValidKind = isRestaurant
            ? !cuisines.isEmpty() && priceLevel !== null
            : priceLevel === null;
        if (name.trim() === '' || !hasValidKind) {
            throw new RangeError(
                `Restaurant ${id} needs a name, a cuisine and price level, or as a shop none.`,
            );
        }
        return new Restaurant(
            id,
            name,
            kind,
            cuisines,
            priceLevel,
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
        /** What kind of place it is: a restaurant, or a shop of some kind (FND-86). */
        readonly kind: RestaurantKind,
        /** What it cooks, its food category first: Pizza, then Italian; a shop may have none. */
        readonly cuisines: List<Cuisine>,
        /** Its price level from 1 to 3 (FND-83); `null` for a shop that has none. */
        readonly priceLevel: PriceLevel | null,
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

    /**
     * Its food category, which the home screen filters by: its first cuisine; `undefined` for a
     * shop with no cuisines.
     */
    foodCategory(): Cuisine | undefined {
        return this.cuisines.first();
    }

    /** Whether it is a shop of some kind, rather than a restaurant (FND-86). */
    isShop(): boolean {
        return this.kind !== RestaurantKind.Restaurant;
    }

    /**
     * Whether it offers pickup: every place but Ubigo's store, whose products are delivered only
     * (U220).
     */
    offersPickup(): boolean {
        return this.kind !== RestaurantKind.Ubigo;
    }
}
