import type { StarScore } from '../../domain/ratings/numbers';
import type { ReviewId } from '../../domain/restaurants/review-id';

/** What a customer sends to change one of their public reviews (U221). */
export interface IEditReviewRequest {
    /** The review, which the signed-in customer must have written. */
    readonly reviewId: ReviewId;
    /** The new food stars for the review's restaurant, which its public rating then counts. */
    readonly stars: StarScore;
    /** The new comment, up to 500 characters; it cannot be blank. */
    readonly comment: string;
}
