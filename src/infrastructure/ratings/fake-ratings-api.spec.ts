import { afterEach, describe, expect, it } from 'vitest';

import type { IEditReviewRequest } from '../../application-core/ratings/edit-review-request';
import type { IRateOrderRequest } from '../../application-core/ratings/rate-order-request';
import type { ReviewSessionFailure } from '../../application-core/ratings/ratings-api';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { OrderStatus } from '../../domain/orders/order-status';
import { PartStatus } from '../../domain/orders/parts/part-status';
import { toStarScore } from '../../domain/ratings/numbers';
import { RatingFailure } from '../../domain/ratings/rating-failure';
import type { ReviewId } from '../../domain/restaurants/review-id';
import { toReviewId } from '../../domain/restaurants/review-id';
import { ReviewerName } from '../../domain/restaurants/reviewer-name';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { Duration } from '../../domain/system/time/duration';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import { FakeRatingTallies } from '../restaurants/fake-rating-tallies';
import { FakeReviews, REVIEWS_STORE } from '../restaurants/fake-reviews';
import type { IPersistedReview } from '../restaurants/persisted-review';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { SeededRandomSource } from '../system/randomness/seeded-random-source';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { toIsoTime } from '../system/time/iso-time';
import { FakeRatingsApi } from './fake-ratings-api';
import type { IRatedOrder } from './rated-order';
import { checkRateable, checkScores } from './rating-rules';
import { ReviewerNames } from './reviewer-names';
import { SignedInReviewer } from './signed-in-reviewer';
import type { IRatingsFakeParts } from './fake-ratings-api';
import {
    DEMO_SNAPSHOT,
    snapshotOf,
    StubDeliveryPartsApi,
    StubOrderArrangementsApi,
    StubOrdersApi,
} from './stub-orders.testing';

const DEMO_ORDER_ID = DEMO_SNAPSHOT.order.id;
const RESTAURANT_ID = DEMO_SNAPSHOT.order.restaurantId;
const OTHER_RESTAURANT_ID = toRestaurantId('pizzeria-vesa');
const THIRD_RESTAURANT_ID = toRestaurantId('sushi-tirana');
const THREE = toStarScore(3);
const RANDOM_SEED = 7;
const FIVE = toStarScore(5);
const FOUR = toStarScore(4);
const CUSTOMER_ID = DEMO_SNAPSHOT.order.customerId;
const UNKNOWN_ORDER_ID = toOrderId('unknown-order');

/** One restaurant's food stars in a request. */
type RestaurantIdScore = IRateOrderRequest['foodScores'][number];

/** A request to rate the demo order, or another, with five stars for the food. */
const request = (
    orderId = DEMO_ORDER_ID,
    comment: string | null = ' Hot and quick ',
    isPostedAsReview = false,
): IRateOrderRequest => ({
    orderId,
    foodScores: [{ restaurantId: RESTAURANT_ID, score: FIVE }],
    deliveryScore: FOUR,
    comment,
    isPostedAsReview,
});

const DEMO_REQUEST = request();
const PUBLIC_REQUEST = request(DEMO_ORDER_ID, ' Hot and quick ', true);

/** Names for reviews in tests: the demo customer is Demo Customer, unless told to have none. */
class StubReviewerNames extends ReviewerNames {
    private hasName = true;

    /** Gives the demo customer no name from now on. */
    withoutName(): void {
        this.hasName = false;
    }

    nameOf(customerId: string): Promise<ReviewerName | undefined> {
        const isNamed = this.hasName && customerId === CUSTOMER_ID;
        const name = isNamed ? ReviewerName.of('Demo', 'Customer') : undefined;
        return Promise.resolve(name);
    }
}

/** No one signed in, as the Ratings port names it. */
const SESSION_ENDED: ReviewSessionFailure = 'session.ended';

/** The signed-in customer in tests: the demo customer, unless told no one is or another is. */
class StubSignedInReviewer extends SignedInReviewer {
    /** The signed-in customer's ID, or undefined for no one. */
    signedIn: string | undefined = CUSTOMER_ID;

