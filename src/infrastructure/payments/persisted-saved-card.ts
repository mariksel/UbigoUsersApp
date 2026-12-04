import { CardBrand } from '../../domain/payments/card-brand';
import { isCardLastFour, isExpiryMonth, isExpiryYear } from '../../domain/payments/numbers';
import { isWellFormedId } from '../../domain/system/ids/branded-id';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';
import { isOneOf, isText } from './stored-values';
import { TestCardOutcome } from './test-cards';

/** The schema version this release writes saved cards at. */
export const SAVED_CARD_SCHEMA_VERSION = 1;

/**
 * A saved card as the fake backend stores it, in the `saved-cards` store, keyed by its ID. It
 * holds the brand, the last four digits and the expiry, and never the card's number (FND-94).
 */
export interface IPersistedSavedCard extends IPersistedRecord {
    /** The card, which is the record's key. */
    readonly cardId: string;
    /** The customer who saved it. */
    readonly customerId: string;
    /** The key of the call that saved it; null for sample data. */
    readonly idempotencyKey: string | null;
    /** Its brand, one of `CardBrand`. */
    readonly cardBrand: string;
    /** The last four digits of its number. */
    readonly lastFour: string;
    /** The month it expires at the end of, from 1 to 12. */
    readonly expiryMonth: number;
    /** The year it expires in. */
    readonly expiryYear: number;
    /** How the fake provider answers a charge to it, one of `TestCardOutcome`. */
    readonly outcome: string;
    /** When it was saved, as ISO-8601 UTC. */
    readonly savedAt: string;
}

const BRANDS: readonly string[] = Object.values(CardBrand);
const OUTCOMES: readonly string[] = Object.values(TestCardOutcome);

const isId = (value: unknown): boolean => isText(value) && isWellFormedId(value);
const isNumber = (value: unknown): value is number => typeof value === 'number';

/** Whether a stored object holds what the card shows: brand, last four digits and expiry. */
function hasCardFace(value: StoredObject): boolean {
    const { lastFour, expiryMonth, expiryYear } = value;
    return (
        isOneOf(value['cardBrand'], BRANDS) &&
        isText(lastFour) &&
        isCardLastFour(lastFour) &&
        isNumber(expiryMonth) &&
        isExpiryMonth(expiryMonth) &&
        isNumber(expiryYear) &&
        isExpiryYear(expiryYear)
    );
}

/** Whether a stored value is a saved card of this release's schema version. */
export function isPersistedSavedCard(value: unknown): value is IPersistedSavedCard {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === SAVED_CARD_SCHEMA_VERSION &&
        isId(value['cardId']) &&
        isId(value['customerId']) &&
        (value['idempotencyKey'] === null || isId(value['idempotencyKey'])) &&
        hasCardFace(value) &&
        isOneOf(value['outcome'], OUTCOMES) &&
        isIsoTime(value['savedAt'])
    );
}
