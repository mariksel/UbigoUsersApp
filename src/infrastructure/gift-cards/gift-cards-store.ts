import { toCustomerId } from '../../domain/account/customer-id';
import { GiftCard } from '../../domain/gift-cards/gift-card';
import { toGiftCardCode } from '../../domain/gift-cards/gift-card-code';
import { toGiftCardId } from '../../domain/gift-cards/gift-card-id';
import { GiftCardRedemption } from '../../domain/gift-cards/gift-card-redemption';
import { toPaymentId } from '../../domain/payments/payment-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toMoney } from '../../domain/system/money/numbers';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IPersistedGiftCard, IPersistedRedemption } from './persisted-gift-card';
import { sampleGiftCards } from './sample-gift-cards';
import { GIFT_CARD_SCHEMA_VERSION, isPersistedGiftCard } from './persisted-gift-card';

/**
 * The fake backend's `gift-cards` store: every gift card bought, by its code, starting with the
 * sample gift cards, which a reset restores (docs/design/data/persistence.md#data-ownership).
 */
export const GIFT_CARDS_STORE: IStoreDefinition<IPersistedGiftCard> = {
    database: StorageDatabase.FakeBackend,
    name: 'gift-cards',
    schemaVersion: GIFT_CARD_SCHEMA_VERSION,
    seedVersion: 2,
    keyOf: (record) => record.code,
    seed: ({ now }) => sampleGiftCards(now),
    migrations: [],
    isRecord: isPersistedGiftCard,
};

/** A redemption as the fake keeps it, with the key of the call that made it. */
export interface IStoredRedemption {
    /** The redemption. */
    readonly redemption: GiftCardRedemption;
    /** The key of the call that redeemed. */
    readonly idempotencyKey: IdempotencyKey;
}

/** A gift card as the fake keeps it: the card, the key that bought it, and its redemption. */
export interface IStoredGiftCard {
    /** The card. */
    readonly giftCard: GiftCard;
    /** The key of the call that bought it. */
    readonly idempotencyKey: IdempotencyKey;
    /** Its redemption; null until it is redeemed. */
    readonly redeemed: IStoredRedemption | null;
}

function toPersistedRedemption(stored: IStoredRedemption | null): IPersistedRedemption | null {
    if (stored === null) {
        return null;
    }
    const { redemption, idempotencyKey } = stored;
    return {
        redeemedBy: redemption.redeemedBy,
        redeemedAt: toIsoTime(redemption.redeemedAt),
        idempotencyKey,
    };
}

/** A gift card as it is stored. */
export function toPersistedGiftCard(stored: IStoredGiftCard): IPersistedGiftCard {
    const { giftCard } = stored;
    return {
        schemaVersion: GIFT_CARD_SCHEMA_VERSION,
        code: giftCard.code,
        giftCardId: giftCard.id,
        amount: giftCard.amount,
        buyerId: giftCard.buyerId,
        idempotencyKey: stored.idempotencyKey,
        paymentId: giftCard.paymentId,
        boughtAt: toIsoTime(giftCard.boughtAt),
        redemption: toPersistedRedemption(stored.redeemed),
    };
}

function fromPersistedRedemption(
    giftCard: GiftCard,
    record: IPersistedRedemption | null,
): IStoredRedemption | null {
    if (record === null) {
        return null;
    }
    const redemption = GiftCardRedemption.create({
        giftCardId: giftCard.id,
        amount: giftCard.amount,
        redeemedBy: toCustomerId(record.redeemedBy),
        redeemedAt: fromIsoTime(record.redeemedAt),
    });
    const idempotencyKey = toIdempotencyKey(record.idempotencyKey);
    return { redemption, idempotencyKey };
}

/** A stored gift card as the fake keeps it. */
export function fromPersistedGiftCard(record: IPersistedGiftCard): IStoredGiftCard {
    const giftCard = GiftCard.create({
        id: toGiftCardId(record.giftCardId),
        code: toGiftCardCode(record.code),
        amount: toMoney(record.amount),
        buyerId: toCustomerId(record.buyerId),
        paymentId: toPaymentId(record.paymentId),
        boughtAt: fromIsoTime(record.boughtAt),
    });
    const idempotencyKey = toIdempotencyKey(record.idempotencyKey);
    const redeemed = fromPersistedRedemption(giftCard, record.redemption);
    return { giftCard, idempotencyKey, redeemed };
}
