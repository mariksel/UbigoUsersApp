import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { required } from '../../domain/system/validation/required';
import type { Stars } from '../../domain/restaurants/numbers';
import { RatingChanges } from '../../domain/restaurants/rating-changes';
import { RatingTally } from '../../domain/restaurants/rating-tally';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import type { IPersistedRatingTally } from './persisted-rating-tally';
import {
    isPersistedRatingTally,
    RATING_TALLY_MIGRATIONS,
    RATING_TALLY_SCHEMA_VERSION,
} from './persisted-rating-tally';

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
    migrations: RATING_TALLY_MIGRATIONS,
    isRecord: isPersistedRatingTally,
};

/** A stored tally as the domain's changes. */
function fromPersisted(record: IPersistedRatingTally): RatingChanges {
    const added = RatingTally.create({
        ratingCount: toCount(record.ratingCount),
        starSum: toCount(record.starSum),
    });
    const withdrawn = RatingTally.create({
        ratingCount: toCount(record.withdrawnCount),
        starSum: toCount(record.withdrawnStarSum),
    });
    return RatingChanges.create({ added, withdrawn });
}

/** Changes as they are stored. */
function toPersisted(restaurantId: RestaurantId, changes: RatingChanges): IPersistedRatingTally {
    const { added, withdrawn } = changes;
    return {
        schemaVersion: RATING_TALLY_SCHEMA_VERSION,
        restaurantId,
        ratingCount: added.ratingCount,
        starSum: added.starSum,
        withdrawnCount: withdrawn.ratingCount,
        withdrawnStarSum: withdrawn.starSum,
    };
}

/**
 * Each restaurant's tally of the food scores customers sent, and of those they took back by
 * changing a public review's stars or deleting it (U221), in the fake backend
 * (FND-37, docs/design/integrations/fake-backend.md#sample-data). The Ratings fake adds and takes
 * back each food score here, which the module graph allows (Ratings uses Restaurants); the
 * Restaurants fake makes these changes to the restaurant's seeded ratings to work out its public
 * rating. It goes away with the fakes: the real backend works the rating out itself.
 */
export class FakeRatingTallies {
    private readonly store: FakeStore<IPersistedRatingTally>;

    constructor(backend: IndexedDbFakeBackendData) {
        this.store = backend.store(RATING_TALLIES_STORE);
    }

    /**
     * Adds one food score to a restaurant's tally, in one transaction, and gives the new changes.
     * The Ratings fake calls it once for each rating it accepts, after its own checks; it does not
     * ask the "fail the next call" switch, which the Ratings fake has already asked.
     */
    addFoodScore(restaurantId: RestaurantId, foodScore: Stars): Promise<RatingChanges> {
        return this.change(restaurantId, (before) => before.withScore(foodScore));
    }

    /**
     * Replaces one food score with another, as a public review's stars change (U221), in one
     * transaction: the old score is taken back and the new one added.
     */
    changeFoodScore(restaurantId: RestaurantId, from: Stars, to: Stars): Promise<RatingChanges> {
        return this.change(restaurantId, (before) => before.withoutScore(from).withScore(to));
    }

    /** Takes one food score back, as when its public review is deleted (U221). */
    withdrawFoodScore(restaurantId: RestaurantId, foodScore: Stars): Promise<RatingChanges> {
        return this.change(restaurantId, (before) => before.withoutScore(foodScore));
    }

    /** A restaurant's changes since its seeded ratings: none when no customer has rated it yet. */
    async tallyOf(restaurantId: RestaurantId): Promise<RatingChanges> {
        const record = await this.store.get(restaurantId);
        return record === undefined ? RatingChanges.none : fromPersisted(record);
    }

    /** Every restaurant's changes since its seeded ratings, for those that have any. */
    async allTallies(): Promise<ReadonlyMap<RestaurantId, RatingChanges>> {
        const records = await this.store.getAll();
        const entries = records.map((record): [RestaurantId, RatingChanges] => {
            const restaurantId = toRestaurantId(record.restaurantId);
            const changes = fromPersisted(record);
            return [restaurantId, changes];
        });
        return new Map(entries);
    }

    /** Changes a restaurant's rating changes, in one transaction, and gives what was written. */
    private async change(
        restaurantId: RestaurantId,
        change: (before: RatingChanges) => RatingChanges,
    ): Promise<RatingChanges> {
        const written = await this.store.update(restaurantId, (current) => {
            const before = current === undefined ? RatingChanges.none : fromPersisted(current);
            const after = change(before);
            return toPersisted(restaurantId, after);
        });
        const record = required(written, "a restaurant's written tally");
        return fromPersisted(record);
    }
}
