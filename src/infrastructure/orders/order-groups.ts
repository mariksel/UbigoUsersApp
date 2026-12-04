import type { GroupPlacingFailure } from '../../application-core/orders/checkout-api';
import type { CustomerId } from '../../domain/account/customer-id';
import type { GroupOrderId } from '../../domain/group-orders/group-order-id';
import type { PlacedGroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';

/**
 * The group orders as the Orders fake reaches them on the backend's side (FND-75, FND-100): when
 * a host's group order is placed, its link stops working and its members see the order. It names
 * the host, as the backend does, and never uses up Demo's "fail the next call". The composition
 * root binds it to the Group Orders fake.
 */
export abstract class OrderGroups {
    /**
     * Checks, changing nothing, that a host can place their group order as an order: it is
     * open, or placed as this order already.
     */
    abstract checkPlacing(
        host: CustomerId,
        groupOrderId: GroupOrderId,
        orderId: OrderId,
    ): Promise<Result<null, GroupPlacingFailure>>;

    /**
     * Records that a host placed their group order as an order; placing it again as the same
     * order changes nothing, and one not open is refused.
     */
    abstract markPlaced(
        host: CustomerId,
        groupOrderId: GroupOrderId,
        orderId: OrderId,
    ): Promise<Result<null, GroupPlacingFailure>>;

    /**
     * The order a group order was placed as, for one of its members, changing nothing (U231,
     * U233): refused for no such group order, a customer not in it, or one not placed yet.
     */
    abstract placedOrderFor(
        member: CustomerId,
        groupOrderId: GroupOrderId,
    ): Promise<Result<OrderId, PlacedGroupOrderFailure>>;
}
