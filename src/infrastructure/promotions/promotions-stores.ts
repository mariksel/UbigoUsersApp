import { toCustomerId } from '../../domain/account/customer-id';
import type { IPromoCodeUse } from '../../domain/promotions/promo-code-use';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IPersistedPromoCodeUse } from './persisted-promo-code-use';
import {
    isPersistedPromoCodeUse,
    PROMO_CODE_USE_SCHEMA_VERSION,
} from './persisted-promo-code-use';
import type { IPersistedStampCard } from './persisted-stamp-card';
import { isPersistedStampCard, STAMP_CARD_SCHEMA_VERSION } from './persisted-stamp-card';
import { customerPromotionKey } from './customer-promotion-key';
import type { IPersistedSavedCode } from './persisted-saved-code';
import { isPersistedSavedCode, SAVED_CODE_SCHEMA_VERSION } from './persisted-saved-code';
import { sampleSavedCodes, sampleStampCards } from './sample-promotions';
import type { IPersistedStampReward } from './persisted-stamp-reward';
import { isPersistedStampReward, STAMP_REWARD_SCHEMA_VERSION } from './persisted-stamp-reward';

/**
 * The fake backend's `promo-code-uses` store: each use of a promo code, which counts toward its
 * limits (FND-71). Empty at first and after a reset.
 */
export const PROMO_CODE_USES_STORE: IStoreDefinition<IPersistedPromoCodeUse> = {
    database: StorageDatabase.FakeBackend,
    name: 'promo-code-uses',
    schemaVersion: PROMO_CODE_USE_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.idempotencyKey,
    seed: () => [],
    migrations: [],
    isRecord: isPersistedPromoCodeUse,
};

/**
 * The fake backend's `stamp-cards` store: each customer's stamps on each stamp card promotion
 * (FND-65). It starts with the sample stamp cards, which a reset restores.
 */
export const STAMP_CARDS_STORE: IStoreDefinition<IPersistedStampCard> = {
    database: StorageDatabase.FakeBackend,
    name: 'stamp-cards',
    schemaVersion: STAMP_CARD_SCHEMA_VERSION,
    seedVersion: 2,
    keyOf: (record) => customerPromotionKey(record.customerId, record.promotionId),
    seed: () => sampleStampCards(),
    migrations: [],
    isRecord: isPersistedStampCard,
};

/**
 * The fake backend's `stamp-rewards` store: each free dish a customer earned with a stamp card,
 * when it was earned, and the order it was claimed on (U189). Empty at first and after a reset.
 */
export const STAMP_REWARDS_STORE: IStoreDefinition<IPersistedStampReward> = {
    database: StorageDatabase.FakeBackend,
    name: 'stamp-rewards',
    schemaVersion: STAMP_REWARD_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.id,
    seed: () => [],
    migrations: [],
    isRecord: isPersistedStampReward,
};

/**
 * The fake backend's `saved-codes` store: the promo codes in each customer's wallet, typed in the
 * wallet or at checkout, or added by Ubigo (FND-100). It starts with the sample saved codes.
 */
export const SAVED_CODES_STORE: IStoreDefinition<IPersistedSavedCode> = {
    database: StorageDatabase.FakeBackend,
    name: 'saved-codes',
    schemaVersion: SAVED_CODE_SCHEMA_VERSION,
    seedVersion: 2,
    keyOf: (record) => customerPromotionKey(record.customerId, record.promotionId),
    seed: () => sampleSavedCodes(),
    migrations: [],
    isRecord: isPersistedSavedCode,
};

/** A promo code use as it is stored. */
export function toPersistedPromoCodeUse(use: IPromoCodeUse): IPersistedPromoCodeUse {
    return {
        schemaVersion: PROMO_CODE_USE_SCHEMA_VERSION,
        idempotencyKey: use.idempotencyKey,
        promotionId: use.promotionId,
        customerId: use.customerId,
        orderId: use.orderId,
        usedAt: toIsoTime(use.usedAt),
    };
}

/** A stored promo code use as the domain's. */
export function fromPersistedPromoCodeUse(record: IPersistedPromoCodeUse): IPromoCodeUse {
    const use: IPromoCodeUse = {
        promotionId: toPromotionId(record.promotionId),
        customerId: toCustomerId(record.customerId),
        orderId: toOrderId(record.orderId),
        idempotencyKey: toIdempotencyKey(record.idempotencyKey),
        usedAt: fromIsoTime(record.usedAt),
    };
    return Object.freeze(use);
}
