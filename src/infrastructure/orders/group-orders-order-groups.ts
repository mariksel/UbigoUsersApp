import type { CustomerId } from '../../domain/account/customer-id';
import type { GroupOrder } from '../../domain/group-orders/group-order';
import type { PlacedGroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import type { GroupOrderId } from '../../domain/group-orders/group-order-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';
import type { FakeGroupOrdersApi } from '../group-orders/fake-group-orders-api';
import type { GroupPlacingFailure } from '../../application-core/orders/checkout-api';
import { OrderGroups } from './order-groups';

/** A group order's result as the Orders fake needs it: done, or why not. */
const doneOrNot = (
    result: Result<GroupOrder, GroupPlacingFailure>,
): Result<null, GroupPlacingFailure> => (result.isOk ? succeed(null) : result);

/** The Orders fake's group orders, served by the Group Orders fake as the backend. */
export class GroupOrdersOrderGroups extends OrderGroups {
    constructor(private readonly groupOrders: FakeGroupOrdersApi) {
        super();
    }

    async checkPlacing(
        host: CustomerId,
        groupOrderId: GroupOrderId,
        orderId: OrderId,
    ): Promise<Result<null, GroupPlacingFailure>> {
        const checked = await this.groupOrders.checkPlacingAs(host, groupOrderId, orderId);
        return doneOrNot(checked);
    }

    async markPlaced(
        host: CustomerId,
        groupOrderId: GroupOrderId,
        orderId: OrderId,
    ): Promise<Result<null, GroupPlacingFailure>> {
        const marked = await this.groupOrders.markPlacedAs(host, groupOrderId, orderId);
        return doneOrNot(marked);
    }

    placedOrderFor(
        member: CustomerId,
        groupOrderId: GroupOrderId,
    ): Promise<Result<OrderId, PlacedGroupOrderFailure>> {
        return this.groupOrders.placedOrderFor(member, groupOrderId);
    }
}
