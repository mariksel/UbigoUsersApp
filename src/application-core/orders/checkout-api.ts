import type { CreditFailure } from '../../domain/credits/credit-failure';
import type { CloseGroupFailure } from '../../domain/group-orders/group-order';
import type { GroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import type { HandoverChoiceFailure } from '../../domain/orders/handover-failure';
import type { OrderFailure } from '../../domain/orders/order-failure';
import type { DeliveryLimitFailure } from '../../domain/orders/parts/delivery-limits';
import type { CheckoutQuote } from '../../domain/orders/pricing/checkout-quote';
import type { PaymentFailure } from '../../domain/payments/payment-failure';
import type { PromotionFailure } from '../../domain/promotions/promotion-failure';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import type { AccountFailure } from '../account/account-failure';
import type { ICheckoutQuoteRequest, IPlaceCheckoutRequest } from './checkout-request';
import type { IOrderReceipt } from './order-receipt';
import type { QuoteFailure, ReadOrderFailure } from './orders-api';
import type { IAddTipRequest } from './tip-request';

/** Why credits chosen at checkout, or for a tip, cannot be spent. */
export type CheckoutCreditsFailure =
    | typeof CreditFailure.NoAmount
    | typeof CreditFailure.OverOrderTotal
    | typeof CreditFailure.NotEnough;

/** Why a card cannot pay an order or a tip; nothing is charged. */
export type CheckoutCardFailure =
    | typeof PaymentFailure.CardNotFound
    | typeof PaymentFailure.CardRefused
    | typeof PaymentFailure.CardExpired;

/** Why an order could not be priced with every price part. */
export type CheckoutQuoteFailure =
    | QuoteFailure
    | DeliveryLimitFailure
    | typeof AccountFailure.SessionEnded
    | typeof OrderFailure.TipNotOffered
    | typeof OrderFailure.OutOfStock
    | CheckoutCreditsFailure
    | PromotionFailure;

/**
 * Why a host's group order cannot be placed (FND-75, FND-100): it is not among theirs, they are
 * not its host, or it was placed as another order or cancelled.
 */
export type GroupPlacingFailure = typeof GroupOrderFailure.NotFound | CloseGroupFailure;

/** Why an order could not be placed from checkout; nothing is charged, spent or made. */
export type PlaceCheckoutFailure =
    | CheckoutQuoteFailure
    | typeof OrderFailure.PayWithTooLow
    | typeof OrderFailure.TooManyInProgress
    | HandoverChoiceFailure
    | CheckoutCardFailure
    | GroupPlacingFailure;

/** Why a tip could not be added after delivery; nothing is charged or spent. */
export type AddTipFailure =
    | ReadOrderFailure
    | typeof OrderFailure.NotDelivered
    | typeof OrderFailure.TipAlreadyAdded
    | typeof OrderFailure.TipEmpty
    | CheckoutCreditsFailure
    | CheckoutCardFailure;

/**
 * The backend's checkout (docs/design/modules/orders.md): a quote with every price part, placing
 * the order with its payment, credits, promo code and tip, its receipt summary, and a tip added
 * after delivery (FND-67, FND-70, FND-79 to FND-81, FND-92, FND-100). Orders are paid by a saved
 * card, charged in full when placed, or cash on delivery, with credits on either; this replaces
 * the cash only of `OrdersApi.placeOrder` (FND-8). The fake is `FakeCheckoutApi`; an HTTP adapter
 * replaces it in I04.
 */
export abstract class CheckoutApi {
    /** What the order would cost now, with every price part, before it is placed. */
    abstract quote(
        request: ICheckoutQuoteRequest,
    ): Promise<Result<CheckoutQuote, CheckoutQuoteFailure>>;

    /**
     * Places the order, which then waits for the restaurant: the credits chosen are spent, a card
     * is charged in full, and the promo code's use is counted. Placing again with the same
     * idempotency key gives the order already placed, and makes, charges and spends nothing more.
     */
    abstract placeOrder(
        request: IPlaceCheckoutRequest,
    ): Promise<Result<IOrderReceipt, PlaceCheckoutFailure>>;

    /** One of the signed-in customer's orders with its receipt summary (FND-92). */
    abstract receipt(orderId: OrderId): Promise<Result<IOrderReceipt, ReadOrderFailure>>;

    /**
     * Adds a tip for the driver to a delivered order, together with its rating, paid by a saved
     * card or with credits (FND-80); an order takes one. Adding again with the same idempotency
     * key gives the receipt with the tip already added.
     */
    abstract addTip(request: IAddTipRequest): Promise<Result<IOrderReceipt, AddTipFailure>>;
}
