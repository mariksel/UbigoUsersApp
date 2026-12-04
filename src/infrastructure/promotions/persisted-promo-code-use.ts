import { isWellFormedId } from '../../domain/system/ids/branded-id';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';

/** The schema version this release writes promo code uses at. */
export const PROMO_CODE_USE_SCHEMA_VERSION = 1;

/**
 * One use of a promo code as the fake backend stores it, in the `promo-code-uses` store, keyed
 * by the idempotency key of the call that used it.
 */
export interface IPersistedPromoCodeUse extends IPersistedRecord {
    /** The key of the call that used it, which is the record's key. */
    readonly idempotencyKey: string;
    /** The code's promotion. */
    readonly promotionId: string;
    /** The customer who used it. */
    readonly customerId: string;
    /** The order it was applied to. */
    readonly orderId: string;
    /** When it was used, as ISO-8601 UTC. */
    readonly usedAt: string;
}

const isId = (value: unknown): boolean => typeof value === 'string' && isWellFormedId(value);

/** Whether a stored value is a promo code use of this release's schema version. */
export function isPersistedPromoCodeUse(value: unknown): value is IPersistedPromoCodeUse {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === PROMO_CODE_USE_SCHEMA_VERSION &&
        isId(value['idempotencyKey']) &&
        isId(value['promotionId']) &&
        isId(value['customerId']) &&
        isId(value['orderId']) &&
        isIsoTime(value['usedAt'])
    );
}
