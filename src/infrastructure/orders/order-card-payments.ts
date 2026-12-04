import type { IChargeRequest } from '../../application-core/payments/charge-request';
import type { IRefundRequest } from '../../application-core/payments/refund-request';
import type { CustomerId } from '../../domain/account/customer-id';
import type { PaymentFailure } from '../../domain/payments/payment-failure';
import type { PaymentId } from '../../domain/payments/payment-id';
import type { Result } from '../../domain/system/results/result';

/** Why a customer's card could not be charged for an order or a tip; nothing is charged. */
export type OrderChargeFailure =
    | typeof PaymentFailure.CardNotFound
    | typeof PaymentFailure.CardRefused
    | typeof PaymentFailure.CardExpired;

/**
 * The card payments the Orders fake takes on the backend's side (FND-79, FND-100): charging a
 * customer's saved card in full when an order is placed or a tip is added after delivery, and
 * giving a payment back when its order does not go ahead. It names the customer, as the backend
 * does, rather than reading the device's session, and never uses up Demo's "fail the next call".
 * The composition root binds it to the Payments fake.
 */
export abstract class OrderCardPayments {
    /** Charges a customer's saved card; the same idempotency key gives the payment made. */
    abstract charge(
        customerId: CustomerId,
        request: IChargeRequest,
    ): Promise<Result<PaymentId, OrderChargeFailure>>;

    /**
     * Gives back some or all of a customer's card payment to its card; the same idempotency key
     * gives nothing more back, and nothing beyond what is left of the payment comes back.
     */
    abstract refund(customerId: CustomerId, request: IRefundRequest): Promise<void>;
}
