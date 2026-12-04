import { required } from '../../domain/system/validation/required';

/** Whether a stored value is text. */
export const isText = (value: unknown): value is string => typeof value === 'string';

/** Whether a stored value is one of a fixed set of texts. */
export const isOneOf = (value: unknown, values: readonly string[]): boolean =>
    isText(value) && values.includes(value);

/** Whether a stored value is an amount of money above 0, in whole lek. */
export const isPositiveLek = (value: unknown): value is number =>
    typeof value === 'number' && Number.isSafeInteger(value) && value >= 1;

/**
 * A stored text as one of a fixed set of values. The stored record's check lets in only known
 * ones, so any other is a bug.
 */
export function oneOf<TValue extends string>(values: readonly TValue[], text: string): TValue {
    const found = values.find((value) => value === text);
    return required(found, `a known value "${text}"`);
}
