import { afterEach, describe, expect, it } from 'vitest';

import {
    MANUAL_CLOCK_START,
    ManualClock,
} from '../../application-core/system/time/manual-clock.testing';
import { toStars } from '../../domain/restaurants/numbers';
import type { Review } from '../../domain/restaurants/review';
import { toReviewId } from '../../domain/restaurants/review-id';
import { ReviewerName } from '../../domain/restaurants/reviewer-name';
import { toCount } from '../../domain/system/math/math';
import { Duration } from '../../domain/system/time/duration';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { upgradedRecord } from '../system/fake-backend/record-upgrade';
import { SeededRandomSource } from '../system/randomness/seeded-random-source';
import type { INewReview } from './fake-reviews';
import { FakeReviews, REVIEWS_PAGE_SIZE, REVIEWS_STORE } from './fake-reviews';
import { isPersistedReview } from './persisted-review';
import { ReviewControlFailure } from './review-control-failure';
import { ReviewFailure } from '../../domain/restaurants/review-failure';
import { SampleRestaurantId } from './sample-restaurants';

const NEW_REVIEW: INewReview = {
    restaurantId: SampleRestaurantId.KodraBurgerCo,
    orderId: 'demo-order-1',
    customerId: 'demo-customer',
    reviewer: ReviewerName.create({ firstName: 'Demo', lastInitial: 'C' }),
    stars: toStars(5),
    comment: 'Hot and quick',
    postedAt: MANUAL_CLOCK_START,
};
const UNKNOWN = toReviewId('no-such-review');
const RANDOM_SEED = 7;

/** The reviews fake, its clock and its fake backend, for one test. */
interface IFixture {
    readonly reviews: FakeReviews;
    readonly clock: ManualClock;
    readonly test: ITestFakeBackend;
}

let opened: ITestFakeBackend[] = [];

/** The reviews fake over fresh storage, or the storage given, closed after the test. */
function fixture(factory?: IDBFactory): IFixture {
    const test = testFakeBackend(factory);
    opened = [...opened, test];
    const clock = new ManualClock();
    const random = new SeededRandomSource(RANDOM_SEED);
    const reviews = new FakeReviews(test.backend, clock, random);
    return { reviews, clock, test };
}

afterEach(async () => {
    const closing = opened.map(({ backend }) => backend.close());
    opened = [];
    await Promise.all(closing);
});

/** The comments of a page's reviews, in its order. */
const commentsOf = (items: readonly Review[]): readonly string[] =>
    items.map(({ comment }) => comment);

/** Posts reviews of the demo restaurant, a minute apart, commented "1", "2" and so on. */
async function postMinuteApart(
    reviews: FakeReviews,
    clock: ManualClock,
    count: number,
): Promise<readonly Review[]> {
    let posted: readonly Review[] = [];
    const aMinute = Duration.ofMinutes(1);
    for (let index = 1; index <= count; index += 1) {
        const postedAt = clock.now();
        const review = await reviews.addReview({ ...NEW_REVIEW, comment: `${index}`, postedAt });
        posted = [...posted, review];
        clock.advanceBy(aMinute);
    }
    return posted;
}

