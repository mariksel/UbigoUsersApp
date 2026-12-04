import type { ReviewerName } from '../../domain/restaurants/reviewer-name';

/**
 * The name a public review shows for the customer who wrote it: their first name and last
 * initial (FND-85), as the backend knows them from the account. Ratings does not use Account, so
 * the composition root binds this seam of the Ratings fake to the Account fake's accounts.
 */
export abstract class ReviewerNames {
    /** A customer's name as a review shows it, or `undefined` when they have given none. */
    abstract nameOf(customerId: string): Promise<ReviewerName | undefined>;
}
