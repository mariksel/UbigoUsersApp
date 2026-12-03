import { describe, expect, it } from 'vitest';

import { isStoredObject, isWholeFrom } from './stored-object';

class Point {
    constructor(readonly x: number) {}
}

/**
 * An object as another realm, such as fake-indexeddb's under jsdom, gives one back: its
 * prototype is that realm's `Object.prototype`, the root of its own chain, not this realm's.
 */
function fromAnotherRealm(fields: object): object {
    const otherObjectPrototype = Object.create(null) as object;
    const record = Object.create(otherObjectPrototype) as object;
    return Object.assign(record, fields);
}

describe('a stored object', () => {
    it.each([
        ['an object literal', { id: 'a' }],
        ['an object with no prototype', Object.create(null) as object],
        ['an object made in another realm', fromAnotherRealm({ id: 'a' })],
    ])('is %s', (_name, value) => {
        const isPlain = isStoredObject(value);

        expect(isPlain).toBe(true);
    });

    it.each([
        ['null', null],
        ['undefined', undefined],
        ['a string', 'a'],
        ['a number', 1],
        ['an array', []],
        ['a date', new Date(0)],
        ['a map', new Map()],
        ['a class instance', new Point(1)],
        ['an object whose prototype is a plain object', Object.create({}) as object],
    ])('is not %s', (_name, value) => {
        const isPlain = isStoredObject(value);

        expect(isPlain).toBe(false);
    });
});

describe('a whole number from a lowest value', () => {
    it.each([
        [1, 1, true],
        [2, 1, true],
        [0, 1, false],
        [1.5, 1, false],
        ['1', 1, false],
    ])('%s from %s is %s', (value, from, isExpected) => {
        const isWhole = isWholeFrom(value, from);

        expect(isWhole).toBe(isExpected);
    });
});