describe('the public reviews', () => {
    it('post a review under a new ID, served as it was sent', async () => {
        const { reviews } = fixture();

        const posted = await reviews.addReview(NEW_REVIEW);

        const served = await reviews.reviewOf(posted.id);
        expect(posted).toMatchObject({
            restaurantId: NEW_REVIEW.restaurantId,
            reviewer: { firstName: 'Demo', lastInitial: 'C' },
            stars: 5,
            comment: 'Hot and quick',
            postedAt: MANUAL_CLOCK_START,
            reply: null,
        });
        expect(served).toEqual(posted);
    });

    it('post a review with no name for a customer who has given none', async () => {
        const { reviews } = fixture();

        const posted = await reviews.addReview({ ...NEW_REVIEW, reviewer: null });

        const served = await reviews.reviewOf(posted.id);
        expect(posted.reviewer).toBeNull();
        expect(served).toEqual(posted);
    });

    it('serve no review for an unknown ID', async () => {
        const { reviews } = fixture();

        const served = await reviews.reviewOf(UNKNOWN);

        expect(served).toBeUndefined();
    });

    it("keep the restaurant's reply, trimmed, at the clock's time", async () => {
        const { reviews, clock } = fixture();
        const posted = await reviews.addReview(NEW_REVIEW);
        const anHour = Duration.ofMinutes(60);
        clock.advanceBy(anHour);

        const replied = await reviews.replyToReview(posted.id, '  Thank you, see you soon!  ');

        const served = await reviews.reviewOf(posted.id);
        const now = clock.now();
        expect(replied).toMatchObject({
            isOk: true,
            value: { reply: { text: 'Thank you, see you soon!', repliedAt: now } },
        });
        const text = served?.reply?.text;
        expect(text).toBe('Thank you, see you soon!');
    });

    it('replace an earlier reply with a new one', async () => {
        const { reviews } = fixture();
        const posted = await reviews.addReview(NEW_REVIEW);
        await reviews.replyToReview(posted.id, 'Thanks');

        await reviews.replyToReview(posted.id, 'Thank you again');

        const served = await reviews.reviewOf(posted.id);
        const text = served?.reply?.text;
        expect(text).toBe('Thank you again');
    });

    it.each<[string, string, ReviewControlFailure]>([
        ['an empty reply', '   ', ReviewControlFailure.ReplyEmpty],
        ['a reply to no review', 'Thanks', ReviewControlFailure.NotFound],
    ])('refuse %s', async (_case, text, code) => {
        const { reviews } = fixture();

        const replied = await reviews.replyToReview(UNKNOWN, text);

        expect(replied).toEqual({ isOk: false, code });
    });

    it('no longer serve a review Ubigo hid, nor take a reply to it', async () => {
        const { reviews } = fixture();
        const posted = await reviews.addReview(NEW_REVIEW);

        const hidden = await reviews.hideReview(posted.id);

        const served = await reviews.reviewOf(posted.id);
        const replied = await reviews.replyToReview(posted.id, 'Thanks');
        const hiddenAgain = await reviews.hideReview(posted.id);
        expect(hidden).toEqual({ isOk: true, value: null });
        expect(served).toBeUndefined();
        expect(replied).toEqual({ isOk: false, code: ReviewControlFailure.NotFound });
        expect(hiddenAgain).toEqual({ isOk: false, code: ReviewControlFailure.NotFound });
    });

    it('survive reloading the app, and go on a reset', async () => {
        const first = fixture();
        const posted = await first.reviews.addReview(NEW_REVIEW);
        await first.test.backend.close();
        const second = fixture(first.test.factory);

        const kept = await second.reviews.reviewOf(posted.id);
        await second.test.backend.reset();
        const afterReset = await second.reviews.reviewOf(posted.id);

        expect(kept).toEqual(posted);
        expect(afterReset).toBeUndefined();
    });
});

describe("a customer's own review (U221)", () => {
    const change = { customerId: 'demo-customer', stars: toStars(3), comment: 'Better next time' };

    it("is edited at the clock's time, keeping its reply and giving its old stars", async () => {
        const { reviews, clock } = fixture();
        const review = await reviews.addReview(NEW_REVIEW);
        await reviews.replyToReview(review.id, 'Thanks!');
        const tenMinutes = Duration.ofMinutes(10);
        clock.advanceBy(tenMinutes);

        const result = await reviews.editReview(review.id, change);

        const served = await reviews.reviewOf(review.id);
        const now = clock.now();
        expect(result).toMatchObject({ isOk: true, value: { previousStars: 5 } });
        expect(served).toMatchObject({
            stars: 3,
            comment: 'Better next time',
            postedAt: MANUAL_CLOCK_START,
            editedAt: now,
            reply: { text: 'Thanks!' },
        });
    });

    it('is deleted with its reply, given as it was', async () => {
        const { reviews } = fixture();
        const review = await reviews.addReview(NEW_REVIEW);

        const result = await reviews.deleteReview(review.id, 'demo-customer');

        const served = await reviews.reviewOf(review.id);
        expect(result).toMatchObject({ isOk: true, value: { id: review.id, stars: 5 } });
        expect(served).toBeUndefined();
    });

    it("refuses another customer's review, keeping it", async () => {
        const { reviews } = fixture();
        const review = await reviews.addReview(NEW_REVIEW);
        const other = { ...change, customerId: 'someone-else' };

        const edited = await reviews.editReview(review.id, other);
        const deleted = await reviews.deleteReview(review.id, 'someone-else');

        const served = await reviews.reviewOf(review.id);
        expect(edited).toEqual({ isOk: false, code: ReviewFailure.NotAuthor });
        expect(deleted).toEqual({ isOk: false, code: ReviewFailure.NotAuthor });
        expect(served).toEqual(review);
    });

    it('refuses an unknown or hidden review as not found', async () => {
        const { reviews } = fixture();
        const review = await reviews.addReview(NEW_REVIEW);
        await reviews.hideReview(review.id);

        const hidden = await reviews.editReview(review.id, change);
        const unknown = await reviews.deleteReview(UNKNOWN, 'demo-customer');

        expect(hidden).toEqual({ isOk: false, code: ReviewFailure.NotFound });
        expect(unknown).toEqual({ isOk: false, code: ReviewFailure.NotFound });
    });
});

