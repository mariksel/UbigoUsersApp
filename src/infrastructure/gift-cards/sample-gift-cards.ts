import { DEMO_CUSTOMER_ID } from '../account/persisted-account';
import { DEMO_GIFT_CARD_GRANT_ID, sampleCreditLedgers } from '../credits/sample-credits';
import {
    daysBefore,
    SAMPLE_FRIEND_ID,
    SamplePaymentDaysAgo,
    SamplePaymentId,
} from '../payments/sample-cards';
import { toIsoTime } from '../system/time/iso-time';
import type { IPersistedGiftCard } from './persisted-gift-card';
import { GIFT_CARD_SCHEMA_VERSION } from './persisted-gift-card';
import type { Instant } from '../../domain/system/time/instant';

/**
 * The sample gift cards' codes (I02-E08-026), obviously dummy (FND-94), in the code's form
 * (FND-100): one the demo customer bought to give, one a sample friend gave them that they
 * redeemed, and one the friend bought that is still to redeem, to try the wallet's redeem form.
 */
export const SampleGiftCardCode = {
    DemoBought: 'DEMA-GFTC-3456',
    Redeemed: 'DEMA-GFTC-4567',
    ToRedeem: 'DEMA-GFTC-2345',
} as const;

/** When the demo customer redeemed the friend's card: when the grant it made was earned. */
function redeemedAt(seededAt: Instant): string {
    const [ledger] = sampleCreditLedgers(seededAt);
    const grant = ledger?.grants.find((candidate) => candidate.id === DEMO_GIFT_CARD_GRANT_ID);
    if (grant === undefined) {
        throw new Error('The sample credits have no gift card grant.');
    }
    return toIsoTime(grant.earnedAt);
}

/** When a sample payment was made, as the gift card it paid for was bought. */
function boughtAt(seededAt: Instant, daysAgo: number): string {
    const paidAt = daysBefore(seededAt, daysAgo);
    return toIsoTime(paidAt);
}

/**
 * The gift cards the `gift-cards` store starts with, and a reset restores, as of the moment it is
 * seeded, each paid for by a sample card payment. The redeemed card's 1,000 ALL are the demo
 * customer's gift card credits. Raise the store's seed version when they change.
 */
export const sampleGiftCards = (seededAt: Instant): readonly IPersistedGiftCard[] => [
    {
        schemaVersion: GIFT_CARD_SCHEMA_VERSION,
        code: SampleGiftCardCode.DemoBought,
        giftCardId: 'demo-gift-card-2000',
        amount: 2000,
        buyerId: DEMO_CUSTOMER_ID,
        idempotencyKey: `${SamplePaymentId.DemoGiftCard}.key`,
        paymentId: SamplePaymentId.DemoGiftCard,
        boughtAt: boughtAt(seededAt, SamplePaymentDaysAgo.DemoGiftCard),
        redemption: null,
    },
    {
        schemaVersion: GIFT_CARD_SCHEMA_VERSION,
        code: SampleGiftCardCode.Redeemed,
        giftCardId: 'friend-gift-card-1000',
        amount: 1000,
        buyerId: SAMPLE_FRIEND_ID,
        idempotencyKey: `${SamplePaymentId.FriendGiftCardRedeemed}.key`,
        paymentId: SamplePaymentId.FriendGiftCardRedeemed,
        boughtAt: boughtAt(seededAt, SamplePaymentDaysAgo.FriendGiftCardRedeemed),
        redemption: {
            redeemedBy: DEMO_CUSTOMER_ID,
            redeemedAt: redeemedAt(seededAt),
            idempotencyKey: 'demo-redeem-friend-gift-card.key',
        },
    },
    {
        schemaVersion: GIFT_CARD_SCHEMA_VERSION,
        code: SampleGiftCardCode.ToRedeem,
        giftCardId: 'friend-gift-card-5000',
        amount: 5000,
        buyerId: SAMPLE_FRIEND_ID,
        idempotencyKey: `${SamplePaymentId.FriendGiftCardToRedeem}.key`,
        paymentId: SamplePaymentId.FriendGiftCardToRedeem,
        boughtAt: boughtAt(seededAt, SamplePaymentDaysAgo.FriendGiftCardToRedeem),
        redemption: null,
    },
];