    customerId(): Promise<Result<string, ReviewSessionFailure>> {
        const { signedIn } = this;
        const result = signedIn === undefined ? fail(SESSION_ENDED) : succeed(signedIn);
        return Promise.resolve(result);
    }
}

interface ITestRatings {
    readonly backend: IndexedDbFakeBackendData;
    readonly factory: StorageFactory;
    readonly orders: StubOrdersApi;
    readonly deliveries: StubDeliveryPartsApi;
    readonly arrangements: StubOrderArrangementsApi;
    readonly parts: IRatingsFakeParts;
    readonly tallies: FakeRatingTallies;
    readonly names: StubReviewerNames;
    readonly reviewer: StubSignedInReviewer;
    readonly reviews: FakeReviews;
    readonly clock: ManualClock;
    readonly ratings: FakeRatingsApi;
}

/** The storage a test fake backend is over. */
type StorageFactory = ITestFakeBackend['factory'];

const OPENED: IndexedDbFakeBackendData[] = [];

/** The Ratings fake over a fake backend, with the demo order delivered. */
function testRatings(factory?: StorageFactory): ITestRatings {
    const fake = testFakeBackend(factory);
    OPENED.push(fake.backend);
    const orders = new StubOrdersApi().has(DEMO_SNAPSHOT);
    const tallies = new FakeRatingTallies(fake.backend);
    const clock = new ManualClock();
    const random = new SeededRandomSource(RANDOM_SEED);
    const reviews = new FakeReviews(fake.backend, clock, random);
    const names = new StubReviewerNames();
    const reviewer = new StubSignedInReviewer();
    const deliveries = new StubDeliveryPartsApi(orders);
    const arrangements = new StubOrderArrangementsApi(orders);
    const parts = { orders, deliveries, arrangements, tallies, reviews, names, reviewer, clock };
    const ratings = new FakeRatingsApi(fake.backend, parts);
    const { backend } = fake;
    return {
        backend,
        factory: fake.factory,
        orders,
        deliveries,
        arrangements,
        parts,
        tallies,
        names,
        reviewer,
        reviews,
        clock,
        ratings,
    };
}

/** The reviews the demo order's rating posted, as stored, leaving out any sample reviews. */
async function storedReviews(
    backend: IndexedDbFakeBackendData,
): Promise<readonly IPersistedReview[]> {
    const store = backend.store(REVIEWS_STORE);
    const all = await store.getAll();
    return all.filter((review) => review.orderId === DEMO_ORDER_ID);
}

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe('the rule for rating an order', () => {
    it.each([
        [OrderStatus.AwaitingAcceptance, false],
        [OrderStatus.Preparing, false],
        [OrderStatus.OnTheWay, false],
        [OrderStatus.Declined, false],
        [OrderStatus.Cancelled, false],
        [OrderStatus.Delivered, true],
    ])('allows an order %s to be rated: %s', (status, isExpected) => {
        const result = checkRateable(status, false);

        expect(result.isOk).toBe(isExpected);
    });

    it('allows a delivered order to be rated only once', () => {
        const result = checkRateable(OrderStatus.Delivered, true);

        expect(result).toEqual({ isOk: false, code: RatingFailure.AlreadyRated });
    });
});

