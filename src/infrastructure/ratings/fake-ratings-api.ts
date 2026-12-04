import { OrderedMap } from 'immutable';

import type { DeliveryPartsApi } from '../../application-core/orders/delivery-parts-api';
import type { OrderArrangementsApi } from '../../application-core/orders/order-arrangements-api';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { OrdersApi, ReadOrderFailure } from '../../application-core/orders/orders-api';
import type {
    IRateOrderRequest,
    IRestaurantFoodScore,
} from '../../application-core/ratings/rate-order-request';
import type {
    RateOrderFailure,
    ReadRatingFailure,
} from '../../application-core/ratings/ratings-api';
import type { IEditReviewRequest } from '../../application-core/ratings/edit-review-request';
import type {
    DeleteReviewFailure,
    EditReviewFailure,
} from '../../application-core/ratings/ratings-api';
import { RatingsApi } from '../../application-core/ratings/ratings-api';
import type { Clock } from '../../application-core/system/time/clock';
import type { StarScore } from '../../domain/ratings/numbers';
import { Rating, checkComment } from '../../domain/ratings/rating';
import { RatingFailure } from '../../domain/ratings/rating-failure';
import { toStars } from '../../domain/restaurants/numbers';
import type { Review } from '../../domain/restaurants/review';
import { ReviewFailure } from '../../domain/restaurants/review-failure';
import type { ReviewId } from '../../domain/restaurants/review-id';
import type { ReviewerName } from '../../domain/restaurants/reviewer-name';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import { required } from '../../domain/system/validation/required';
import type { FakeRatingTallies } from '../restaurants/fake-rating-tallies';
import type { FakeReviews } from '../restaurants/fake-reviews';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { IPersistedRating } from './persisted-rating';
import type { IRatedOrder } from './rated-order';
import { ratedOrderOf } from './rated-order';
import { checkRateable, checkScores } from './rating-rules';
import { fromPersistedRating, RATINGS_STORE, toPersistedRating } from './ratings-store';
import type { ReviewerNames } from './reviewer-names';
import type { SignedInReviewer } from './signed-in-reviewer';

/** The other fakes the Ratings fake feeds and reads, and its clock. */
export interface IRatingsFakeParts {
    /** The orders it rates. */
    readonly orders: OrdersApi;
    /** The restaurants' parts of the orders it rates, one for most, several when combined. */
    readonly deliveries: DeliveryPartsApi;
    /** How the orders it rates arrived: delivered, or collected by the customer. */
    readonly arrangements: OrderArrangementsApi;
    /** The restaurants' rating tallies, which each food score is added to (FND-37). */
    readonly tallies: FakeRatingTallies;
    /** The restaurants' public reviews, which a posted comment is added to (FND-85). */
    readonly reviews: FakeReviews;
    /** The names reviews show. */
    readonly names: ReviewerNames;
    /** The signed-in customer, who may change their own reviews (U221). */
    readonly reviewer: SignedInReviewer;
    /** The simulated clock. */
    readonly clock: Clock;
}

/** The food scores of a request, by restaurant, in the order's order. */
function scoresInOrder(
    order: IRatedOrder,
    foodScores: readonly IRestaurantFoodScore[],
): OrderedMap<RestaurantId, StarScore> {
    const entries = order.restaurantIds.map((restaurantId): [RestaurantId, StarScore] => {
        const given = foodScores.find((foodScore) => foodScore.restaurantId === restaurantId);
        const { score } = required(given, `${restaurantId}'s checked food score`);
        return [restaurantId, score];
    });
    return OrderedMap(entries);
}

/**
 * The ratings backend while the fakes are bound (docs/design/modules/ratings.md): it rates a
 * delivered order of the signed-in customer once, with food stars for each restaurant it came
 * from (FND-63), keeps the rating in the fake backend's `ratings` store, and adds each food score
 * to its restaurant's tally, which the restaurant's public rating then includes with its seeded
 * ratings (FND-37). A pickup order is rated for the food only (FND-100, U156). When the customer
 * posts the comment, it adds it as a public review on each restaurant rated, with their first
 * name and last initial, or none for a customer who has given no name, the date and that
 * restaurant's food stars, to the reviews the Restaurants fake keeps (FND-85, FND-100, U196).
 * The customer can edit or delete their own reviews at any time; the restaurant's tally then
 * takes back the old stars and adds any new ones (U221).
 */
