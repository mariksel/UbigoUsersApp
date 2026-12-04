import type { FieldsOf } from '../system/classes/fields-of';
import type { Stars } from './numbers';
import { RatingTally } from './rating-tally';

/**
 * What customers changed of a restaurant's public rating since its seeded ratings (FND-37): the
 * food scores they added, and those they took back by changing the stars of a public review or
 * deleting it (U221), which may be a seeded review's. The public rating is the seeded ratings
 * with the added scores, less the scores taken back.
 */
export class RatingChanges {
    /** No change at all. */
    static readonly none = new RatingChanges(RatingTally.none, RatingTally.none);

    /** Changes from their two tallies. */
    static create({ added, withdrawn }: FieldsOf<RatingChanges>): RatingChanges {
        return new RatingChanges(added, withdrawn);
    }

    declare private readonly brand: never;

    private constructor(
        /** The food scores customers sent. */
        readonly added: RatingTally,
        /** The food scores taken back, as a review's stars changed or the review was deleted. */
        readonly withdrawn: RatingTally,
    ) {
        Object.freeze(this);
    }

    /** These changes with one more food score added. */
    withScore(stars: Stars): RatingChanges {
        const added = this.added.withScore(stars);
        return new RatingChanges(added, this.withdrawn);
    }

    /** These changes with one food score taken back. */
    withoutScore(stars: Stars): RatingChanges {
        const withdrawn = this.withdrawn.withScore(stars);
        return new RatingChanges(this.added, withdrawn);
    }

    /** A restaurant's public tally: its seeded ratings with these changes made. */
    appliedTo(seeded: RatingTally): RatingTally {
        const withAdded = seeded.plus(this.added);
        return withAdded.less(this.withdrawn);
    }
}
