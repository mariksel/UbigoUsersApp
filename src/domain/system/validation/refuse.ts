/**
 * Refuses a number that breaks its rule, saying what it is and what the rule is. Such a number is
 * a bug, not an expected failure, so it throws.
 */
export function refuse(what: string, value: number, rule: string): never {
    throw new RangeError(`${what} must be ${rule}, not ${value}.`);
}
