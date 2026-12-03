import { isWhole } from '../system/math/math';
import { refuse } from '../system/validation/refuse';

/** Ratings' branded numbers, each made only by a creator that checks it. */

/** The fewest stars a score can have. */
export const LOWEST_STARS = 1;
/** The most stars a score can have. */
export const HIGHEST_STARS = 5;

/** A score of 1 to 5 whole stars, for the food or the delivery (REQ-AFT-6). */
export type StarScore = number & { readonly brand: 'StarScore' };

/** Whether a number can be a score: a whole number of stars from 1 to 5. */
export const isStarScore = (value: number): boolean =>
    isWhole(value, LOWEST_STARS) && value <= HIGHEST_STARS;

/** A score, which must be a whole number of stars from 1 to 5. */
export function toStarScore(value: number): StarScore {
    if (!isStarScore(value)) {
        return refuse(
            'A score',
            value,
            `a whole number of stars from ${LOWEST_STARS} to ${HIGHEST_STARS}`,
        );
    }
    return value as StarScore;
}
