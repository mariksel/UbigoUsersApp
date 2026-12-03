import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { deepFrozen } from './deep-freeze.testing';

describe('deepFrozen', () => {
    it('freezes an object and the objects inside it', () => {
        const value = { inner: { items: [{ name: 'a' }] } };

        const frozen = deepFrozen(value);

        const areFrozen = [frozen, frozen.inner.items, frozen.inner.items[0]].map(Object.isFrozen);
        expect(frozen).toBe(value);
        expect(areFrozen).toEqual([true, true, true]);
    });

    it('freezes the objects inside an Immutable.js collection', () => {
        const item = { name: 'a' };
        const list = List([item]);

        deepFrozen(list);

        const isFrozen = Object.isFrozen(item);
        expect(isFrozen).toBe(true);
    });

    it.each([1, 'text', null, undefined])('returns %s as it is', (value) => {
        const frozen = deepFrozen(value);

        expect(frozen).toBe(value);
    });
});