/** A stored review, with any fields changed. */
const stored = (changes: Readonly<Record<string, unknown>>): Record<string, unknown> => ({
    schemaVersion: 3,
    reviewId: 'review-1',
    restaurantId: 'kodra-burger-co',
    orderId: 'demo-order-1',
    customerId: 'demo-customer',
    firstName: 'Demo',
    lastInitial: 'C',
    stars: 5,
    comment: 'Hot and quick',
    postedAt: '2026-12-03T18:00:00.000Z',
    editedAt: null,
    reply: null,
    isHidden: false,
    ...changes,
});

/** A review as an earlier release stored it, before reviews could be edited. */
function storedAt(schemaVersion: number): Record<string, unknown> {
    const record = stored({ schemaVersion });
    const entries = Object.entries(record).filter(([key]) => key !== 'editedAt');
    return Object.fromEntries(entries);
}

describe('a stored review', () => {
    it.each([1, 2])('reads a version %s review as never edited (U221)', (schemaVersion) => {
        const earlier = storedAt(schemaVersion);

        const upgraded = upgradedRecord(earlier, REVIEWS_STORE);

        const expected = stored({});
        expect(upgraded).toEqual({ record: expected, wasMigrated: true });
    });

    it.each<[string, unknown, boolean]>([
        ['a review', stored({}), true],
        [
            'a review with a reply',
            stored({ reply: { text: 'Thanks', repliedAt: '2026-12-03T19:00:00.000Z' } }),
            true,
        ],
        ['a reply with no time', stored({ reply: { text: 'Thanks' } }), false],
        ['no stars', stored({ stars: 0 }), false],
        ['stars as text', stored({ stars: '5' }), false],
        ['no comment', stored({ comment: '' }), false],
        ['no order', stored({ orderId: undefined }), false],
        ['no hidden flag', stored({ isHidden: 'no' }), false],
        ['a review with no name', stored({ firstName: null, lastInitial: null }), true],
        ['a first name with no initial', stored({ lastInitial: null }), false],
        ['an initial with no first name', stored({ firstName: null }), false],
        ['an edited review', stored({ editedAt: '2026-12-03T19:00:00.000Z' }), true],
        ['an edit at no time', stored({ editedAt: 'soon' }), false],
        ['no edit field', storedAt(3), false],
        ['an earlier version', stored({ schemaVersion: 2 }), false],
        ['a later version', stored({ schemaVersion: 4 }), false],
        ['no object', 'review', false],
    ])('reads %s: %s', (_case, value, isExpected) => {
        const isReview = isPersistedReview(value);

        expect(isReview).toBe(isExpected);
    });
});

describe("a restaurant's page of reviews", () => {
    const first = toCount(1);
    const second = toCount(2);

    it('lists the newest first, 10 at a time', async () => {
        const { reviews, clock } = fixture();
        await postMinuteApart(reviews, clock, 12);

        const page = await reviews.reviewsOf(NEW_REVIEW.restaurantId, first);

        const comments = commentsOf(page.items);
        expect(comments).toEqual(['12', '11', '10', '9', '8', '7', '6', '5', '4', '3']);
        expect(page).toMatchObject({ pageNumber: 1, pageSize: REVIEWS_PAGE_SIZE, totalCount: 12 });
    });

    it('gives the older ones on the next page', async () => {
        const { reviews, clock } = fixture();
        await postMinuteApart(reviews, clock, 12);

        const page = await reviews.reviewsOf(NEW_REVIEW.restaurantId, second);

        const comments = commentsOf(page.items);
        expect(comments).toEqual(['2', '1']);
        expect(page.pageNumber).toBe(2);
    });

    it('serves the first page for a page before it, and none after the last', async () => {
        const { reviews, clock } = fixture();
        await postMinuteApart(reviews, clock, 2);
        const none = toCount(0);
        const beyond = toCount(3);

        const before = await reviews.reviewsOf(NEW_REVIEW.restaurantId, none);
        const after = await reviews.reviewsOf(NEW_REVIEW.restaurantId, beyond);

        const comments = commentsOf(before.items);
        expect(comments).toEqual(['2', '1']);
        expect(before.pageNumber).toBe(1);
        expect(after.items).toEqual([]);
    });

    it("leaves out hidden reviews and other restaurants' reviews", async () => {
        const { reviews, clock } = fixture();
        const [hidden] = await postMinuteApart(reviews, clock, 2);
        await reviews.hideReview(hidden!.id);
        const elsewhere = { ...NEW_REVIEW, restaurantId: SampleRestaurantId.PizzeriaVesa };
        await reviews.addReview(elsewhere);

        const page = await reviews.reviewsOf(NEW_REVIEW.restaurantId, first);

        const comments = commentsOf(page.items);
        expect(comments).toEqual(['2']);
        expect(page.totalCount).toBe(1);
    });
});
