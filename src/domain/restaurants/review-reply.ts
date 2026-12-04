import type { FieldsOf } from '../system/classes/fields-of';
import type { Instant } from '../system/time/instant';

/** A restaurant's reply to a public review, shown under it (FND-85). */
export class ReviewReply {
    /** A reply from its fields, whose text must be trimmed and not blank. */
    static create({ text, repliedAt }: FieldsOf<ReviewReply>): ReviewReply {
        if (text === '' || text.trim() !== text) {
            throw new RangeError('A reply needs text, kept trimmed.');
        }
        return new ReviewReply(text, repliedAt);
    }

    declare private readonly brand: never;

    private constructor(
        /** What the restaurant wrote. */
        readonly text: string,
        /** When it replied. */
        readonly repliedAt: Instant,
    ) {
        Object.freeze(this);
    }
}