describe('the Ratings fake', () => {
    it('rates a delivered order, keeping the comment trimmed', async () => {
        const { ratings, clock } = testRatings();

        const result = await ratings.rateOrder(DEMO_REQUEST);

        const now = clock.now();
        expect(result).toMatchObject({
            isOk: true,
            value: {
                orderId: DEMO_ORDER_ID,
                deliveryScore: 4,
                comment: 'Hot and quick',
                isCommentPublic: false,
                ratedAt: now,
            },
        });
        const scores = result.isOk ? result.value.foodScores.toJS() : {};
        expect(scores).toEqual({ [RESTAURANT_ID]: 5 });
    });

    it("adds the food score to the restaurant's tally", async () => {
        const { ratings, tallies } = testRatings();

        await ratings.rateOrder(DEMO_REQUEST);

        const tally = await tallies.tallyOf(RESTAURANT_ID);
        expect(tally.added).toMatchObject({ ratingCount: 1, starSum: 5 });
    });

    it.each([
        OrderStatus.AwaitingAcceptance,
        OrderStatus.Preparing,
        OrderStatus.OnTheWay,
        OrderStatus.Declined,
        OrderStatus.Cancelled,
    ])('refuses an order %s, adding nothing to the tally', async (status) => {
        const { ratings, orders, tallies } = testRatings();
        const snapshot = snapshotOf('order-2', status);
        orders.has(snapshot);
        const rating = request(snapshot.order.id);

        const result = await ratings.rateOrder(rating);

        const tally = await tallies.tallyOf(RESTAURANT_ID);
        expect(result).toEqual({ isOk: false, code: RatingFailure.NotDelivered });
        expect(tally.added.ratingCount).toBe(0);
    });

    it('rates an order only once, counting its food score once', async () => {
        const { ratings, tallies } = testRatings();
        await ratings.rateOrder(DEMO_REQUEST);

        const again = await ratings.rateOrder(DEMO_REQUEST);

        const tally = await tallies.tallyOf(RESTAURANT_ID);
        expect(again).toEqual({ isOk: false, code: RatingFailure.AlreadyRated });
        expect(tally.added.ratingCount).toBe(1);
    });

    it('rates an order once when the same rating is sent twice at once', async () => {
        const { ratings, tallies } = testRatings();

        const first = ratings.rateOrder(DEMO_REQUEST);
        const second = ratings.rateOrder(DEMO_REQUEST);
        const results = await Promise.all([first, second]);

        const tally = await tallies.tallyOf(RESTAURANT_ID);
        const accepted = results.filter((result) => result.isOk);
        expect(accepted).toHaveLength(1);
        expect(tally.added.ratingCount).toBe(1);
    });

    it('refuses a comment over 500 characters, keeping nothing', async () => {
        const { ratings } = testRatings();
        const long = 'x'.repeat(501);
        const tooLong = request(DEMO_ORDER_ID, long);

        const result = await ratings.rateOrder(tooLong);

        const kept = await ratings.ratingOf(DEMO_ORDER_ID);
        expect(result).toEqual({ isOk: false, code: RatingFailure.CommentTooLong });
        expect(kept).toEqual({ isOk: true, value: undefined });
    });

    it.each(['order.notFound', 'session.ended'] as const)(
        'fails as reading the order does: %s',
        async (code) => {
            const { ratings, orders } = testRatings();
            orders.failsFor(UNKNOWN_ORDER_ID, code);
            const unknown = request(UNKNOWN_ORDER_ID);

            const rated = await ratings.rateOrder(unknown);
            const read = await ratings.ratingOf(UNKNOWN_ORDER_ID);

            expect(rated).toEqual({ isOk: false, code });
            expect(read).toEqual({ isOk: false, code });
        },
    );

    it('fails the next call when Demo says so, then answers again', async () => {
        const { ratings, backend } = testRatings();
        backend.failNextCall();

        const failed = await ratings.rateOrder(DEMO_REQUEST);
        const answered = await ratings.rateOrder(DEMO_REQUEST);

        expect(failed).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(answered.isOk).toBe(true);
    });

    it('fails reading a rating when Demo says so', async () => {
        const { ratings, backend } = testRatings();
        backend.failNextCall();

        const failed = await ratings.ratingOf(DEMO_ORDER_ID);

        expect(failed).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });

    it('reads no rating for an order not rated yet', async () => {
        const { ratings } = testRatings();

        const read = await ratings.ratingOf(DEMO_ORDER_ID);

        expect(read).toEqual({ isOk: true, value: undefined });
    });

    it('keeps the rating, and the tally, across a restart', async () => {
        const first = testRatings();
        const sent = await first.ratings.rateOrder(DEMO_REQUEST);
        await first.backend.close();

        const second = testRatings(first.factory);
        const read = await second.ratings.ratingOf(DEMO_ORDER_ID);
        const tally = await second.tallies.tallyOf(RESTAURANT_ID);

        expect(read).toEqual(sent);
        expect(tally.added.ratingCount).toBe(1);
    });

    it('forgets every rating at a reset', async () => {
        const { ratings, backend } = testRatings();
        await ratings.rateOrder(DEMO_REQUEST);

        await backend.reset();

        const read = await ratings.ratingOf(DEMO_ORDER_ID);
        expect(read).toEqual({ isOk: true, value: undefined });
    });

    it("removes a deleted customer's ratings, and only theirs", async () => {
        const { ratings } = testRatings();
        await ratings.rateOrder(DEMO_REQUEST);

        await ratings.eraseCustomer('someone-else');
        const kept = await ratings.ratingOf(DEMO_ORDER_ID);
        await ratings.eraseCustomer(CUSTOMER_ID);
        const erased = await ratings.ratingOf(DEMO_ORDER_ID);

        expect(kept).toMatchObject({ isOk: true, value: { orderId: DEMO_ORDER_ID } });
        expect(erased).toEqual({ isOk: true, value: undefined });
    });
});

