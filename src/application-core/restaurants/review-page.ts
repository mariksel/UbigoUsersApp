import type { Review } from '../../domain/restaurants/review';
import type { Count } from '../../domain/system/math/math';

/**
 * One page of a restaurant's public reviews, as the backend serves them: newest first, 10 at a
 * time (FND-100, U196). Reviews Ubigo hid are never served.
 */
export interface IReviewPage {
    /** The reviews on this page, newest first. */
    readonly items: readonly Review[];
    /** Which page it is, from 1. */
    readonly pageNumber: Count;
    /** How many reviews a page holds: 10. */
    readonly pageSize: Count;
    /** How many reviews the restaurant has served, on every page together. */
    readonly totalCount: Count;
}
