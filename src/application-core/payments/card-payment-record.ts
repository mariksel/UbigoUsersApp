import type { List } from 'immutable';

import type { CardPayment } from '../../domain/payments/card-payment';
import type { CardRefund } from '../../domain/payments/card-refund';
import type { Money } from '../../domain/system/money/numbers';

/** A card payment as it is now: the charge, its refunds so far, and what is left to refund. */
export interface ICardPaymentRecord {
    /** The charge. */
    readonly payment: CardPayment;
    /** Its refunds, oldest first. */
    readonly refunds: List<CardRefund>;
    /** What is left of it to refund. */
    readonly refundable: Money;
}
