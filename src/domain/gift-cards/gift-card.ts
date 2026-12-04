import type { CustomerId } from '../account/customer-id';
import type { PaymentId } from '../payments/payment-id';
import type { FieldsOf } from '../system/classes/fields-of';
import { toCount } from '../system/math/math';
import type { Money } from '../system/money/numbers';
import { plusCalendarMonths } from '../system/time/calendar-months';
import type { Instant } from '../system/time/instant';
import { isGiftCardAmount } from './gift-card-amount';
import type { GiftCardCode } from './gift-card-code';
import type { GiftCardId } from './gift-card-id';

const VALID_MONTH_COUNT = 12;

/** How many calendar months an unredeemed gift card lasts from its purchase (FND-100). */
const VALID_MONTHS = toCount(VALID_MONTH_COUNT);

/**
 * A gift card a customer bought by card for someone else (FND-93): a fixed amount and the code
 * the buyer shares any way they like. Anyone may redeem it once, the buyer included, until it
 * expires 12 months after purchase (FND-100). It never changes; its redemption is a record of
 * its own.
 */
export class GiftCard {
    /** A gift card, whose amount must be one a gift card comes in. */
    static create(fields: FieldsOf<GiftCard>): GiftCard {
        if (!isGiftCardAmount(fields.amount)) {
            throw new RangeError(`A gift card cannot be of ${fields.amount}.`);
        }
        return new GiftCard(
            fields.id,
            fields.code,
            fields.amount,
            fields.buyerId,
            fields.paymentId,
            fields.boughtAt,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The gift card. */
        readonly id: GiftCardId,
        /** The code to share and redeem. */
        readonly code: GiftCardCode,
        /** What it is worth: 1,000, 2,000 or 5,000 ALL. */
        readonly amount: Money,
        /** The customer who bought it. */
        readonly buyerId: CustomerId,
        /** The card payment that paid for it. */
        readonly paymentId: PaymentId,
        /** When it was bought. */
        readonly boughtAt: Instant,
    ) {
        Object.freeze(this);
    }

    /**
     * When the code can no longer be redeemed: 12 calendar months after purchase, at the same
     * time of day in UTC, on the month's last day when it is shorter (FND-100).
     */
    expiresAt(): Instant {
        return plusCalendarMonths(this.boughtAt, VALID_MONTHS);
    }
}
