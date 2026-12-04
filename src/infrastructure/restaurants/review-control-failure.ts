/**
 * Why a developer control on public reviews, standing in for the restaurant replying or Ubigo
 * hiding a review (FND-85), was refused. Only the fakes have these controls.
 */
export const ReviewControlFailure = {
    /** There is no review with that ID that is still served: none at all, or one hidden. */
    NotFound: 'review.notFound',
    /** The reply has no text. */
    ReplyEmpty: 'review.replyEmpty',
} as const;

/** One of the values of {@link ReviewControlFailure}. */
export type ReviewControlFailure =
    (typeof ReviewControlFailure)[keyof typeof ReviewControlFailure];
