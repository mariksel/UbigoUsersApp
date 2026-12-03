import { toStarScore } from '../../domain/ratings/numbers';
import { Rating } from '../../domain/ratings/rating';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IPersistedRating } from './persisted-rating';
import { isPersistedRating, RATING_SCHEMA_VERSION } from './persisted-rating';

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
    migrations: [],
    isRecord: isPersistedRating,
};

/** A rating as it is stored, with the customer who sent it. */
export function toPersistedRating(rating: Rating, customerId: string): IPersistedRating {
    return {
        schemaVersion: RATING_SCHEMA_VERSION,
        orderId: rating.orderId,
        customerId,
        restaurantId: rating.restaurantId,
        foodScore: rating.foodScore,
        deliveryScore: rating.deliveryScore,
        comment: rating.comment,
        ratedAt: toIsoTime(rating.ratedAt),
    };
}

/** A stored rating as the domain's. */
export function fromPersistedRating(record: IPersistedRating): Rating {
    const orderId = toOrderId(record.orderId);
    const restaurantId = toRestaurantId(record.restaurantId);
    const foodScore = toStarScore(record.foodScore);
    const deliveryScore = toStarScore(record.deliveryScore);
    const ratedAt = fromIsoTime(record.ratedAt);
    return Rating.create({
        orderId,
        restaurantId,
        foodScore,
        deliveryScore,
        comment: record.comment,
        ratedAt,
    });
}
