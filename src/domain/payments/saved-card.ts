import type { FieldsOf } from '../system/classes/fields-of';
import type { Instant } from '../system/time/instant';
import { tiraneTimeOf } from '../system/time/tirane-time';
import type { CardBrand } from './card-brand';
import type { CardId } from './card-id';
import type { CardLastFour, ExpiryMonth, ExpiryYear } from './numbers';
import { isCardLastFour, isExpiryMonth, isExpiryYear } from './numbers';

/**
 * A card the customer saved to pay with in the app (FND-79). It keeps only what a customer needs
 * to tell their cards apart: the brand, the last four digits and the expiry. The full number is
 * never kept (FND-94). Once its expiry month has ended it is shown as expired and cannot be
 * charged (FND-100, U209).
 */
export class SavedCard {
    /** A saved card, whose last four digits and expiry must be well formed. */
    static create(fields: FieldsOf<SavedCard>): SavedCard {
        const { lastFour, expiryMonth, expiryYear } = fields;
        const isWellFormed =
            isCardLastFour(lastFour) && isExpiryMonth(expiryMonth) && isExpiryYear(expiryYear);
        if (!isWellFormed) {
            throw new RangeError(
                `Invalid card: ${lastFour}, expiring ${expiryMonth}/${expiryYear}.`,
            );
        }
        return new SavedCard(
            fields.id,
            fields.cardBrand,
            lastFour,
            expiryMonth,
            expiryYear,
            fields.savedAt,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The card, as the payment provider knows it. */
        readonly id: CardId,
        /** The card's brand, such as Visa. */
        readonly cardBrand: CardBrand,
        /** The last four digits of its number. */
        readonly lastFour: CardLastFour,
        /** The month it expires at the end of. */
        readonly expiryMonth: ExpiryMonth,
        /** The year it expires in. */
        readonly expiryYear: ExpiryYear,
        /** When the customer saved it. */
        readonly savedAt: Instant,
    ) {
        Object.freeze(this);
    }

    /** Whether it has expired by a moment: once its expiry month has ended in Europe/Tirane. */
    isExpiredAt(now: Instant): boolean {
        const { year, month } = tiraneTimeOf(now);
        return year > this.expiryYear || (year === this.expiryYear && month > this.expiryMonth);
    }
}
