import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import type { Stars } from '../../domain/restaurants/numbers';
import { RatingTally } from '../../domain/restaurants/rating-tally';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import type { IPersistedRatingTally } from './persisted-rating-tally';
import { isPersistedRatingTally, RATING_TALLY_SCHEMA_VERSION } from './persisted-rating-tally';

/**
 * The `rating-tallies` store of the fake backend: one record for each restaurant that has new food
 * scores. It starts empty, since the seeded ratings are in the code.
 */
export const RATING_TALLIES_STORE: IStoreDefinition<IPersistedRatingTally> = {
    database: StorageDatabase.FakeBackend,
    name: 'rating-tallies',
    schemaVersion: RATING_TALLY_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.restaurantId,
    seed: () => [],
    migrations: [],
    isRecord: isPersistedRatingTally,
};

/** A stored tally as the domain's. */
function fromPersisted(record: IPersistedRatingTally): RatingTally {
    const ratingCount = toCount(record.ratingCount);
    const starSum = toCount(record.starSum);
    return RatingTally.create({ ratingCount, starSum });
}

/** A tally as it is stored. */
function toPersisted(restaurantId: RestaurantId, tally: RatingTally): IPersistedRatingTally {
    return {
        schemaVersion: RATING_TALLY_SCHEMA_VERSION,
        restaurantId,
        ratingCount: tally.ratingCount,
        starSum: tally.starSum,
    };
}

/**
 * Each restaurant's tally of the food scores customers sent, in the fake backend
 * (FND-37, docs/design/integrations/fake-backend.md#sample-data). The Ratings fake adds each food
 * score here, which the module graph allows (Ratings uses Restaurants); the Restaurants fake adds
 * the tally to the restaurant's seeded ratings to work out its public rating. It goes away with
 * the fakes: the real backend works the rating out itself.
 */
export class FakeRatingTallies {
    private readonly store: FakeStore<IPersistedRatingTally>;

    constructor(backend: IndexedDbFakeBackendData) {
        this.store = backend.store(RATING_TALLIES_STORE);
    }

    /**
     * Adds one food score to a restaurant's tally, in one transaction, and gives the new tally.
     * The Ratings fake calls it once for each rating it accepts, after its own checks; it does not
     * ask the "fail the next call" switch, which the Ratings fake has already asked.
     */
    async addFoodScore(restaurantId: RestaurantId, foodScore: Stars): Promise<RatingTally> {
        const written = await this.store.update(restaurantId, (current) => {
            const before = current === undefined ? RatingTally.none : fromPersisted(current);
            const after = before.withScore(foodScore);
            return toPersisted(restaurantId, after);
        });
        return written === undefined ? RatingTally.none : fromPersisted(written);
    }

    /** A restaurant's tally of new food scores: none when no customer has rated it yet. */
    async tallyOf(restaurantId: RestaurantId): Promise<RatingTally> {
        const record = await this.store.get(restaurantId);
        return record === undefined ? RatingTally.none : fromPersisted(record);
    }

    /** Every restaurant's tally of new food scores, for those that have any. */
    async allTallies(): Promise<ReadonlyMap<RestaurantId, RatingTally>> {
        const records = await this.store.getAll();
        const entries = records.map((record): [RestaurantId, RatingTally] => {
            const restaurantId = toRestaurantId(record.restaurantId);
            const tally = fromPersisted(record);
            return [restaurantId, tally];
        });
        return new Map(entries);
    }
}