export class FakeRatingsApi extends RatingsApi {
    private readonly store: FakeStore<IPersistedRating>;

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly parts: IRatingsFakeParts,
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
        const lookup = await this.parts.orders.getOrder(request.orderId);
        if (!lookup.isOk) {
            return lookup;
        }
        const snapshot = lookup.value;
        const checked = await this.checkRequest(snapshot, request);
        if (!checked.isOk) {
            return checked;
        }
        const foodScores = scoresInOrder(checked.value, request.foodScores);
        const { customerId } = snapshot.order;
        const now = this.parts.clock.now();
        const rating = Rating.create({
            orderId: snapshot.order.id,
            foodScores,
            deliveryScore: request.deliveryScore,
            comment: comment.value,
            isCommentPublic: request.isPostedAsReview && comment.value !== null,
            ratedAt: now,
        });
        const isAdded = await this.addOnce(rating, customerId);
        if (!isAdded) {
            return fail(RatingFailure.AlreadyRated);
        }
        await this.addToTallies(foodScores);
        if (rating.isCommentPublic) {
            await this.postReviews(rating, customerId);
        }
        return succeed(rating);
    }

    async ratingOf(orderId: OrderId): Promise<Result<Rating | undefined, ReadRatingFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const lookup = await this.parts.orders.getOrder(orderId);
        if (!lookup.isOk) {
            return lookup;
        }
        const record = await this.store.get(orderId);
        const rating = record === undefined ? undefined : fromPersistedRating(record);
        return succeed(rating);
    }

    async editReview(request: IEditReviewRequest): Promise<Result<Review, EditReviewFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        const comment = checkComment(request.comment);
        if (!comment.isOk) {
            return comment;
        }
        if (comment.value === null) {
            return fail(ReviewFailure.CommentEmpty);
        }
        const stars = toStars(request.stars);
        const edited = await this.parts.reviews.editReview(request.reviewId, {
            customerId: caller.value,
            stars,
            comment: comment.value,
        });
        if (!edited.isOk) {
            return edited;
        }
        const { review, previousStars } = edited.value;
        await this.parts.tallies.changeFoodScore(review.restaurantId, previousStars, stars);
        return succeed(review);
    }

    async deleteReview(reviewId: ReviewId): Promise<Result<null, DeleteReviewFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        const deleted = await this.parts.reviews.deleteReview(reviewId, caller.value);
        if (!deleted.isOk) {
            return deleted;
        }
        const { restaurantId, stars } = deleted.value;
        await this.parts.tallies.withdrawFoodScore(restaurantId, stars);
        return succeed(null);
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

    /** The signed-in customer, after the "fail the next call" switch is asked. */
    private async caller(): Promise<Result<string, DeleteReviewFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        return this.parts.reviewer.customerId();
    }

    /** The order as a rating is checked against, once the order and the scores pass. */
    private async checkRequest(
        snapshot: IOrderSnapshot,
        request: IRateOrderRequest,
    ): Promise<Result<IRatedOrder, RateOrderFailure>> {
        const status = snapshot.version.status();
        const existing = await this.store.get(snapshot.order.id);
        const rateable = checkRateable(status, existing !== undefined);
        if (!rateable.isOk) {
            return rateable;
        }
        const rated = await this.ratedOrder(snapshot.order.id);
        if (!rated.isOk) {
            return rated;
        }
        const scores = checkScores(rated.value, request.foodScores, request.deliveryScore);
        return scores.isOk ? rated : scores;
    }

    /**
     * What a rating of an order is checked against, from Orders: its parts that went ahead and
     * whether it was picked up. It fails as reading the order does.
     */
    private async ratedOrder(orderId: OrderId): Promise<Result<IRatedOrder, ReadOrderFailure>> {
        const delivery = await this.parts.deliveries.getDeliveryParts(orderId);
        if (!delivery.isOk) {
            return delivery;
        }
        const details = await this.parts.arrangements.getArrangements(orderId);
        if (!details.isOk) {
            return details;
        }
        const rated = ratedOrderOf(delivery.value, details.value.arrangements);
        return succeed(rated);
    }

    /** Adds each food score to its restaurant's tally (FND-37, FND-63). */
    private async addToTallies(foodScores: OrderedMap<RestaurantId, StarScore>): Promise<void> {
        const adding = foodScores
            .map((score, restaurantId) => {
                const stars = toStars(score);
                return this.parts.tallies.addFoodScore(restaurantId, stars);
            })
            .valueSeq()
            .toArray();
        await Promise.all(adding);
    }

    /**
     * Posts a rating's comment as a public review on the page of each restaurant rated, one for
     * most orders and one each for a combined delivery, each with that restaurant's food stars
     * (FND-85, FND-100, U196), the date, and the customer's first name and last initial, or none
     * for a customer who has given no name, whom the page shows as "Ubigo customer".
     */
    private async postReviews(rating: Rating, customerId: string): Promise<void> {
        const comment = required(rating.comment, "the rating's comment");
        const name = await this.parts.names.nameOf(customerId);
        const reviewer: ReviewerName | null = name ?? null;
        const posting = rating.foodScores
            .map((score, restaurantId) => {
                const stars = toStars(score);
                return this.parts.reviews.addReview({
                    restaurantId,
                    orderId: rating.orderId,
                    customerId,
                    reviewer,
                    stars,
                    comment,
                    postedAt: rating.ratedAt,
                });
            })
            .valueSeq()
            .toArray();
        await Promise.all(posting);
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
