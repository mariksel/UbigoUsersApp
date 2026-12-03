import type { OrdersApi } from '../../application-core/orders/orders-api';
import type { IRateOrderRequest } from '../../application-core/ratings/rate-order-request';
import type {
    RateOrderFailure,
    ReadRatingFailure,
} from '../../application-core/ratings/ratings-api';
import { RatingsApi } from '../../application-core/ratings/ratings-api';
import type { Clock } from '../../application-core/system/time/clock';
import { Rating, checkComment } from '../../domain/ratings/rating';
import { RatingFailure } from '../../domain/ratings/rating-failure';
import { toStars } from '../../domain/restaurants/numbers';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { FakeRatingTallies } from '../restaurants/fake-rating-tallies';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { IPersistedRating } from './persisted-rating';
import { checkRateable } from './rating-rules';
import { fromPersistedRating, RATINGS_STORE, toPersistedRating } from './ratings-store';

/**
 * The ratings backend while the fakes are bound (docs/design/modules/ratings.md): it rates a
 * delivered order of the signed-in customer once, keeps the rating in the fake backend's
 * `ratings` store, and adds its food score to the restaurant's tally, which the restaurant's
 * public rating then includes with its seeded ratings (FND-37).
 */
export class FakeRatingsApi extends RatingsApi {
    private readonly store: FakeStore<IPersistedRating>;

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly orders: OrdersApi,
        private readonly tallies: FakeRatingTallies,
        private readonly clock: Clock,
    ) {
        super();
        this.store = backend.store(RATINGS_STORE);
    }

    async rateOrder(request: IRateOrderRequest): Promise<Result<Rating, RateOrderFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const comment = checkComment(request.comment);
        if (!comment.isOk) {
            return comment;
        }
        const lookup = await this.orders.getOrder(request.orderId);
        if (!lookup.isOk) {
            return lookup;
        }
        const { order, version } = lookup.value;
        const status = version.status();
        const existing = await this.store.get(order.id);
        const rateable = checkRateable(status, existing !== undefined);
        if (!rateable.isOk) {
            return rateable;
        }
        const now = this.clock.now();
        const rating = Rating.create({
            orderId: order.id,
            restaurantId: order.restaurantId,
            foodScore: request.foodScore,
            deliveryScore: request.deliveryScore,
            comment: comment.value,
            ratedAt: now,
        });
        const isAdded = await this.addOnce(rating, order.customerId);
        if (!isAdded) {
            return fail(RatingFailure.AlreadyRated);
        }
        const foodScore = toStars(rating.foodScore);
        await this.tallies.addFoodScore(rating.restaurantId, foodScore);
        return succeed(rating);
    }

    async ratingOf(orderId: OrderId): Promise<Result<Rating | undefined, ReadRatingFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const lookup = await this.orders.getOrder(orderId);
        if (!lookup.isOk) {
            return lookup;
        }
        const record = await this.store.get(orderId);
        const rating = record === undefined ? undefined : fromPersistedRating(record);
        return succeed(rating);
    }

    /**
     * Removes a deleted customer's ratings (REQ-PROF-7). Their food scores stay in the
     * restaurants' tallies, as the restaurants' public ratings keep them. Ratings may not use
     * Account, so this takes the customer's ID as plain text, and the composition root adapts it
     * into one of Account's deletion hooks.
     */
    async eraseCustomer(customerId: string): Promise<void> {
        const records = await this.store.getAll();
        const deletes = records
            .filter((record) => record.customerId === customerId)
            .map((record) => this.store.deleting(record.orderId));
        await this.backend.write(deletes);
    }

    /**
     * Stores a rating in one transaction unless its order has one already, as when the same
     * rating is sent twice at once. Whether it was stored.
     */
    private async addOnce(rating: Rating, customerId: string): Promise<boolean> {
        let isAdded = false;
        await this.store.update(rating.orderId, (current) => {
            isAdded = current === undefined;
            return current ?? toPersistedRating(rating, customerId);
        });
        return isAdded;
    }
}
