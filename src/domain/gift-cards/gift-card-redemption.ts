import type { CustomerId } from '../account/customer-id';
import type { FieldsOf } from '../system/classes/fields-of';
import type { Money } from '../system/money/numbers';
import type { Instant } from '../system/time/instant';
import type { GiftCardId } from './gift-card-id';

/**
 * A gift card redeemed in the wallet: its amount added as credits to the account that redeemed
 * it, expiring 12 months later as every credit does (FND-93, FND-68). A gift card has one at
 * most.
 */
export class GiftCardRedemption {
    /** A redemption. */
    static create(fields: FieldsOf<GiftCardRedemption>): GiftCardRedemption {
        return new GiftCardRedemption(
            fields.giftCardId,
            fields.amount,
            fields.redeemedBy,
            fields.redeemedAt,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The gift card redeemed. */
        readonly giftCardId: GiftCardId,
        /** The credits it added. */
        readonly amount: Money,
        /** The customer whose credits it added to. */
        readonly redeemedBy: CustomerId,
        /** When it was redeemed, which is when its credits were earned. */
        readonly redeemedAt: Instant,
    ) {
        Object.freeze(this);
    }
}
