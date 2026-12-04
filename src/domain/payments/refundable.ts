import { sumMoney } from '../system/money/money';
import type { Money } from '../system/money/numbers';
import { toMoney } from '../system/money/numbers';
import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import type { CardPayment } from './card-payment';
import type { CardRefund } from './card-refund';
import { PaymentFailure } from './payment-failure';

/** What is left of a payment to refund: its amount less every refund made of it so far. */
export function refundableAmount(payment: CardPayment, refunds: Iterable<CardRefund>): Money {
    const amounts = Array.from(refunds, (refund) => refund.amount);
    const refunded = sumMoney(amounts);
    return toMoney(payment.amount - refunded);
}

/**
 * Whether a payment can give back an amount more: only up to what is left of it after earlier
 * refunds, so a payment never gives back more than was charged.
 */
export function checkRefund(
    payment: CardPayment,
    refunds: Iterable<CardRefund>,
    amount: Money,
): Result<null, typeof PaymentFailure.RefundTooLarge> {
    const left = refundableAmount(payment, refunds);
    if (amount > left) {
        return fail(PaymentFailure.RefundTooLarge);
    }
    return succeed(null);
}
