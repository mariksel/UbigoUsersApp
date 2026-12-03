import { describe, expect, it } from 'vitest';

import type { Result } from './result';
import { fail, succeed } from './result';

const halve = (value: number): Result<number, 'number.odd'> =>
    value % 2 === 0 ? succeed(value / 2) : fail('number.odd');

describe('a result', () => {
    it('holds the value of a success', () => {
        const result = halve(4);

        expect(result).toEqual({ isOk: true, value: 2 });
    });

    it('holds the dotted code of a failure', () => {
        const result = halve(3);

        expect(result).toEqual({ isOk: false, code: 'number.odd' });
    });

    it.each([succeed('value'), fail('test.failed')])('cannot change: %j', (result) => {
        const isFrozen = Object.isFrozen(result);

        expect(isFrozen).toBe(true);
    });
});
