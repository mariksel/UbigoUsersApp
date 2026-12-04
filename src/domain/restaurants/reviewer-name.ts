import type { FieldsOf } from '../system/classes/fields-of';

const SEGMENTER = new Intl.Segmenter();

/** The characters of a text as a reader sees them, a letter and its accents as one. */
function charactersOf(text: string): readonly string[] {
    const segments = SEGMENTER.segment(text);
    return Array.from(segments, ({ segment }) => segment);
}

/**
 * Who wrote a public review, as the restaurant page shows it: the customer's first name and the
 * initial of their last name, such as "Demo C." (FND-85). The full last name is never shown.
 */
export class ReviewerName {
    /** A name from its fields: a first name, and an initial of one character. */
    static create({ firstName, lastInitial }: FieldsOf<ReviewerName>): ReviewerName {
        const isValid = firstName.trim() === firstName && firstName !== '';
        const initialCharacters = charactersOf(lastInitial);
        if (!isValid || initialCharacters.length !== 1 || lastInitial.trim() === '') {
            throw new RangeError(`"${firstName} ${lastInitial}" is not a reviewer's name.`);
        }
        return new ReviewerName(firstName, lastInitial);
    }

    /**
     * The name a customer's first and last names give: the first name trimmed, and the first
     * letter of the last name; `undefined` when either is blank.
     */
    static of(firstName: string, lastName: string): ReviewerName | undefined {
        const first = firstName.trim();
        const last = lastName.trim();
        const [initial] = charactersOf(last);
        if (first === '' || initial === undefined) {
            return undefined;
        }
        return new ReviewerName(first, initial);
    }

    declare private readonly brand: never;

    private constructor(
        /** The customer's first name, such as "Demo". */
        readonly firstName: string,
        /** The first letter of the customer's last name, such as "C". */
        readonly lastInitial: string,
    ) {
        Object.freeze(this);
    }
}
