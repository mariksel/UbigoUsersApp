import type { IReviewPage } from '../../application-core/restaurants/review-page';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import type { Stars } from '../../domain/restaurants/numbers';
import { toStars } from '../../domain/restaurants/numbers';
import { Review } from '../../domain/restaurants/review';
import type { ReviewId } from '../../domain/restaurants/review-id';
import { toReviewId } from '../../domain/restaurants/review-id';
import { ReviewReply } from '../../domain/restaurants/review-reply';
import { ReviewerName } from '../../domain/restaurants/reviewer-name';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Count } from '../../domain/system/math/math';
import { toCount } from '../../domain/system/math/math';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import { required } from '../../domain/system/validation/required';
import type { Instant } from '../../domain/system/time/instant';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IPersistedReview, IPersistedReviewReply } from './persisted-review';
import { sampleReviews } from './sample-reviews';
import { isPersistedReview, REVIEW_MIGRATIONS, REVIEW_SCHEMA_VERSION } from './persisted-review';
import { ReviewControlFailure } from './review-control-failure';
import { ReviewFailure } from '../../domain/restaurants/review-failure';

/** How many reviews a page holds (FND-100, U196). */
export const REVIEWS_PAGE_SIZE = 10;

/**
 * The `reviews` store of the fake backend: the public reviews customers posted, starting with
 * the sample reviews, which a reset restores.
 */
export const REVIEWS_STORE: IStoreDefinition<IPersistedReview> = {
    database: StorageDatabase.FakeBackend,
    name: 'reviews',
    schemaVersion: REVIEW_SCHEMA_VERSION,
    seedVersion: 3,
    keyOf: (record) => record.reviewId,
    seed: () => sampleReviews(),
    migrations: REVIEW_MIGRATIONS,
    isRecord: isPersistedReview,
};

/** A review the Ratings fake posts, with the order and customer it came from. */
export interface INewReview {
    /** The restaurant it is about. */
    readonly restaurantId: RestaurantId;
    /** The rated order it came from, never served. */
    readonly orderId: string;
    /** The customer who wrote it, never served. */
    readonly customerId: string;
    /** The customer's first name and last initial; `null` for a customer who has given none. */
    readonly reviewer: ReviewerName | null;
    /** The food stars the customer gave the restaurant. */
    readonly stars: Stars;
    /** The comment, trimmed and not blank. */
    readonly comment: string;
    /** When the customer sent the rating. */
    readonly postedAt: Instant;
}

/** A customer's change to their own review (U221): its new stars and comment. */
export interface IReviewChange {
    /** The customer who asks for it, who must have written the review. */
    readonly customerId: string;
    /** The new food stars. */
    readonly stars: Stars;
    /** The new comment, trimmed and not blank. */
    readonly comment: string;
}

/** A review its customer edited, as now served, with the stars it had before (U221). */
export interface IEditedReview {
    /** The review as now served, marked Edited. */
    readonly review: Review;
    /** The food stars it had before, which the restaurant's rating takes back. */
    readonly previousStars: Stars;
}

/** Why a customer could not change or delete a review: none served, or another's (U221). */
export type ReviewAuthorFailure = typeof ReviewFailure.NotFound | typeof ReviewFailure.NotAuthor;

/** A stored reply as the domain's. */
function replyOf(reply: IPersistedReviewReply | null): ReviewReply | null {
    if (reply === null) {
        return null;
    }
    const repliedAt = fromIsoTime(reply.repliedAt);
    return ReviewReply.create({ text: reply.text, repliedAt });
}

/** A stored writer's name as the domain's, or `null` for none. */
function reviewerOf(record: IPersistedReview): ReviewerName | null {
    const { firstName, lastInitial } = record;
    if (firstName === null || lastInitial === null) {
        return null;
    }
    return ReviewerName.create({ firstName, lastInitial });
}

