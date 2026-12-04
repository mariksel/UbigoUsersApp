import type { List } from 'immutable';

import type { CardId } from '../../domain/payments/card-id';
import type { CardPayment } from '../../domain/payments/card-payment';
import type { CardRefund } from '../../domain/payments/card-refund';
import type { PaymentFailure } from '../../domain/payments/payment-failure';
import type { PaymentId } from '../../domain/payments/payment-id';
import type { SavedCard } from '../../domain/payments/saved-card';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { AccountFailure } from '../account/account-failure';
import type { ICardPaymentRecord } from './card-payment-record';
import type { IChargeRequest } from './charge-request';
import type { IRefundRequest } from './refund-request';
import type { ISaveCardRequest } from './save-card-request';

/** Why the signed-in customer's cards or payments could not be read. */
export type ReadCardsFailure = typeof AccountFailure.SessionEnded | NetworkFailure;

/** Why a card could not be saved: a number the provider refuses, or an expiry passed (U223). */
export type SaveCardFailure =
    ReadCardsFailure | typeof PaymentFailure.CardNumberInvalid | typeof PaymentFailure.CardExpired;

/** Why a saved card could not be removed. */
export type RemoveCardFailure = ReadCardsFailure | typeof PaymentFailure.CardNotFound;

/**
 * Why a card could not be charged: besides the session, no such card, the provider refusing it,
 * or a card whose expiry has passed (U209). Nothing is charged when it fails.
 */
export type ChargeFailure =
    | ReadCardsFailure
    | typeof PaymentFailure.CardNotFound
    | typeof PaymentFailure.CardRefused
    | typeof PaymentFailure.CardExpired;

/** Why a card payment could not be read. */
export type ReadPaymentFailure = ReadCardsFailure | typeof PaymentFailure.PaymentNotFound;

/** Why a card payment could not be refunded. Nothing is refunded when it fails. */
export type RefundFailure = ReadPaymentFailure | typeof PaymentFailure.RefundTooLarge;

/**
 * The card payment provider and the backend's saved cards and payments
 * (docs/design/modules/payments.md): the signed-in customer's saved cards, charging one in full,
 * and refunds back to the card (FND-79, FND-82, FND-100). The fake is `FakeCardPaymentsApi`; the
 * provider is chosen in I05 and the backend's side is wired in I04.
 */
export abstract class CardPaymentsApi {
    /** The signed-in customer's saved cards, oldest first. */
    abstract listCards(): Promise<Result<List<SavedCard>, ReadCardsFailure>>;

    /**
     * Saves a card for the signed-in customer, keeping only its brand, last four digits and
     * expiry. A number the provider does not accept is refused, and so is a card already expired
     * (U223). Saving again with the same
     * idempotency key gives the card already saved.
     */
    abstract saveCard(request: ISaveCardRequest): Promise<Result<SavedCard, SaveCardFailure>>;

    /** Removes one of the signed-in customer's saved cards. Its past payments stay. */
    abstract removeCard(cardId: CardId): Promise<Result<null, RemoveCardFailure>>;

    /**
     * Charges one of the signed-in customer's saved cards in full. A refused charge takes
     * nothing. Charging again with the same idempotency key gives the payment already made.
     */
    abstract charge(request: IChargeRequest): Promise<Result<CardPayment, ChargeFailure>>;

    /**
     * Gives back some or all of one of the signed-in customer's card payments to its card, up to
     * what is left of it. Refunding again with the same idempotency key gives the refund already
     * made.
     */
    abstract refund(request: IRefundRequest): Promise<Result<CardRefund, RefundFailure>>;

    /** One of the signed-in customer's card payments, with its refunds so far. */
    abstract paymentOf(
        paymentId: PaymentId,
    ): Promise<Result<ICardPaymentRecord, ReadPaymentFailure>>;
}
