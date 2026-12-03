import type { FieldsOf } from '../system/classes/fields-of';
import type { Count } from '../system/math/math';
import { toCount } from '../system/math/math';
import type { AverageScore } from './numbers';
import { toAverageScore } from './numbers';
import type { RatingTally } from './rating-tally';

const ONE_DECIMAL = 10;

/**
 * A restaurant's public rating, as cards and its page show it: the average of customers' food
 * scores to one decimal, and how many there are (FND-37, REQ-DISC-8). The backend works it out.
 */
export class PublicRating {
    /** A rating from its fields: an average only when there are ratings. */
    static create({ average, ratingCount }: FieldsOf<PublicRating>): PublicRating {
        if ((average === null) !== (ratingCount === 0)) {
            throw new RangeError('A rating has an average exactly when it has ratings.');
        }
        return new PublicRating(average, ratingCount);
    }

    /** The rating a tally of food scores comes to. */
    static of(tally: RatingTally): PublicRating {
        if (tally.ratingCount === 0) {
            const none = toCount(0);
            return new PublicRating(null, none);
        }
        const tenths = Math.round((tally.starSum / tally.ratingCount) * ONE_DECIMAL);
        const average = toAverageScore(tenths / ONE_DECIMAL);
        return new PublicRating(average, tally.ratingCount);
    }

    declare private readonly brand: never;

    private constructor(
        /** The average food score to one decimal, such as 4.7; `null` before any rating. */
        readonly average: AverageScore | null,
        /** How many ratings it is worked out from. */
        readonly ratingCount: Count,
    ) {
        Object.freeze(this);
    }
}
