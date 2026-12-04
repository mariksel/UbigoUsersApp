import type { FieldsOf } from '../../system/classes/fields-of';
import type { RestaurantId } from '../../system/ids/restaurant-id';
import type { Duration } from '../../system/time/duration';
import type { Instant } from '../../system/time/instant';
import type { CancelledBy } from '../cancelled-by';
import type { DeclineReason } from '../decline-reason';
import { hasPartDropped, PartStatus } from './part-status';

/** Whether a version's details fit its status: a reason only when declined, and so on. */
function fitsStatus(fields: FieldsOf<PartVersion>): boolean {
    const { status } = fields;
    const isAccepted = status === PartStatus.Preparing || status === PartStatus.PickedUp;
    return (
        (fields.declineReason !== null) === (status === PartStatus.Declined) &&
        (fields.cancelledBy !== null) === (status === PartStatus.Cancelled) &&
        (fields.preparationTime !== null) === isAccepted &&
        (fields.readyAt === null || !hasPartDropped(status))
    );
}

/**
 * The part of a delivery's part that changes: its status, and what came with it, as of a moment
 * (FND-59, FND-61, FND-62).
 */
export class PartVersion {
    /**
     * A version from its fields. A decline reason comes only with `declined`, who cancelled only
     * with `cancelled`, a preparation time only once accepted, and a ready time never once
     * dropped.
     */
    static create(fields: FieldsOf<PartVersion>): PartVersion {
        if (!fitsStatus(fields)) {
            throw new RangeError(`The part from ${fields.restaurantId} does not fit its status.`);
        }
        return new PartVersion(
            fields.restaurantId,
            fields.status,
            fields.preparationTime,
            fields.declineReason,
            fields.cancelledBy,
            fields.readyAt,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The restaurant whose part it is. */
        readonly restaurantId: RestaurantId,
        /** Its status at that moment. */
        readonly status: PartStatus,
        /** How long its restaurant takes to prepare it, once accepted; else null. */
        readonly preparationTime: Duration | null,
        /** Why its restaurant declined it, or null. */
        readonly declineReason: DeclineReason | null,
        /** Who cancelled it, or null. */
        readonly cancelledBy: CancelledBy | null,
        /**
         * When it is planned to be ready: the driver's planned pick-up at its stop, so its food
         * does not wait (FND-56); null once it has dropped, or before a route is planned.
         */
        readonly readyAt: Instant | null,
    ) {
        Object.freeze(this);
    }

    /** Whether it has dropped out of the delivery: declined or cancelled. */
    hasDropped(): boolean {
        return hasPartDropped(this.status);
    }

    /** Whether the customer may cancel it: while it waits for its restaurant (FND-61). */
    canBeCancelled(): boolean {
        return this.status === PartStatus.Waiting;
    }
}
