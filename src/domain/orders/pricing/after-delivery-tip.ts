import type { CreditSpendId } from '../../credits/credit-spend-id';
import type { PaymentId } from '../../payments/payment-id';
import type { Money } from '../../system/money/numbers';
import type { Instant } from '../../system/time/instant';

/** How a tip added after delivery is paid (FND-80): by a saved card, or with credits. */
export const TipPaidWith = {
    /** A saved card, charged when the tip is added. */
    Card: 'card',
    /** The customer's credits. */
    Credits: 'credits',
} as const;

/** One of the values of {@link TipPaidWith}. */
export type TipPaidWith = (typeof TipPaidWith)[keyof typeof TipPaidWith];

/** A tip after delivery paid by card. */
export interface ICardAfterDeliveryTip {
    /** Always card. */
    readonly paidWith: typeof TipPaidWith.Card;
    /** The tip, all of it for the driver. */
    readonly amount: Money;
    /** The card payment that paid it. */
    readonly paymentId: PaymentId;
    /** When it was added. */
    readonly addedAt: Instant;
}

/** A tip after delivery paid with credits. */
export interface ICreditsAfterDeliveryTip {
    /** Always credits. */
    readonly paidWith: typeof TipPaidWith.Credits;
    /** The tip, all of it for the driver. */
    readonly amount: Money;
    /** The spend of credits that paid it. */
    readonly spendId: CreditSpendId;
    /** When it was added. */
    readonly addedAt: Instant;
}

/** A tip the customer added after delivery, with the rating (FND-80). */
export type AfterDeliveryTip = ICardAfterDeliveryTip | ICreditsAfterDeliveryTip;
