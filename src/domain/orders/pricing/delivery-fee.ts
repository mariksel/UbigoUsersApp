import { List } from 'immutable';

import type { FieldsOf } from '../../system/classes/fields-of';
import type { RestaurantId } from '../../system/ids/restaurant-id';
import { addMoney, NO_MONEY, sumMoney } from '../../system/money/money';
import type { Money } from '../../system/money/numbers';
import type { IStopSurcharge } from './stop-surcharge';

/**
 * An order's delivery fee in its parts (FND-58, FND-78, FND-97): the base, which is the first
 * restaurant's normal fee to the address or the flat fee for Ubigo products alone, free for a
 * member above the threshold, and a surcharge for each extra restaurant or shop, which a member
 * still pays. A pickup order has none (FND-74).
 */
export class DeliveryFee {
    /** A fee from its parts. A fee with no base restaurant must be empty. */
    static create(fields: FieldsOf<DeliveryFee>): DeliveryFee {
        const { baseRestaurantId, normalFee, isFreeForMember, surcharges } = fields;
        const stops = surcharges.map((surcharge) => surcharge.restaurantId);
        const isEmptyWithoutBase =
            baseRestaurantId !== null ||
            (normalFee === NO_MONEY && !isFreeForMember && surcharges.isEmpty());
        const hasStopsApart =
            stops.toSet().size === stops.size &&
            (baseRestaurantId === null || !stops.includes(baseRestaurantId));
        if (!isEmptyWithoutBase || !hasStopsApart) {
            throw new RangeError('A delivery fee needs a base and extra stops apart from it.');
        }
        return new DeliveryFee(baseRestaurantId, normalFee, isFreeForMember, surcharges);
    }

    /** No delivery fee, as for a pickup order (FND-74). */
    static none(): DeliveryFee {
        const noSurcharges = List<IStopSurcharge>();
        return new DeliveryFee(null, NO_MONEY, false, noSurcharges);
    }

    declare private readonly brand: never;

    private constructor(
        /** The restaurant or shop whose normal fee is the base; null when nothing is delivered. */
        readonly baseRestaurantId: RestaurantId | null,
        /** The base before a member's free delivery: the normal fee, or the flat fee. */
        readonly normalFee: Money,
        /** Whether the base is free, for a member above the threshold (FND-78, FND-97). */
        readonly isFreeForMember: boolean,
        /** A surcharge for each extra restaurant or shop, in the order of their stops. */
        readonly surcharges: List<IStopSurcharge>,
    ) {
        Object.freeze(this);
    }

    /** The base the customer pays: nothing when it is free for a member. */
    baseCharged(): Money {
        return this.isFreeForMember ? NO_MONEY : this.normalFee;
    }

    /** The surcharges together. */
    surchargesTotal(): Money {
        const amounts = this.surcharges.map((surcharge) => surcharge.amount);
        return sumMoney(amounts);
    }

    /** What the customer pays for delivery, before promotions: the base and the surcharges. */
    charged(): Money {
        const base = this.baseCharged();
        const surcharges = this.surchargesTotal();
        return addMoney(base, surcharges);
    }

    /** What a member's free delivery saves: the base when it is free, otherwise nothing. */
    memberSaving(): Money {
        return this.isFreeForMember ? this.normalFee : NO_MONEY;
    }
}
