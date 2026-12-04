import type { GroupPlacingFailure } from '../../application-core/orders/checkout-api';
import type { CustomerId } from '../../domain/account/customer-id';
import type { PlacedGroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import { GroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import type { GroupOrderId } from '../../domain/group-orders/group-order-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import { OrderGroups } from './order-groups';

/**
 * Group orders in memory: those marked placed, as host, group order and order. A test sets what
 * the check refuses with, and what marking refuses with, as when a group order closes between.
 * Any customer counts as a member of a group order marked placed.
 */
export class MemoryGroups extends OrderGroups {
    /** The group orders marked placed. */
    placed: readonly (readonly [CustomerId, GroupOrderId, OrderId])[] = [];
    /** Why the check refuses, or null to allow. */
    checkRefusal: GroupPlacingFailure | null = null;
    /** Why marking refuses, or null to mark. */
    markRefusal: GroupPlacingFailure | null = null;

    checkPlacing(): Promise<Result<null, GroupPlacingFailure>> {
        const checked = this.checkRefusal === null ? succeed(null) : fail(this.checkRefusal);
        return Promise.resolve(checked);
    }

    markPlaced(
        host: CustomerId,
        groupOrderId: GroupOrderId,
        orderId: OrderId,
    ): Promise<Result<null, GroupPlacingFailure>> {
        if (this.markRefusal !== null) {
            const refused = fail(this.markRefusal);
            return Promise.resolve(refused);
        }
        this.placed = [...this.placed, [host, groupOrderId, orderId]];
        const marked = succeed(null);
        return Promise.resolve(marked);
    }

    placedOrderFor(
        _member: CustomerId,
        groupOrderId: GroupOrderId,
    ): Promise<Result<OrderId, PlacedGroupOrderFailure>> {
        const found = this.placed.find(([, placedGroup]) => placedGroup === groupOrderId);
        const result = found === undefined ? fail(GroupOrderFailure.NotFound) : succeed(found[2]);
        return Promise.resolve(result);
    }
}
