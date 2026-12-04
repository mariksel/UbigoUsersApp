import type { FieldsOf } from '../system/classes/fields-of';
import type { Count } from '../system/math/math';
import { toCount } from '../system/math/math';
import type { Stars } from './numbers';

const NOTHING = toCount(0);
/** The most stars one score can give. */
const MOST_STARS = 5;

/**
 * Food scores counted for a restaurant: how many there are and their sum in stars, from which its
 * public rating is worked out (FND-37). Seeded ratings and new scores are each a tally, and the
 * rating is both together.
 */
export class RatingTally {
    /** No scores at all. */
    static readonly none = new RatingTally(NOTHING, NOTHING);

    /** A tally from its count and sum, which must be no more than 5 stars a score. */
    static create({ ratingCount, starSum }: FieldsOf<RatingTally>): RatingTally {
        const isPossible = starSum >= ratingCount && starSum <= ratingCount * MOST_STARS;
        if (!isPossible) {
            throw new RangeError(`${ratingCount} scores cannot sum to ${starSum} stars.`);
        }
        return new RatingTally(ratingCount, starSum);
    }

    /**
     * The tally a seeded rating stands for, such as 4.7 from 320 ratings: the sum is the average
     * times the count, to the nearest star.
     */
    static seeded(average: number, ratingCount: Count): RatingTally {
        const stars = Math.round(average * ratingCount);
        const starSum = toCount(stars);
        return RatingTally.create({ ratingCount, starSum });
    }

    declare private readonly brand: never;

    private constructor(
        /** How many scores there are. */
        readonly ratingCount: Count,
        /** All their stars added up. */
        readonly starSum: Count,
    ) {
        Object.freeze(this);
    }

    /** This tally with one more food score. */
    withScore(stars: Stars): RatingTally {
        const ratingCount = toCount(this.ratingCount + 1);
        const starSum = toCount(this.starSum + stars);
        return new RatingTally(ratingCount, starSum);
    }

    /**
     * This tally with another's scores taken out, such as the stars of reviews their customers
     * changed or deleted (U221). It never goes below no scores, nor outside 1 to 5 stars a score,
     * so a seeded rating rounded to the nearest star stays a possible tally.
     */
    less(other: RatingTally): RatingTally {
        const count = Math.max(0, this.ratingCount - other.ratingCount);
        const ratingCount = toCount(count);
        const fewest = Math.max(count, this.starSum - other.starSum);
        const stars = Math.min(count * MOST_STARS, fewest);
        const starSum = toCount(stars);
        return new RatingTally(ratingCount, starSum);
    }

    /** This tally and another together, such as seeded ratings and new scores. */
    plus(other: RatingTally): RatingTally {
        const ratingCount = toCount(this.ratingCount + other.ratingCount);
        const starSum = toCount(this.starSum + other.starSum);
        return new RatingTally(ratingCount, starSum);
    }
}