describe('the rule for the scores of a rating', () => {
    const delivered: IRatedOrder = { restaurantIds: [RESTAURANT_ID], isPickup: false };
    const combined: IRatedOrder = {
        restaurantIds: [RESTAURANT_ID, OTHER_RESTAURANT_ID],
        isPickup: false,
    };
    const pickup: IRatedOrder = { restaurantIds: [RESTAURANT_ID], isPickup: true };
    const kodra = { restaurantId: RESTAURANT_ID, score: FIVE };
    const vesa = { restaurantId: OTHER_RESTAURANT_ID, score: FOUR };

    it.each<[string, IRatedOrder, readonly (typeof kodra)[], boolean]>([
        ['one restaurant scored', delivered, [kodra], true],
        ['each restaurant of a combined delivery scored', combined, [vesa, kodra], true],
        ['no food score', delivered, [], false],
        ['a restaurant of a combined delivery left out', combined, [kodra], false],
        ['a restaurant the order is not from', delivered, [vesa], false],
        ['a restaurant scored twice', delivered, [kodra, kodra], false],
        ['a restaurant scored twice instead of another', combined, [kodra, kodra], false],
    ])('takes %s: %s', (_case, order, foodScores, isExpected) => {
        const result = checkScores(order, foodScores, FOUR);

        const expected = isExpected
            ? { isOk: true, value: null }
            : { isOk: false, code: RatingFailure.RestaurantsMismatch };
        expect(result).toEqual(expected);
    });

    it('needs delivery stars for a delivered order', () => {
        const result = checkScores(delivered, [kodra], null);

        expect(result).toEqual({ isOk: false, code: RatingFailure.DeliveryScoreMissing });
    });

    it('takes no delivery stars for a pickup order, which rates the food only', () => {
        const refused = checkScores(pickup, [kodra], FOUR);
        const taken = checkScores(pickup, [kodra], null);

        expect(refused).toEqual({ isOk: false, code: RatingFailure.DeliveryScoreNotAllowed });
        expect(taken.isOk).toBe(true);
    });
});

describe("the Ratings fake's checks of the scores", () => {
    it('refuses food stars for another restaurant, keeping nothing', async () => {
        const { ratings, tallies } = testRatings();
        const wrong: IRateOrderRequest = {
            ...DEMO_REQUEST,
            foodScores: [{ restaurantId: OTHER_RESTAURANT_ID, score: FIVE }],
        };

        const result = await ratings.rateOrder(wrong);

        const kept = await ratings.ratingOf(DEMO_ORDER_ID);
        const tally = await tallies.tallyOf(OTHER_RESTAURANT_ID);
        expect(result).toEqual({ isOk: false, code: RatingFailure.RestaurantsMismatch });
        expect(kept).toEqual({ isOk: true, value: undefined });
        expect(tally.added.ratingCount).toBe(0);
    });

    it('refuses a delivered order rated with no delivery stars', async () => {
        const { ratings } = testRatings();
        const missing: IRateOrderRequest = { ...DEMO_REQUEST, deliveryScore: null };

        const result = await ratings.rateOrder(missing);

        expect(result).toEqual({ isOk: false, code: RatingFailure.DeliveryScoreMissing });
    });
});

