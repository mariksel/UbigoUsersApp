import { afterEach, describe, expect, it } from 'vitest';

import type { IRateOrderRequest } from '../../application-core/ratings/rate-order-request';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { OrderStatus } from '../../domain/orders/order-status';
import { toStarScore } from '../../domain/ratings/numbers';
import { RatingFailure } from '../../domain/ratings/rating-failure';
import { toOrderId } from '../../domain/system/ids/order-id';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { FakeRatingTallies } from '../restaurants/fake-rating-tallies';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { FakeRatingsApi } from './fake-ratings-api';
import { checkRateable } from './rating-rules';
import { DEMO_SNAPSHOT, snapshotOf, StubOrdersApi } from './stub-orders.testing';

const DEMO_ORDER_ID = DEMO_SNAPSHOT.order.id;
const RESTAURANT_ID = DEMO_SNAPSHOT.order.restaurantId;
const FIVE = toStarScore(5);
const FOUR = toStarScore(4);
const CUSTOMER_ID = DEMO_SNAPSHOT.order.customerId;
const UNKNOWN_ORDER_ID = toOrderId('unknown-order');

/** A request to rate the demo order, or another, with five stars for the food. */
const request = (
    orderId = DEMO_ORDER_ID,
    comment: string | null = ' Hot and quick ',
): IRateOrderRequest => ({ orderId, foodScore: FIVE, deliveryScore: FOUR, comment });

const DEMO_REQUEST = request();

interface ITestRatings {
    readonly backend: IndexedDbFakeBackendData;
    readonly factory: StorageFactory;
    readonly orders: StubOrdersApi;
    readonly tallies: FakeRatingTallies;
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
    const ratings = new FakeRatingsApi(fake.backend, orders, tallies, clock);
    return { backend: fake.backend, factory: fake.factory, orders, tallies, clock, ratings };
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
                restaurantId: RESTAURANT_ID,
                foodScore: 5,
                deliveryScore: 4,
                comment: 'Hot and quick',
                ratedAt: now,
            },
        });
    });

    it("adds the food score to the restaurant's tally", async () => {
        const { ratings, tallies } = testRatings();

        await ratings.rateOrder(DEMO_REQUEST);

        const tally = await tallies.tallyOf(RESTAURANT_ID);
        expect(tally).toMatchObject({ ratingCount: 1, starSum: 5 });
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
        expect(tally.ratingCount).toBe(0);
    });

    it('rates an order only once, counting its food score once', async () => {
        const { ratings, tallies } = testRatings();
        await ratings.rateOrder(DEMO_REQUEST);

        const again = await ratings.rateOrder(DEMO_REQUEST);

        const tally = await tallies.tallyOf(RESTAURANT_ID);
        expect(again).toEqual({ isOk: false, code: RatingFailure.AlreadyRated });
        expect(tally.ratingCount).toBe(1);
    });

    it('rates an order once when the same rating is sent twice at once', async () => {
        const { ratings, tallies } = testRatings();

        const first = ratings.rateOrder(DEMO_REQUEST);
        const second = ratings.rateOrder(DEMO_REQUEST);
        const results = await Promise.all([first, second]);

        const tally = await tallies.tallyOf(RESTAURANT_ID);
        const accepted = results.filter((result) => result.isOk);
        expect(accepted).toHaveLength(1);
        expect(tally.ratingCount).toBe(1);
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
        expect(tally.ratingCount).toBe(1);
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
