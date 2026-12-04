import type { CreditFailure } from '../../domain/credits/credit-failure';
import type { PlacedGroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import type { GroupOrderId } from '../../domain/group-orders/group-order-id';
import type { OrderFailure } from '../../domain/orders/order-failure';
import type { DeliveryLimitFailure } from '../../domain/orders/parts/delivery-limits';
import type { PartFailure } from '../../domain/orders/parts/part-failure';
import type { PaymentFailure } from '../../domain/payments/payment-failure';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Result } from '../../domain/system/results/result';
import type { IAddOnQuote, IDeliveryParts, IGroupOrderProgress } from './delivery-parts';
import type {
    IAddOnRequest,
    IAddToDeliveryRequest,
    IPlaceDeliveryRequest,
} from './delivery-request';
import type { PlaceOrderFailure, QuoteFailure, ReadOrderFailure } from './orders-api';

/** Why a delivery from several restaurants could not be placed. */
export type PlaceDeliveryFailure = PlaceOrderFailure | DeliveryLimitFailure;

/**
 * Why a member could not follow a placed group order (U233): not signed in, the call failed,
 * no such group order, not one of its members, or not placed yet.
 */
export type FollowGroupOrderFailure = ReadOrderFailure | PlacedGroupOrderFailure;

/** Why a part could not be cancelled. */
export type CancelPartFailure =
    ReadOrderFailure | typeof PartFailure.PartNotFound | typeof PartFailure.CannotCancelPart;

/** Why another restaurant's items could not be priced for a placed delivery. */
export type AddOnFailure =
    ReadOrderFailure | QuoteFailure | DeliveryLimitFailure | typeof PartFailure.CannotAddOn;

/**
 * Why an addition could not be paid as the order is (FND-100, U158): the order's card refused,
 * expired or removed, or the credits chosen more than the addition costs or than the balance.
 * Nothing is added then.
 */
export type AddOnPaymentFailure =
    | typeof PaymentFailure.CardNotFound
    | typeof PaymentFailure.CardRefused
    | typeof PaymentFailure.CardExpired
    | typeof CreditFailure.NoAmount
    | typeof CreditFailure.OverOrderTotal
    | typeof CreditFailure.NotEnough;

/**
 * Why another restaurant's items could not be added to a placed delivery: among the rest, Ubigo
 * products no warehouse can serve are out of stock (FND-97, U161).
 */
export type AddToDeliveryFailure =
    | AddOnFailure
    | typeof PartFailure.LaterArrivalNotConfirmed
    | AddOnPaymentFailure
    | typeof OrderFailure.OutOfStock;

/**
 * The backend's deliveries from several restaurants (docs/design/modules/orders.md, FND-55 to
 * FND-62): place one, read each part's status, cancel a part while it waits, and add another
 * restaurant's items after placing. A delivery is an order, which `OrdersApi` reads, lists and
 * watches like any other; this port adds what is per part. The fake is `FakeDeliveryPartsApi`;
 * an HTTP adapter replaces it in I04.
 */
export abstract class DeliveryPartsApi {
    /**
     * Places one delivery from up to three restaurants or shops close together, checked out
     * once; each part then waits for its restaurant. Placing again with the same idempotency key
     * gives the delivery already placed.
     */
    abstract placeDelivery(
        request: IPlaceDeliveryRequest,
    ): Promise<Result<IDeliveryParts, PlaceDeliveryFailure>>;

    /** The parts of one of the signed-in customer's orders, as they are now; one for most. */
    abstract getDeliveryParts(orderId: OrderId): Promise<Result<IDeliveryParts, ReadOrderFailure>>;

    /**
     * A placed group order the signed-in customer is a member of, as it goes, read only (FND-75,
     * U231, U233): the host's friends follow the order through it, though it is the host's.
     */
    abstract getGroupOrderProgress(
        groupOrderId: GroupOrderId,
    ): Promise<Result<IGroupOrderProgress, FollowGroupOrderFailure>>;

    /**
     * Cancels one restaurant's part while it waits for that restaurant; the rest goes ahead, with
     * the total and fee worked out again (FND-61).
     */
    abstract cancelPart(
        orderId: OrderId,
        restaurantId: RestaurantId,
    ): Promise<Result<IDeliveryParts, CancelPartFailure>>;

    /**
     * What adding another restaurant's items to a delivery being prepared would cost, and the
     * arrival it would make, without adding them (FND-60).
     */
    abstract quoteAddOn(
        orderId: OrderId,
        request: IAddOnRequest,
    ): Promise<Result<IAddOnQuote, AddOnFailure>>;

    /**
     * Adds another restaurant's items to a delivery being prepared, until the driver picks up the
     * first restaurant's food, re-timing the whole delivery; an addition that makes it later than
     * the customer confirmed is refused, and nothing is added (FND-60). Adding again with the same
     * idempotency key adds nothing more.
     */
    abstract addToDelivery(
        orderId: OrderId,
        request: IAddToDeliveryRequest,
    ): Promise<Result<IDeliveryParts, AddToDeliveryFailure>>;
}
