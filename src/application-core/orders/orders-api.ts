import type { HandoverChoiceFailure } from '../../domain/orders/handover-failure';
import type { OrderFailure } from '../../domain/orders/order-failure';
import type { PickupFailure } from '../../domain/orders/pickup-failure';
import type { ScheduleFailure } from '../../domain/orders/schedule-failure';
import type { AccountFailure } from '../account/account-failure';
import type { OrderQuote } from '../../domain/orders/order-quote';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { IOrderChange } from './order-change';
import type { IOrderPage, IOrderPageRequest } from './order-page';
import type { IPlaceOrderRequest, IQuoteRequest } from './order-request';
import type { IOrderSnapshot } from './order-snapshot';
import type { ISubscription } from '../system/subscription';

/** Why an order could not be priced, or placed. */
export type QuoteFailure =
    | typeof OrderFailure.NoItems
    | typeof OrderFailure.RestaurantNotFound
    | typeof OrderFailure.RestaurantClosed
    | typeof OrderFailure.OutOfRange
    | typeof OrderFailure.ItemUnavailable
    | ScheduleFailure
    | typeof PickupFailure.OneRestaurantOnly
    | typeof PickupFailure.NotOffered
    | NetworkFailure;

/** Why an order could not be placed. */
export type PlaceOrderFailure =
    | QuoteFailure
    | typeof AccountFailure.SessionEnded
    | typeof OrderFailure.PayWithTooLow
    | typeof OrderFailure.TooManyInProgress
    | HandoverChoiceFailure;

/** Why an order, or the history, could not be read. */
export type ReadOrderFailure =
    typeof AccountFailure.SessionEnded | typeof OrderFailure.NotFound | NetworkFailure;

/** Why the customer could not cancel an order. */
export type CancelOrderFailure = ReadOrderFailure | typeof OrderFailure.CannotCancel;

/**
 * The backend's orders (docs/design/modules/orders.md): price an order, place it, cancel it while
 * it waits, read one, page through the history, and hear of changes to the signed-in customer's
 * orders. Payment is cash on delivery only (FND-8). The fake is `FakeOrdersApi`; an HTTP adapter
 * replaces it in I04.
 */
export abstract class OrdersApi {
    /** What the order would cost now, at the backend's prices, before it is placed. */
    abstract quote(request: IQuoteRequest): Promise<Result<OrderQuote, QuoteFailure>>;

    /**
     * Places the order, which then waits for the restaurant. Placing again with the same
     * idempotency key gives the order already placed, and makes no other.
     */
    abstract placeOrder(
        request: IPlaceOrderRequest,
    ): Promise<Result<IOrderSnapshot, PlaceOrderFailure>>;

    /**
     * Cancels an order for the customer, allowed only while it waits for the restaurant; a cancel
     * the restaurant's answer beats is refused with `order.cannotCancel` (FND-16).
     */
    abstract cancelOrder(orderId: OrderId): Promise<Result<IOrderSnapshot, CancelOrderFailure>>;

    /** One of the signed-in customer's orders, as it is now: for tracking and the receipt. */
    abstract getOrder(orderId: OrderId): Promise<Result<IOrderSnapshot, ReadOrderFailure>>;

    /**
     * A page of the signed-in customer's orders: active ones first, then past ones, newest first.
     */
    abstract listOrders(request: IOrderPageRequest): Promise<Result<IOrderPage, ReadOrderFailure>>;

    /**
     * Calls back with each change to the signed-in customer's orders as it happens. Changes made
     * while no one watched, such as while the app was closed, come first, marked as catch-ups.
     */
    abstract watchOrders(listener: (change: IOrderChange) => void): ISubscription;
}
