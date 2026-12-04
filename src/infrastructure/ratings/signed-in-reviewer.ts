import type { ReviewSessionFailure } from '../../application-core/ratings/ratings-api';
import type { Result } from '../../domain/system/results/result';

/**
 * The customer the fake backend answers for when they change their own reviews (U221): the one
 * whose session the device keeps, as a server checks the session an HTTP adapter sends. Ratings
 * does not use Account, so the composition root binds this seam of the Ratings fake to the
 * Account fake's sessions.
 */
export abstract class SignedInReviewer {
    /** The signed-in customer's ID, or `session.ended` when no one is signed in. */
    abstract customerId(): Promise<Result<string, ReviewSessionFailure>>;
}
