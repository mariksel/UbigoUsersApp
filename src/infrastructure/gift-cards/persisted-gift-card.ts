import { GIFT_CARD_AMOUNTS } from '../../domain/gift-cards/gift-card-amount';
import { isGiftCardCode } from '../../domain/gift-cards/gift-card-code';
import { isWellFormedId } from '../../domain/system/ids/branded-id';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';

/** The schema version this release writes gift cards at. */
export const GIFT_CARD_SCHEMA_VERSION = 1;

/** A gift card's redemption as the fake backend stores it, inside its card. */
export interface IPersistedRedemption {
    /** The customer whose credits it added to. */
    readonly redeemedBy: string;
    /** When it was redeemed, as ISO-8601 UTC. */
    readonly redeemedAt: string;
    /** The key of the call that redeemed it. */
    readonly idempotencyKey: string;
}

/**
 * A gift card as the fake backend stores it, in the `gift-cards` store, keyed by its code, with
 * its redemption once it is redeemed (docs/design/data/persistence.md#data-ownership).
 */
export interface IPersistedGiftCard extends IPersistedRecord {
    /** The code to share and redeem, which is the record's key. */
    readonly code: string;
    /** The gift card. */
    readonly giftCardId: string;
    /** What it is worth, in whole lek: 1,000, 2,000 or 5,000. */
    readonly amount: number;
    /** The customer who bought it. */
    readonly buyerId: string;
    /** The key of the call that bought it. */
    readonly idempotencyKey: string;
    /** The card payment that paid for it. */
    readonly paymentId: string;
    /** When it was bought, as ISO-8601 UTC. */
    readonly boughtAt: string;
    /** Its redemption; null until it is redeemed. */
    readonly redemption: IPersistedRedemption | null;
}

/** The amounts, in lek, a stored gift card may be of. */
const AMOUNTS: readonly unknown[] = GIFT_CARD_AMOUNTS;

const isId = (value: unknown): boolean => typeof value === 'string' && isWellFormedId(value);

/** Whether a stored value is a redemption. */
const isRedemption = (value: unknown): value is IPersistedRedemption =>
    isStoredObject(value) &&
    isId(value['redeemedBy']) &&
    isIsoTime(value['redeemedAt']) &&
    isId(value['idempotencyKey']);

/** Whether a stored value is a gift card of this release's schema version. */
export function isPersistedGiftCard(value: unknown): value is IPersistedGiftCard {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === GIFT_CARD_SCHEMA_VERSION &&
        typeof value['code'] === 'string' &&
        isGiftCardCode(value['code']) &&
        ['giftCardId', 'buyerId', 'idempotencyKey', 'paymentId'].every((key) =>
            isId(value[key]),
        ) &&
        AMOUNTS.includes(value['amount']) &&
        isIsoTime(value['boughtAt']) &&
        (value['redemption'] === null || isRedemption(value['redemption']))
    );
}
