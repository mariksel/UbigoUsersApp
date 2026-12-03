/**
 * An identity of one kind, such as an order's: text that only its kind's creator makes, so IDs
 * of different kinds cannot be mixed, nor passed for plain text, without a conversion.
 */
export type BrandedId<TKind extends string> = string & { readonly brand: TKind };

/** The longest ID, which holds a UUID with room to spare. */
const MAX_LENGTH = 64;
/** Letters, digits, dots, underscores and dashes, starting with a letter or digit. */
const WELL_FORMED = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** Whether text can be an ID: short, and of letters, digits, dots, underscores and dashes. */
export const isWellFormedId = (value: string): boolean =>
    value.length <= MAX_LENGTH && WELL_FORMED.test(value);

/**
 * Marks text as an ID of a kind. IDs come from the backend or a random source, so a malformed one
 * is a bug, and it throws.
 */
export function toBrandedId<TKind extends string>(kind: TKind, value: string): BrandedId<TKind> {
    if (!isWellFormedId(value)) {
        throw new RangeError(
            `${kind} must be up to ${MAX_LENGTH} letters, digits, dots, underscores or dashes, not "${value}".`,
        );
    }
    return value as BrandedId<TKind>;
}