/** A stored review as the domain's. */
function fromPersisted(record: IPersistedReview): Review {
    const reviewer = reviewerOf(record);
    const id = toReviewId(record.reviewId);
    const restaurantId = toRestaurantId(record.restaurantId);
    const stars = toStars(record.stars);
    const postedAt = fromIsoTime(record.postedAt);
    const editedAt = record.editedAt === null ? null : fromIsoTime(record.editedAt);
    const reply = replyOf(record.reply);
    return Review.create({
        id,
        restaurantId,
        reviewer,
        stars,
        comment: record.comment,
        postedAt,
        editedAt,
        reply,
    });
}

/** Two stored reviews compared, the one posted later first. */
function byNewestFirst(first: IPersistedReview, second: IPersistedReview): number {
    const firstAt = fromIsoTime(first.postedAt);
    const secondAt = fromIsoTime(second.postedAt);
    return secondAt.epochMilliseconds - firstAt.epochMilliseconds;
}

/** A new review as it is stored, under its new ID, not hidden and with no reply. */
function toPersisted(reviewId: ReviewId, review: INewReview): IPersistedReview {
    const postedAt = toIsoTime(review.postedAt);
    return {
        schemaVersion: REVIEW_SCHEMA_VERSION,
        reviewId,
        restaurantId: review.restaurantId,
        orderId: review.orderId,
        customerId: review.customerId,
        firstName: review.reviewer?.firstName ?? null,
        lastInitial: review.reviewer?.lastInitial ?? null,
        stars: review.stars,
        comment: review.comment,
        postedAt,
        editedAt: null,
        reply: null,
        isHidden: false,
    };
}

/**
 * The public reviews in the fake backend (FND-85): the rating comments customers chose to post,
 * which the Ratings fake adds here, as the module graph allows (Ratings uses Restaurants), and the
 * Restaurants fake keeps and serves a page at a time. Standing in for the restaurant and for
 * Ubigo, the developer controls reply to a review and hide an abusive one, which is then no
 * longer served. Through the Ratings fake, a customer edits or deletes their own reviews (U221).
 * It goes away with the fakes: the real backend keeps the reviews.
 */
export class FakeReviews {
    private readonly store: FakeStore<IPersistedReview>;

    constructor(
        backend: IndexedDbFakeBackendData,
        private readonly clock: Clock,
        private readonly random: RandomSource,
    ) {
        this.store = backend.store(REVIEWS_STORE);
    }

    /**
     * Posts a review under a new ID and gives it as served. The Ratings fake calls it once for
     * each comment a customer posts, after its own checks; it does not ask the "fail the next
     * call" switch, which the Ratings fake has already asked.
     */
    async addReview(review: INewReview): Promise<Review> {
        const reviewId = this.random.newId('ReviewId');
        const record = toPersisted(reviewId, review);
        await this.store.put(record);
        return fromPersisted(record);
    }

    /** A review as it is served, or `undefined` when there is none, or Ubigo hid it. */
    async reviewOf(reviewId: ReviewId): Promise<Review | undefined> {
        const record = await this.store.get(reviewId);
        return record === undefined || record.isHidden ? undefined : fromPersisted(record);
    }

    /**
     * One page of a restaurant's reviews still served, newest first, 10 at a time (FND-100,
     * U196); a page before the first is the first, and one after the last is empty. Reviews
     * posted at the same moment keep the order the store gives them.
     */
    async reviewsOf(restaurantId: RestaurantId, pageNumber: Count): Promise<IReviewPage> {
        const records = await this.store.getAll();
        const served = records.filter(
            (record) => record.restaurantId === restaurantId && !record.isHidden,
        );
        const newestFirst = served.toSorted(byNewestFirst);
        const page = Math.max(1, pageNumber);
        const start = (page - 1) * REVIEWS_PAGE_SIZE;
        const items = newestFirst.slice(start, start + REVIEWS_PAGE_SIZE).map(fromPersisted);
        return Object.freeze({
            items: Object.freeze(items),
            pageNumber: toCount(page),
            pageSize: toCount(REVIEWS_PAGE_SIZE),
            totalCount: toCount(served.length),
        });
    }