describe('posting a comment as a public review', () => {
    it('posts it with the first name and last initial, the date and the stars', async () => {
        const { ratings, backend, clock } = testRatings();

        const result = await ratings.rateOrder(PUBLIC_REQUEST);

        const stored = await storedReviews(backend);
        const now = clock.now();
        const postedAt = toIsoTime(now);
        expect(result).toMatchObject({ isOk: true, value: { isCommentPublic: true } });
        expect(stored).toEqual([
            expect.objectContaining({
                restaurantId: RESTAURANT_ID,
                orderId: DEMO_ORDER_ID,
                customerId: CUSTOMER_ID,
                firstName: 'Demo',
                lastInitial: 'C',
                stars: 5,
                comment: 'Hot and quick',
                postedAt,
                isHidden: false,
                reply: null,
            }),
        ]);
    });

    it('keeps the comment private when the switch is off', async () => {
        const { ratings, backend } = testRatings();

        const result = await ratings.rateOrder(DEMO_REQUEST);

        const stored = await storedReviews(backend);
        expect(result).toMatchObject({ isOk: true, value: { isCommentPublic: false } });
        expect(stored).toEqual([]);
    });

    it('posts nothing when there is no comment', async () => {
        const { ratings, backend } = testRatings();
        const silent = request(DEMO_ORDER_ID, '  ', true);

        const result = await ratings.rateOrder(silent);

        const stored = await storedReviews(backend);
        expect(result).toMatchObject({
            isOk: true,
            value: { comment: null, isCommentPublic: false },
        });
        expect(stored).toEqual([]);
    });

    it('posts it with no name for a customer who has given none, shown as Ubigo customer', async () => {
        const { ratings, names, backend } = testRatings();
        names.withoutName();

        const result = await ratings.rateOrder(PUBLIC_REQUEST);

        const stored = await storedReviews(backend);
        expect(result).toMatchObject({ isOk: true, value: { isCommentPublic: true } });
        expect(stored).toEqual([
            expect.objectContaining({
                restaurantId: RESTAURANT_ID,
                firstName: null,
                lastInitial: null,
                comment: 'Hot and quick',
            }),
        ]);
    });

    it("posts a combined delivery's one comment on each restaurant, with its own stars", async () => {
        const { ratings, deliveries, backend } = testRatings();
        deliveries.hasParts(DEMO_ORDER_ID, [
            { restaurantId: RESTAURANT_ID, status: PartStatus.PickedUp },
            { restaurantId: OTHER_RESTAURANT_ID, status: PartStatus.PickedUp },
        ]);
        const combined: IRateOrderRequest = {
            ...PUBLIC_REQUEST,
            foodScores: [
                { restaurantId: RESTAURANT_ID, score: FIVE },
                { restaurantId: OTHER_RESTAURANT_ID, score: THREE },
            ],
        };

        const result = await ratings.rateOrder(combined);

        const stored = await storedReviews(backend);
        const posted = stored
            .map(({ restaurantId, stars, firstName, lastInitial, comment }) => ({
                restaurantId,
                stars,
                reviewer: `${firstName} ${lastInitial}.`,
                comment,
            }))
            .toSorted((first, second) => first.restaurantId.localeCompare(second.restaurantId));
        const each = { reviewer: 'Demo C.', comment: 'Hot and quick' };
        expect(result).toMatchObject({ isOk: true, value: { isCommentPublic: true } });
        expect(posted).toEqual([
            { ...each, restaurantId: RESTAURANT_ID, stars: 5 },
            { ...each, restaurantId: OTHER_RESTAURANT_ID, stars: 3 },
        ]);
    });

    it('posts nothing when the rating is refused', async () => {
        const { ratings, backend } = testRatings();
        await ratings.rateOrder(PUBLIC_REQUEST);

        const again = await ratings.rateOrder(PUBLIC_REQUEST);

        const stored = await storedReviews(backend);
        expect(again).toEqual({ isOk: false, code: RatingFailure.AlreadyRated });
        expect(stored).toHaveLength(1);
    });
});

