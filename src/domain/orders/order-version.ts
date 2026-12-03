import type { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { OrderId } from '../system/ids/order-id';
import type { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';
import { required } from '../system/validation/required';
import type { CancelledBy } from './cancelled-by';
import type { DeclineReason } from './decline-reason';
import { isActiveStatus, OrderStatus } from './order-status';
import type { IStatusChange } from './status-change';

/** Whether status changes start with waiting for the restaurant and never go back in time. */
function isTimeline(changes: List<IStatusChange>): boolean {
    const first = changes.first();
    const isInOrder = changes.every((change, index) => {
        const previous = changes.get(index - 1);
        return index === 0 || previous === undefined || !change.at.isBefore(previous.at);
    });
    return first?.status === OrderStatus.AwaitingAcceptance && isInOrder;
}

/**
 * The part of an order that changes as it moves on: its status changes with their times, and what
 * came with them, as of a moment (docs/design/modules/orders.md). Its status is the last change's,
 * read from them rather than stored again.
 */
export class OrderVersion {
    /**
     * A version from its fields. Its changes must start with waiting for the restaurant and keep
     * their order in time.
     */
    static create(fields: FieldsOf<OrderVersion>): OrderVersion {
        if (!isTimeline(fields.statusChanges)) {
            throw new RangeError(`Order ${fields.orderId} has status changes out of order.`);
        }
        return new OrderVersion(
            fields.orderId,
            fields.statusChanges,
            fields.preparationTime,
            fields.declineReason,
            fields.cancelledBy,
            fields.estimatedDeliveryAt,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The order it is a version of. */
        readonly orderId: OrderId,
        /** Each change of status with its time, oldest first, starting with placing. */
        readonly statusChanges: List<IStatusChange>,
        /** How long the restaurant takes to prepare it, known once it accepts; else null. */
        readonly preparationTime: Duration | null,
        /** Why the restaurant declined it, or null. */
        readonly declineReason: DeclineReason | null,
        /** Who cancelled it, or null. */
        readonly cancelledBy: CancelledBy | null,
        /** When it should be delivered, while it is in progress; null once it has ended. */
        readonly estimatedDeliveryAt: Instant | null,
    ) {
        Object.freeze(this);
    }

    /** Its status now: that of its last change. */
    status(): OrderStatus {
        const latest = this.statusChanges.last();
        const last = required(latest, "an order's first status");
        return last.status;
    }

    /** Whether it is still in progress, so the history lists it first. */
    isActive(): boolean {
        const status = this.status();
        return isActiveStatus(status);
    }

    /**
     * Whether the customer is offered to cancel it: while it waits for the restaurant. The backend
     * still decides, since the restaurant may answer first (FND-16).
     */
    canBeCancelled(): boolean {
        return this.status() === OrderStatus.AwaitingAcceptance;
    }

    /** When it changed to a status, or undefined if it has not. */
    changedTo(status: OrderStatus): Instant | undefined {
        return this.statusChanges.find((change) => change.status === status)?.at;
    }
}
