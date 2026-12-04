/**
 * Why the card payments backend refused a call, each a dotted code the UI shows in words from
 * the text catalogue (docs/design/modules/payments.md). No one signed in fails with
 * `session.ended`, and the backend out of reach with `network.unavailable`.
 */
export const PaymentFailure = {
    /** The card number is not one the payment provider accepts. */
    CardNumberInvalid: 'payment.cardNumberInvalid',
    /** No such saved card, or it is not the signed-in customer's, or it was removed. */
    CardNotFound: 'payment.cardNotFound',
    /** The payment provider refused to charge the card; nothing was charged. */
    CardRefused: 'payment.cardRefused',
    /** The saved card's expiry month has ended, so it cannot be charged (FND-100, U209). */
    CardExpired: 'payment.cardExpired',
    /** No such card payment, or it is not the signed-in customer's. */
    PaymentNotFound: 'payment.notFound',
    /** No such refund to a card, as Demo's "make a refund arrive now" names it (U216). */
    RefundNotFound: 'payment.refundNotFound',
    /** The refund is more than what is left of the payment after earlier refunds. */
    RefundTooLarge: 'payment.refundTooLarge',
} as const;

/** One of the values of {@link PaymentFailure}. */
export type PaymentFailure = (typeof PaymentFailure)[keyof typeof PaymentFailure];