describe('rating a combined delivery', () => {
    /** The demo order as a delivery from three restaurants, the third's part declined. */
    function combinedRatings(): ITestRatings {
        const test = testRatings();
        test.deliveries.hasParts(DEMO_ORDER_ID, [
            { restaurantId: RESTAURANT_ID, status: PartStatus.PickedUp },
            { restaurantId: OTHER_RESTAURANT_ID, status: PartStatus.PickedUp },
            { restaurantId: THIRD_RESTAURANT_ID, status: PartStatus.Declined },
        ]);
        return test;
    }

    const goneAhead: IRateOrderRequest = {
        ...DEMO_REQUEST,
        foodScores: [
            { restaurantId: OTHER_RESTAURANT_ID, score: THREE },
            { restaurantId: RESTAURANT_ID, score: FIVE },
        ],
    };

    it('gives food stars to each restaurant whose part went ahead, and one delivery score', async () => {
        const { ratings } = combinedRatings();

        const result = await ratings.rateOrder(goneAhead);

        const scores = result.isOk ? result.value.foodScores.toJS() : {};
        expect(result).toMatchObject({ isOk: true, value: { deliveryScore: 4 } });
        expect(scores).toEqual({ [RESTAURANT_ID]: 5, [OTHER_RESTAURANT_ID]: 3 });
    });

    it("keeps the food stars in the order's order", async () => {
        const { ratings } = combinedRatings();

        const result = await ratings.rateOrder(goneAhead);

        const restaurantIds = result.isOk ? result.value.foodScores.keySeq().toArray() : [];
        expect(restaurantIds).toEqual([RESTAURANT_ID, OTHER_RESTAURANT_ID]);
    });

    it("adds each restaurant's food stars to its own tally", async () => {
        const { ratings, tallies } = combinedRatings();

        await ratings.rateOrder(goneAhead);

        const kodra = await tallies.tallyOf(RESTAURANT_ID);
        const vesa = await tallies.tallyOf(OTHER_RESTAURANT_ID);
        const declined = await tallies.tallyOf(THIRD_RESTAURANT_ID);
        expect(kodra.added).toMatchObject({ ratingCount: 1, starSum: 5 });
        expect(vesa.added).toMatchObject({ ratingCount: 1, starSum: 3 });
        expect(declined.added.ratingCount).toBe(0);
    });

    it.each<[string, readonly RestaurantIdScore[]]>([
        ['a restaurant left out', [{ restaurantId: RESTAURANT_ID, score: FIVE }]],
        [
            'stars for the declined part',
            [
                { restaurantId: RESTAURANT_ID, score: FIVE },
                { restaurantId: OTHER_RESTAURANT_ID, score: THREE },
                { restaurantId: THIRD_RESTAURANT_ID, score: FOUR },
            ],
        ],
    ])('refuses %s, keeping nothing', async (_case, foodScores) => {
        const { ratings } = combinedRatings();
        const wrong: IRateOrderRequest = { ...DEMO_REQUEST, foodScores };

        const result = await ratings.rateOrder(wrong);

        const kept = await ratings.ratingOf(DEMO_ORDER_ID);
        expect(result).toEqual({ isOk: false, code: RatingFailure.RestaurantsMismatch });
        expect(kept).toEqual({ isOk: true, value: undefined });
    });
});

