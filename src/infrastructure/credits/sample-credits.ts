import { OrderedMap } from 'immutable';

import { CreditGrant } from '../../domain/credits/credit-grant';
import type { CreditGrantId } from '../../domain/credits/credit-grant-id';
import { toCreditGrantId } from '../../domain/credits/credit-grant-id';
import { CreditLedger } from '../../domain/credits/credit-ledger';
import { daysOf, expiryOf } from '../../domain/credits/credit-expiry';
import { CreditSource } from '../../domain/credits/credit-source';
import type { CreditSpend } from '../../domain/credits/credit-spend';
import type { CreditSpendId } from '../../domain/credits/credit-spend-id';
import { toMoney } from '../../domain/system/money/numbers';
import type { Instant } from '../../domain/system/time/instant';
import { DEMO_CUSTOMER_ID } from '../account/persisted-account';

/** Days in a year of 365, near enough for when a sample grant was earned. */
const DAYS_IN_YEAR = 365;

/** A sample grant: its ID, where it came from, how much, and how many days it has left. */
interface ISampleGrant {
    readonly id: string;
    readonly source: CreditSource;
    readonly lek: number;
    readonly daysLeft: number;
}

/** The demo customer's grant from the gift card a sample friend gave them. */
export const DEMO_GIFT_CARD_GRANT_ID = 'demo-credits-gift-card';

/**
 * The demo customer's sample grants (I02-E08-026): credits from several sources (FND-66, FND-93),
 * two of them expiring within 30 days, so the wallet shows them as expiring soon and the 30- and
 * 7-day reminders can be seen (FND-68, FND-100).
 */
const DEMO_GRANTS: readonly ISampleGrant[] = [
    { id: 'demo-credits-cashback', source: CreditSource.Cashback, lek: 120, daysLeft: 5 },
    { id: 'demo-credits-goodwill', source: CreditSource.SupportGoodwill, lek: 300, daysLeft: 25 },
    { id: 'demo-credits-reward', source: CreditSource.PromotionReward, lek: 200, daysLeft: 300 },
    { id: DEMO_GIFT_CARD_GRANT_ID, source: CreditSource.GiftCard, lek: 1000, daysLeft: 340 },
];

/**
 * A sample grant as of the moment the store is seeded: earned about a year before it expires,
 * expiring 12 calendar months after it was earned, as every grant does, with nothing spent.
 */
function grantAsOf(sample: ISampleGrant, seededAt: Instant): CreditGrant {
    const daysLeft = daysOf(sample.daysLeft);
    const roughExpiry = seededAt.plus(daysLeft);
    const year = daysOf(DAYS_IN_YEAR);
    const earnedAt = roughExpiry.minus(year);
    const amount = toMoney(sample.lek);
    return CreditGrant.create({
        id: toCreditGrantId(sample.id),
        idempotencyKey: null,
        source: sample.source,
        amount,
        earnedAt,
        expiresAt: expiryOf(earnedAt),
        remaining: amount,
    });
}

/**
 * The credits the `credits` store starts with, and a reset restores, as of the moment it is
 * seeded: the demo customer's 1,620 ALL, from cashback, support's goodwill, a promotion's reward
 * and a redeemed gift card, 420 ALL of it expiring within 30 days. Raise the store's seed version
 * when they change.
 */
export function sampleCreditLedgers(seededAt: Instant): readonly CreditLedger[] {
    const grants = DEMO_GRANTS.map((sample): [CreditGrantId, CreditGrant] => {
        const grant = grantAsOf(sample, seededAt);
        return [grant.id, grant];
    });
    const ledger = CreditLedger.create({
        customerId: DEMO_CUSTOMER_ID,
        grants: OrderedMap(grants),
        spends: OrderedMap<CreditSpendId, CreditSpend>(),
    });
    return [ledger];
}
