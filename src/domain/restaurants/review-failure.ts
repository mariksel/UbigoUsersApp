/**
 * Why the backend refused a customer's change to one of their public reviews (U221), each a
 * dotted code the UI shows in words from the text catalogue. No one signed in fails with
 * `session.ended`, a comment over 500 characters with `rating.commentTooLong`, and the backend
 * out of reach with `network.unavailable`.
 */
export const ReviewFailure = {
    /** There is no review with that ID that is still served: none at all, or one Ubigo hid. */
    NotFound: 'review.notFound',
    /** The review was written by another customer. */
    NotAuthor: 'review.notAuthor',
    /** The new comment is blank: a review needs one. */
    CommentEmpty: 'review.commentEmpty',
} as const;

/** One of the values of {@link ReviewFailure}. */
export type ReviewFailure = (typeof ReviewFailure)[keyof typeof ReviewFailure];