describe("rating a delivery with Ubigo's products (U217, U228)", () => {
    const ubigoStore = toRestaurantId('ubigo-store');

    /** The demo order with Ubigo's products from a warehouse beside its restaurant's part. */
    function withProducts(): ITestRatings {
        const test = testRatings();
        test.deliveries.hasParts(DEMO_ORDER_ID, [
            { restaurantId: RESTAURANT_ID, status: PartStatus.PickedUp },
            { restaurantId: ubigoStore, status: null },
        ]);
        return test;
    }

    it('rates the restaurant only, the products having no food stars', async () => {
        const { ratings, tallies } = withProducts();

        const result = await ratings.rateOrder(DEMO_REQUEST);

        const ubigo = await tallies.tallyOf(ubigoStore);
        expect(result.isOk).toBe(true);
        expect(ubigo.added.ratingCount).toBe(0);
    });

    it("refuses food stars for Ubigo's products, keeping nothing", async () => {
        const { ratings } = withProducts();
        const foodScores = [...DEMO_REQUEST.foodScores, { restaurantId: ubigoStore, score: FIVE }];

        const result = await ratings.rateOrder({ ...DEMO_REQUEST, foodScores });

        const kept = await ratings.ratingOf(DEMO_ORDER_ID);
        expect(result).toEqual({ isOk: false, code: RatingFailure.RestaurantsMismatch });
        expect(kept).toEqual({ isOk: true, value: undefined });
    });
});

describe('rating a pickup order', () => {
    const foodOnly: IRateOrderRequest = { ...DEMO_REQUEST, deliveryScore: null };

    it('rates the food only, with no delivery stars', async () => {
        const { ratings, arrangements, tallies } = testRatings();
        arrangements.pickedUp(DEMO_ORDER_ID);

        const result = await ratings.rateOrder(foodOnly);

        const tally = await tallies.tallyOf(RESTAURANT_ID);
        expect(result).toMatchObject({ isOk: true, value: { deliveryScore: null } });
        expect(tally.added).toMatchObject({ ratingCount: 1, starSum: 5 });
    });

    it('refuses delivery stars, keeping nothing', async () => {
        const { ratings, arrangements } = testRatings();
        arrangements.pickedUp(DEMO_ORDER_ID);

        const result = await ratings.rateOrder(DEMO_REQUEST);

        const kept = await ratings.ratingOf(DEMO_ORDER_ID);
        expect(result).toEqual({ isOk: false, code: RatingFailure.DeliveryScoreNotAllowed });
        expect(kept).toEqual({ isOk: true, value: undefined });
    });
});

describe("the Ratings fake's reading of the order's parts and arrangements", () => {
    it.each<[string, keyof Pick<IRatingsFakeParts, 'deliveries' | 'arrangements'>]>([
        ['its parts', 'deliveries'],
        ['its arrangements', 'arrangements'],
    ])('fails as reading the order does when %s cannot be read', async (_case, which) => {
        const { backend, parts } = testRatings();
        const elsewhere = new StubOrdersApi();
        const unreadable = {
            deliveries: new StubDeliveryPartsApi(elsewhere),
            arrangements: new StubOrderArrangementsApi(elsewhere),
        };
        const ratings = new FakeRatingsApi(backend, { ...parts, [which]: unreadable[which] });

        const result = await ratings.rateOrder(DEMO_REQUEST);

        expect(result).toEqual({ isOk: false, code: 'order.notFound' });
    });
});

