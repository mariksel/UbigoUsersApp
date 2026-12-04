import type { IPersistedReview } from './persisted-review';
import { REVIEW_SCHEMA_VERSION } from './persisted-review';

/**
 * The demo customer's and the sample friends' customer IDs, as Account's sample accounts have
 * them. Restaurants does not reach Account, so they are repeated here; a reviewer is only a name
 * to Restaurants.
 */
const SAMPLE_REVIEWER = {
    DemoCustomer: 'demo-customer',
    Ana: 'sample-friend-ana',
    Besnik: 'sample-friend-besnik',
} as const;

/** A sample review: who wrote it about which restaurant, the stars, and any reply. */
interface ISampleReview {
    readonly reviewId: string;
    readonly restaurantId: string;
    readonly customerId: string;
    readonly firstName: string | null;
    readonly lastInitial: string | null;
    readonly stars: number;
    readonly comment: string;
    readonly postedAt: string;
    readonly reply: string | null;
}

/** When the restaurants replied to the sample reviews they answered. */
const REPLIED_AT = '2026-11-28T17:30:00.000Z';

/**
 * The sample public reviews (I02-E08-026, FND-85): several restaurants' reviews, newest and
 * oldest, three with the restaurant's reply, and one by a customer who gave no name, shown as
 * "Ubigo customer" (FND-100). Two are the demo customer's own, one with a reply, as Demo C. They
 * are all on sample orders that are never served, so the demo customer's own orders and screens
 * are as the mockups show them (FND-44).
 */
const SAMPLE_REVIEWS: readonly ISampleReview[] = [
    {
        reviewId: 'sample-review-vesa-1',
        restaurantId: 'pizzeria-vesa',
        customerId: SAMPLE_REVIEWER.Ana,
        firstName: 'Ana',
        lastInitial: 'D',
        stars: 5,
        comment: 'The pepperoni pizza arrived hot and crisp. Generous with the mozzarella.',
        postedAt: '2026-11-27T19:10:00.000Z',
        reply: 'Thank you, Ana! See you again soon.',
    },
    {
        reviewId: 'sample-review-vesa-2',
        restaurantId: 'pizzeria-vesa',
        customerId: SAMPLE_REVIEWER.Besnik,
        firstName: 'Besnik',
        lastInitial: 'D',
        stars: 4,
        comment: 'Good margherita, a little less basil than I hoped.',
        postedAt: '2026-11-20T12:45:00.000Z',
        reply: null,
    },
    {
        reviewId: 'sample-review-vesa-3',
        restaurantId: 'pizzeria-vesa',
        customerId: 'sample-reviewer-unnamed',
        firstName: null,
        lastInitial: null,
        stars: 3,
        comment: 'Tasty, but the delivery took longer than the app said.',
        postedAt: '2026-11-12T20:05:00.000Z',
        reply: 'Sorry for the wait. We have added a second oven for busy evenings.',
    },
    {
        reviewId: 'sample-review-hana-1',
        restaurantId: 'hana-sushi-bar',
        customerId: SAMPLE_REVIEWER.Ana,
        firstName: 'Ana',
        lastInitial: 'D',
        stars: 5,
        comment: 'Very fresh salmon, and the spicy tuna roll really is spicy.',
        postedAt: '2026-11-25T18:20:00.000Z',
        reply: null,
    },
    {
        reviewId: 'sample-review-lulja-1',
        restaurantId: 'byrektore-lulja',
        customerId: SAMPLE_REVIEWER.Besnik,
        firstName: 'Besnik',
        lastInitial: 'D',
        stars: 2,
        comment: 'The byrek was cold when it arrived.',
        postedAt: '2026-11-18T21:40:00.000Z',
        reply: null,
    },
    {
        reviewId: 'sample-review-drita-1',
        restaurantId: 'kafe-drita',
        customerId: SAMPLE_REVIEWER.DemoCustomer,
        firstName: 'Demo',
        lastInitial: 'C',
        stars: 5,
        comment: 'A proper cappuccino with oat milk, and the croissant was still warm.',
        postedAt: '2026-11-22T08:15:00.000Z',
        reply: 'Thank you! Your morning coffee is always ready here.',
    },
    {
        reviewId: 'sample-review-mira-1',
        restaurantId: 'mira-sweets',
        customerId: SAMPLE_REVIEWER.DemoCustomer,
        firstName: 'Demo',
        lastInitial: 'C',
        stars: 4,
        comment: 'Lovely baklava. The ice cream had started to melt a little.',
        postedAt: '2026-11-15T16:30:00.000Z',
        reply: null,
    },
];

const persistedOf = (sample: ISampleReview): IPersistedReview => ({
    schemaVersion: REVIEW_SCHEMA_VERSION,
    reviewId: sample.reviewId,
    restaurantId: sample.restaurantId,
    orderId: `${sample.reviewId}-order`,
    customerId: sample.customerId,
    firstName: sample.firstName,
    lastInitial: sample.lastInitial,
    stars: sample.stars,
    comment: sample.comment,
    postedAt: sample.postedAt,
    editedAt: null,
    reply: sample.reply === null ? null : { text: sample.reply, repliedAt: REPLIED_AT },
    isHidden: false,
});

/**
 * The reviews the `reviews` store starts with, and a reset restores. Raise the store's seed
 * version when they change.
 */
export const sampleReviews = (): readonly IPersistedReview[] => SAMPLE_REVIEWS.map(persistedOf);
