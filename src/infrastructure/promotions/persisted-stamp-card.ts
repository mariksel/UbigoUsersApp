import { isWellFormedId } from '../../domain/system/ids/branded-id';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';

/** The schema version this release writes stamp cards at. */
export const STAMP_CARD_SCHEMA_VERSION = 1;

/**
 * A customer's stamps on one stamp card promotion, as the fake backend stores them, in the
 * `stamp-cards` store, keyed by the customer and the promotion together.
 */
export interface IPersistedStampCard extends IPersistedRecord {
    /** The customer whose stamps they are. */
    readonly customerId: string;
    /** The stamp card's promotion. */
    readonly promotionId: string;
    /** The stamps collected toward the next reward, from 0. */
    readonly stamps: number;
    /** The free dishes earned and not yet had, from 0. */
    readonly freeDishesEarned: number;
    /** The orders already stamped, so a delivery told twice stamps once. */
    readonly stampedOrderIds: readonly string[];
}

const isId = (value: unknown): boolean => typeof value === 'string' && isWellFormedId(value);

/** Whether a stored value is a stamp card of this release's schema version. */
export function isPersistedStampCard(value: unknown): value is IPersistedStampCard {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === STAMP_CARD_SCHEMA_VERSION &&
        isId(value['customerId']) &&
        isId(value['promotionId']) &&
        isWholeFrom(value['stamps'], 0) &&
        isWholeFrom(value['freeDishesEarned'], 0) &&
        Array.isArray(value['stampedOrderIds']) &&
        value['stampedOrderIds'].every(isId)
    );
}
