/** A plain object as storage gives one back, its fields not yet checked. */
export type StoredObject = Readonly<Record<string, unknown>>;

/**
 * Whether a value is a plain object, as storage gives one back: one whose prototype is an
 * `Object.prototype`, or none. Storage may give back objects made in another realm, as
 * fake-indexeddb's structured clone does under jsdom, whose `Object.prototype` is not this one's,
 * so the check is that the prototype is the root of its own chain rather than this realm's root.
 * Arrays, dates, maps and class instances are not plain objects in any realm.
 */
export function isStoredObject(value: unknown): value is StoredObject {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        return false;
    }
    if (Object.prototype.toString.call(value) !== '[object Object]') {
        return false;
    }
    const prototype: unknown = Object.getPrototypeOf(value);
    return prototype === null || Object.getPrototypeOf(prototype) === null;
}

/** Whether a value is a whole number from a lowest value, as a stored count or version is. */
export const isWholeFrom = (value: unknown, from: number): value is number =>
    typeof value === 'number' && Number.isSafeInteger(value) && value >= from;
