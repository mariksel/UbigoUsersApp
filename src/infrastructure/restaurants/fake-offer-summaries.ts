import type { IPlaceOffer } from '../../domain/restaurants/place-offer';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import type { IPersistedOfferSummary } from './persisted-offer-summary';
import {
    isPersistedOfferSummary,
    OFFER_SUMMARY_SCHEMA_VERSION,
    offersFromVersionOne,
} from './persisted-offer-summary';

/**
 * The `offer-summaries` store of the fake backend: one record for each restaurant with a current
 * promotion, holding its offers. It starts empty; the Promotions fake fills it from its own
 * sample promotions. Version 1 held one summary for everyone, which version 2's offers replace.
 */
export const OFFER_SUMMARIES_STORE: IStoreDefinition<IPersistedOfferSummary> = {
    database: StorageDatabase.FakeBackend,
    name: 'offer-summaries',
    schemaVersion: OFFER_SUMMARY_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.restaurantId,
    seed: () => [],
    migrations: [{ fromVersion: 1, migrate: offersFromVersionOne }],
    isRecord: isPersistedOfferSummary,
};

/** A stored record's offers as the domain's. */
const fromPersisted = (record: IPersistedOfferSummary): readonly IPlaceOffer[] =>
    record.offers.map((offer): IPlaceOffer =>
        Object.freeze({
            isMemberOnly: offer.isMemberOnly,
            isNewCustomersOnly: offer.isNewCustomersOnly,
            isFreeDelivery: offer.isFreeDelivery,
        }),
    );

/**
 * Each restaurant's current offers in the fake backend (FND-72, FND-83), from which the
 * Restaurants fake sums up each customer's badges and the "free delivery", "has offers" and
 * "member deals" filters (I02-E08-003). The Promotions fake sets them whenever a restaurant's
 * promotions change, which the module graph allows (Promotions uses Restaurants). It goes away
 * with the fakes: the real backend returns the customer's summary with the restaurant.
 */
export class FakeOfferSummaries {
    private readonly store: FakeStore<IPersistedOfferSummary>;

    constructor(backend: IndexedDbFakeBackendData) {
        this.store = backend.store(OFFER_SUMMARIES_STORE);
    }

    /**
     * Sets a restaurant's offers, replacing any before; none removes its record. It does not ask
     * the "fail the next call" switch: the Promotions fake has asked already.
     */
    async setOffers(restaurantId: RestaurantId, offers: readonly IPlaceOffer[]): Promise<void> {
        if (offers.length === 0) {
            await this.store.delete(restaurantId);
            return;
        }
        await this.store.put({
            schemaVersion: OFFER_SUMMARY_SCHEMA_VERSION,
            restaurantId,
            offers: offers.map(({ isMemberOnly, isNewCustomersOnly, isFreeDelivery }) => ({
                isMemberOnly,
                isNewCustomersOnly,
                isFreeDelivery,
            })),
        });
    }

    /** A restaurant's offers: none when it has no current promotion. */
    async offersOf(restaurantId: RestaurantId): Promise<readonly IPlaceOffer[]> {
        const record = await this.store.get(restaurantId);
        return record === undefined ? [] : fromPersisted(record);
    }

    /** Every restaurant's offers, for those with a current promotion. */
    async allOffers(): Promise<ReadonlyMap<RestaurantId, readonly IPlaceOffer[]>> {
        const records = await this.store.getAll();
        const entries = records.map((record): [RestaurantId, readonly IPlaceOffer[]] => {
            const restaurantId = toRestaurantId(record.restaurantId);
            const offers = fromPersisted(record);
            return [restaurantId, offers];
        });
        return new Map(entries);
    }
}