describe("a customer's changes to their own public review (U221)", () => {
    const two = toStarScore(2);
    const kafeDrita = toRestaurantId('kafe-drita');

    /** The demo order rated with five stars and its comment posted; the review's ID. */
    async function posted(test: ITestRatings): Promise<ReviewId> {
        await test.ratings.rateOrder(PUBLIC_REQUEST);
        const [review] = await storedReviews(test.backend);
        return toReviewId(review!.reviewId);
    }

    /** A request to edit a review with two stars and a new comment. */
    const editOf = (reviewId: ReviewId, comment = ' Cold this time '): IEditReviewRequest => ({
        reviewId,
        stars: two,
        comment,
    });

    it('edits the stars and comment, marking it Edited and keeping the reply', async () => {
        const test = testRatings();
        const reviewId = await posted(test);
        await test.reviews.replyToReview(reviewId, 'Thank you!');
        const aDayLater = Duration.ofMinutes(24 * 60);
        test.clock.advanceBy(aDayLater);
        const edit = editOf(reviewId);

        const result = await test.ratings.editReview(edit);

        const now = test.clock.now();
        expect(result).toMatchObject({
            isOk: true,
            value: {
                stars: 2,
                comment: 'Cold this time',
                editedAt: now,
                reply: { text: 'Thank you!' },
            },
        });
    });

    it("moves the restaurant's tally from the old stars to the new", async () => {
        const test = testRatings();
        const reviewId = await posted(test);
        const edit = editOf(reviewId);

        await test.ratings.editReview(edit);

        const changes = await test.tallies.tallyOf(RESTAURANT_ID);
        expect(changes.added).toMatchObject({ ratingCount: 2, starSum: 7 });
        expect(changes.withdrawn).toMatchObject({ ratingCount: 1, starSum: 5 });
    });

    it('deletes it with its reply, taking its stars out of the tally', async () => {
        const test = testRatings();
        const reviewId = await posted(test);

        const result = await test.ratings.deleteReview(reviewId);

        const served = await test.reviews.reviewOf(reviewId);
        const changes = await test.tallies.tallyOf(RESTAURANT_ID);
        expect(result).toEqual({ isOk: true, value: null });
        expect(served).toBeUndefined();
        expect(changes.withdrawn).toMatchObject({ ratingCount: 1, starSum: 5 });
    });

    it("lets the demo customer edit a sample review, out of the seeded rating's", async () => {
        const test = testRatings();
        const sample = toReviewId('sample-review-drita-1');
        const edit = editOf(sample);

        const result = await test.ratings.editReview(edit);

        const changes = await test.tallies.tallyOf(kafeDrita);
        expect(result.isOk).toBe(true);
        expect(changes.added).toMatchObject({ ratingCount: 1, starSum: 2 });
        expect(changes.withdrawn).toMatchObject({ ratingCount: 1, starSum: 5 });
    });

    it.each<[string, string, string]>([
        ['another customer’s review', 'sample-review-vesa-1', 'review.notAuthor'],
        ['an unknown review', 'no-such-review', 'review.notFound'],
    ])('refuses to edit or delete %s, changing nothing', async (_case, id, code) => {
        const test = testRatings();
        const reviewId = toReviewId(id);
        const edit = editOf(reviewId);

        const edited = await test.ratings.editReview(edit);
        const deleted = await test.ratings.deleteReview(reviewId);

        const all = await test.tallies.allTallies();
        expect(edited).toEqual({ isOk: false, code });
        expect(deleted).toEqual({ isOk: false, code });
        expect(all.size).toBe(0);
    });

    it('refuses a review Ubigo hid as not found', async () => {
        const test = testRatings();
        const reviewId = await posted(test);
        await test.reviews.hideReview(reviewId);

        const result = await test.ratings.deleteReview(reviewId);

        expect(result).toEqual({ isOk: false, code: 'review.notFound' });
    });

    it.each<[string, string, string]>([
        ['a blank comment', '   ', 'review.commentEmpty'],
        ['a comment over 500 characters', 'a'.repeat(501), RatingFailure.CommentTooLong],
    ])('refuses %s, keeping the review', async (_case, comment, code) => {
        const test = testRatings();
        const reviewId = await posted(test);
        const edit = editOf(reviewId, comment);

        const result = await test.ratings.editReview(edit);

        const served = await test.reviews.reviewOf(reviewId);
        expect(result).toEqual({ isOk: false, code });
        expect(served).toMatchObject({ stars: 5, comment: 'Hot and quick', editedAt: null });
    });

    it('refuses when no one is signed in', async () => {
        const test = testRatings();
        const reviewId = await posted(test);
        test.reviewer.signedIn = undefined;
        const edit = editOf(reviewId);

        const edited = await test.ratings.editReview(edit);
        const deleted = await test.ratings.deleteReview(reviewId);

        expect(edited).toEqual({ isOk: false, code: 'session.ended' });
        expect(deleted).toEqual({ isOk: false, code: 'session.ended' });
    });

    it('honours "fail the next call"', async () => {
        const test = testRatings();
        const reviewId = await posted(test);
        const edit = editOf(reviewId);

        test.backend.failNextCall();
        const edited = await test.ratings.editReview(edit);
        test.backend.failNextCall();
        const deleted = await test.ratings.deleteReview(reviewId);

        expect(edited).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(deleted).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});
