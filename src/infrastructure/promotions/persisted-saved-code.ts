import { isWellFormedId } from '../../domain/system/ids/branded-id';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';

/** The schema version this release writes saved codes at. */
export const SAVED_CODE_SCHEMA_VERSION = 1;

/**
 * A promo code in a customer's wallet, as the fake backend stores it, in the `saved-codes` store,
 * keyed by the customer and the code's promotion together (FND-100).
 */
export interface IPersistedSavedCode extends IPersistedRecord {
    /** The customer whose wallet holds it. */
    readonly customerId: string;
    /** The code's promotion. */
    readonly promotionId: string;
    /** When it reached the wallet, as ISO-8601 UTC. */
    readonly savedAt: string;
}

const isId = (value: unknown): boolean => typeof value === 'string' && isWellFormedId(value);

/** Whether a stored value is a saved code of this release's schema version. */
export function isPersistedSavedCode(value: unknown): value is IPersistedSavedCode {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === SAVED_CODE_SCHEMA_VERSION &&
        isId(value['customerId']) &&
        isId(value['promotionId']) &&
        isIsoTime(value['savedAt'])
    );
}
