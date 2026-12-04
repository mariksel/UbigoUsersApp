import type { FieldsOf } from '../system/classes/fields-of';
import type { Money } from '../system/money/numbers';
import type { Instant } from '../system/time/instant';
import type { CardBrand } from './card-brand';
import type { CardId } from './card-id';
import type { CardLastFour } from './numbers';
import { isCardLastFour } from './numbers';
import type { PaymentId } from './payment-id';
import type { PaymentPurpose } from './payment-purpose';

/**
 * One charge to a saved card, taken in full when it is made (FND-100). It never changes: refunds
 * are records of their own, and what is left to refund is worked out from them. It keeps the
 * card's brand and last four digits, so it still says which card paid after the card is removed.
 */
export class CardPayment {
    /** A card payment, whose amount must be above 0. */
    static create(fields: FieldsOf<CardPayment>): CardPayment {
        if (fields.amount <= 0 || !isCardLastFour(fields.lastFour)) {
            throw new RangeError(`Invalid card payment of ${fields.amount}.`);
        }
        return new CardPayment(
            fields.id,
            fields.cardId,
            fields.cardBrand,
            fields.lastFour,
            fields.amount,
            fields.purpose,
            fields.paidAt,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The payment. */
        readonly id: PaymentId,
        /** The saved card charged. */
        readonly cardId: CardId,
        /** The charged card's brand. */
        readonly cardBrand: CardBrand,
        /** The last four digits of the charged card's number. */
        readonly lastFour: CardLastFour,
        /** How much was charged, above 0. */
        readonly amount: Money,
        /** What it paid for. */
        readonly purpose: PaymentPurpose,
        /** When the card was charged. */
        readonly paidAt: Instant,
    ) {
        Object.freeze(this);
    }
}
