import { CardBrand } from '../../domain/payments/card-brand';
import { PaymentPurpose } from '../../domain/payments/payment-purpose';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { DEMO_CUSTOMER_ID, SampleFriendId } from '../account/persisted-account';
import { toIsoTime } from '../system/time/iso-time';
import type { IPersistedCardPayment } from './persisted-card-payment';
import { CARD_PAYMENT_SCHEMA_VERSION } from './persisted-card-payment';
import type { IPersistedSavedCard } from './persisted-saved-card';
import { SAVED_CARD_SCHEMA_VERSION } from './persisted-saved-card';
import { TestCardOutcome } from './test-cards';

/** The demo customer's saved card in the sample data: the test Visa ending 4242. */
export const DEMO_CARD_ID = 'demo-card-visa-4242';

/**
 * The sample saved cards (docs/design/integrations/fake-backend.md#sample-data): the demo
 * customer has the test Visa ending 4242, expiring 12/2030, which is always charged.
 */
export const sampleSavedCards = (): readonly IPersistedSavedCard[] => [
    {
        schemaVersion: SAVED_CARD_SCHEMA_VERSION,
        cardId: DEMO_CARD_ID,
        customerId: DEMO_CUSTOMER_ID,
        idempotencyKey: null,
        cardBrand: CardBrand.Visa,
        lastFour: '4242',
        expiryMonth: 12,
        expiryYear: 2030,
        outcome: TestCardOutcome.Approves,
        savedAt: '2026-11-01T09:05:00.000Z',
    },
];

/** A sample card payment: who paid, with which card, how much, for what, and how long ago. */
interface ISamplePayment {
    readonly paymentId: string;
    readonly customerId: string;
    readonly cardId: string;
    readonly cardBrand: CardBrand;
    readonly lastFour: string;
    readonly lek: number;
    readonly purpose: PaymentPurpose;
    readonly daysAgo: number;
}

/** The sample friend who bought gift cards, one of them for the demo customer. */
export const SAMPLE_FRIEND_ID: string = SampleFriendId.Ana;

/** The sample card payments' IDs, by what they paid for, for the gift cards they bought. */
export const SamplePaymentId = {
    DemoGiftCard: 'demo-payment-gift-card-2000',
    FriendGiftCardRedeemed: 'friend-payment-gift-card-1000',
    FriendGiftCardToRedeem: 'friend-payment-gift-card-5000',
} as const;

/** How many days before the store is seeded each sample payment was made. */
export const SamplePaymentDaysAgo = {
    DemoGiftCard: 10,
    FriendGiftCardRedeemed: 40,
    FriendGiftCardToRedeem: 3,
} as const;

const SAMPLE_PAYMENTS: readonly ISamplePayment[] = [
    {
        paymentId: SamplePaymentId.DemoGiftCard,
        customerId: DEMO_CUSTOMER_ID,
        cardId: DEMO_CARD_ID,
        cardBrand: CardBrand.Visa,
        lastFour: '4242',
        lek: 2000,
        purpose: PaymentPurpose.GiftCard,
        daysAgo: SamplePaymentDaysAgo.DemoGiftCard,
    },
    {
        paymentId: SamplePaymentId.FriendGiftCardRedeemed,
        customerId: SAMPLE_FRIEND_ID,
        cardId: 'friend-card-mastercard-4444',
        cardBrand: CardBrand.Mastercard,
        lastFour: '4444',
        lek: 1000,
        purpose: PaymentPurpose.GiftCard,
        daysAgo: SamplePaymentDaysAgo.FriendGiftCardRedeemed,
    },
    {
        paymentId: SamplePaymentId.FriendGiftCardToRedeem,
        customerId: SAMPLE_FRIEND_ID,
        cardId: 'friend-card-mastercard-4444',
        cardBrand: CardBrand.Mastercard,
        lastFour: '4444',
        lek: 5000,
        purpose: PaymentPurpose.GiftCard,
        daysAgo: SamplePaymentDaysAgo.FriendGiftCardToRedeem,
    },
];

const MINUTES_PER_DAY = 1440;

/** The moment some whole days before another. */
export function daysBefore(moment: Instant, days: number): Instant {
    const duration = Duration.ofMinutes(days * MINUTES_PER_DAY);
    return moment.minus(duration);
}

/**
 * The card payments the `card-payments` store starts with, and a reset restores, as of the
 * moment it is seeded: the gift cards of the sample data, one the demo customer bought with the
 * test Visa, and two a sample friend bought (I02-E08-026). Raise the store's seed version when
 * they change.
 */
export const sampleCardPayments = (seededAt: Instant): readonly IPersistedCardPayment[] =>
    SAMPLE_PAYMENTS.map((sample) => {
        const paidAt = daysBefore(seededAt, sample.daysAgo);
        return {
            schemaVersion: CARD_PAYMENT_SCHEMA_VERSION,
            paymentId: sample.paymentId,
            customerId: sample.customerId,
            idempotencyKey: `${sample.paymentId}.key`,
            cardId: sample.cardId,
            cardBrand: sample.cardBrand,
            lastFour: sample.lastFour,
            amount: sample.lek,
            purpose: sample.purpose,
            paidAt: toIsoTime(paidAt),
        };
    });