    /**
     * Developer control: the restaurant replies to a review still served, the reply trimmed and
     * replacing any earlier one, at the clock's time.
     */
    async replyToReview(
        reviewId: ReviewId,
        text: string,
    ): Promise<Result<Review, ReviewControlFailure>> {
        const trimmed = text.trim();
        if (trimmed === '') {
            return fail(ReviewControlFailure.ReplyEmpty);
        }
        const now = this.clock.now();
        const repliedAt = toIsoTime(now);
        const reply: IPersistedReviewReply = { text: trimmed, repliedAt };
        const changed = await this.changeServed(reviewId, (current) => ({ ...current, reply }));
        if (changed === undefined) {
            return fail(ReviewControlFailure.NotFound);
        }
        const replied = fromPersisted(changed);
        return succeed(replied);
    }

    /** Developer control: Ubigo hides an abusive review, which is then no longer served. */
    async hideReview(
        reviewId: ReviewId,
    ): Promise<Result<null, typeof ReviewControlFailure.NotFound>> {
        const changed = await this.changeServed(reviewId, (current) => ({
            ...current,
            isHidden: true,
        }));
        return changed === undefined ? fail(ReviewControlFailure.NotFound) : succeed(null);
    }

    /**
     * Changes the stars and comment of a review still served, for the customer who wrote it, at
     * the clock's time, which marks it Edited; the restaurant's reply stays (U221). In one
     * transaction. The Ratings fake calls it after its own checks.
     */
    async editReview(
        reviewId: ReviewId,
        change: IReviewChange,
    ): Promise<Result<IEditedReview, ReviewAuthorFailure>> {
        const editedAt = this.clock.now();
        let before: IPersistedReview | undefined;
        const after = await this.changeOwn(reviewId, change.customerId, (current) => {
            before = current;
            return {
                ...current,
                stars: change.stars,
                comment: change.comment,
                editedAt: toIsoTime(editedAt),
            };
        });
        if (!after.isOk) {
            return after;
        }
        const written = required(after.value, 'the edited review');
        const was = required(before, 'the review before its edit');
        const review = fromPersisted(written);
        const previousStars = toStars(was.stars);
        return succeed({ review, previousStars });
    }

    /**
     * Deletes a review still served, for the customer who wrote it, with any reply, in one
     * transaction (U221), and gives it as it was served.
     */
    async deleteReview(
        reviewId: ReviewId,
        customerId: string,
    ): Promise<Result<Review, ReviewAuthorFailure>> {
        let before: IPersistedReview | undefined;
        const deleted = await this.changeOwn(reviewId, customerId, (current) => {
            before = current;
            return undefined;
        });
        if (!deleted.isOk) {
            return deleted;
        }
        const was = required(before, 'the deleted review');
        const review = fromPersisted(was);
        return succeed(review);
    }

    /**
     * Changes or deletes, as `change` gives the record or undefined, a review still served whose
     * customer asks for it, in one transaction, and gives what was written; a review that is not
     * served, or is another customer's, is refused and stays as it was.
     */
    private async changeOwn(
        reviewId: ReviewId,
        customerId: string,
        change: (current: IPersistedReview) => IPersistedReview | undefined,
    ): Promise<Result<IPersistedReview | undefined, ReviewAuthorFailure>> {
        let refusal: ReviewAuthorFailure | undefined;
        const written = await this.store.update(reviewId, (current) => {
            if (current === undefined || current.isHidden) {
                refusal = ReviewFailure.NotFound;
                return current;
            }
            if (current.customerId !== customerId) {
                refusal = ReviewFailure.NotAuthor;
                return current;
            }
            return change(current);
        });
        return refusal === undefined ? succeed(written) : fail(refusal);
    }

    /**
     * Changes a review still served, in one transaction, and gives what was written; `undefined`
     * when there is no such review, or it is hidden, and nothing changes.
     */
    private async changeServed(
        reviewId: ReviewId,
        change: (current: IPersistedReview) => IPersistedReview,
    ): Promise<IPersistedReview | undefined> {
        let changed: IPersistedReview | undefined;
        await this.store.update(reviewId, (current) => {
            const isServed = current !== undefined && !current.isHidden;
            changed = isServed ? change(current) : undefined;
            return changed ?? current;
        });
        return changed;
    }
}
