/**
 * Returns a value that must exist. A missing one is a bug, so it throws: expected failures are
 * typed results instead (docs/design/architecture/layers.md).
 */
export function required<T>(value: T | null | undefined, what: string): T {
    if (value === null || value === undefined) {
        throw new Error(`Missing ${what}.`);
    }
    return value;
}
