import { CardBrand } from '../../domain/payments/card-brand';
import { toCardId } from '../../domain/payments/card-id';
import { toCardLastFour, toExpiryMonth, toExpiryYear } from '../../domain/payments/numbers';
import { SavedCard } from '../../domain/payments/saved-card';
import type { CustomerId } from '../../domain/account/customer-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IPersistedSavedCard } from './persisted-saved-card';
import { isPersistedSavedCard, SAVED_CARD_SCHEMA_VERSION } from './persisted-saved-card';
import { sampleSavedCards } from './sample-cards';
import { oneOf } from './stored-values';
import { TestCardOutcome } from './test-cards';

/**
 * The fake backend's `saved-cards` store: each customer's saved cards, seeded with the demo
 * customer's test card (docs/design/data/persistence.md#data-ownership).
 */
export const SAVED_CARDS_STORE: IStoreDefinition<IPersistedSavedCard> = {
    database: StorageDatabase.FakeBackend,
    name: 'saved-cards',
    schemaVersion: SAVED_CARD_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.cardId,
    seed: sampleSavedCards,
    migrations: [],
    isRecord: isPersistedSavedCard,
};

/** What the fake keeps with a saved card besides the card itself. */
export interface ISavedCardContext {
    /** The customer who saved it. */
    readonly customerId: CustomerId;
    /** The key of the call that saved it. */
    readonly idempotencyKey: IdempotencyKey;
    /** How the fake provider answers a charge to it. */
    readonly outcome: TestCardOutcome;
}

/** A saved card as it is stored, with the customer, the key and the fake provider's answer. */
export function toPersistedSavedCard(
    card: SavedCard,
    context: ISavedCardContext,
): IPersistedSavedCard {
    return {
        schemaVersion: SAVED_CARD_SCHEMA_VERSION,
        cardId: card.id,
        customerId: context.customerId,
        idempotencyKey: context.idempotencyKey,
        cardBrand: card.cardBrand,
        lastFour: card.lastFour,
        expiryMonth: card.expiryMonth,
        expiryYear: card.expiryYear,
        outcome: context.outcome,
        savedAt: toIsoTime(card.savedAt),
    };
}

const BRANDS: readonly CardBrand[] = Object.values(CardBrand);
const OUTCOMES: readonly TestCardOutcome[] = Object.values(TestCardOutcome);

/** A stored card as the domain's. */
export function fromPersistedSavedCard(record: IPersistedSavedCard): SavedCard {
    return SavedCard.create({
        id: toCardId(record.cardId),
        cardBrand: oneOf(BRANDS, record.cardBrand),
        lastFour: toCardLastFour(record.lastFour),
        expiryMonth: toExpiryMonth(record.expiryMonth),
        expiryYear: toExpiryYear(record.expiryYear),
        savedAt: fromIsoTime(record.savedAt),
    });
}

/** How the fake provider answers a charge to a stored card. */
export const outcomeOf = (record: IPersistedSavedCard): TestCardOutcome =>
    oneOf(OUTCOMES, record.outcome);
