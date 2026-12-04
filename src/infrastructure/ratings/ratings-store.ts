import { OrderedMap } from 'immutable';

import type { StarScore } from '../../domain/ratings/numbers';
import { toStarScore } from '../../domain/ratings/numbers';
import { Rating } from '../../domain/ratings/rating';
import { toOrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IPersistedFoodScore, IPersistedRating } from './persisted-rating';
import { isPersistedRating, RATING_MIGRATIONS, RATING_SCHEMA_VERSION } from './persisted-rating';

/**
 * The fake backend's `ratings` store: one rating per delivered order, empty at first and after a
 * reset (docs/design/data/persistence.md#data-ownership).
 */
export const RATINGS_STORE: IStoreDefinition<IPersistedRating> = {
    database: StorageDatabase.FakeBackend,
    name: 'ratings',
    schemaVersion: RATING_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.orderId,
    seed: () => [],
    migrations: RATING_MIGRATIONS,
    isRecord: isPersistedRating,
};

/** A rating as it is stored, with the customer who sent it. */
export function toPersistedRating(rating: Rating, customerId: string): IPersistedRating {
    const foodScores = rating.foodScores
        .map((foodScore, restaurantId): IPersistedFoodScore => ({ restaurantId, foodScore }))
        .valueSeq()
        .toArray();
    const ratedAt = toIsoTime(rating.ratedAt);
    return {
        schemaVersion: RATING_SCHEMA_VERSION,
        orderId: rating.orderId,
        customerId,
        foodScores,
        deliveryScore: rating.deliveryScore,
        comment: rating.comment,
        isCommentPublic: rating.isCommentPublic,
        ratedAt,
    };
}

/** A stored food score as a restaurant's entry. */
function foodScoreEntry(record: IPersistedFoodScore): [RestaurantId, StarScore] {
    const restaurantId = toRestaurantId(record.restaurantId);
    const score = toStarScore(record.foodScore);
    return [restaurantId, score];
}

/** A stored rating as the domain's. */
export function fromPersistedRating(record: IPersistedRating): Rating {
    const orderId = toOrderId(record.orderId);
    const entries = record.foodScores.map(foodScoreEntry);
    const foodScores = OrderedMap(entries);
    const deliveryScore = record.deliveryScore === null ? null : toStarScore(record.deliveryScore);
    const ratedAt = fromIsoTime(record.ratedAt);
    return Rating.create({
        orderId,
        foodScores,
        deliveryScore,
        comment: record.comment,
        isCommentPublic: record.isCommentPublic,
        ratedAt,
    });
}
