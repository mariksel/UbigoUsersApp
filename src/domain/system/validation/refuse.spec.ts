import { expect, it } from 'vitest';

import { refuse } from './refuse';

it('throws a range error, saying what broke which rule', () => {
    const refusing = (): never => refuse('A count', -1, 'a whole number from 0');

    expect(refusing).toThrow(RangeError);
    expect(refusing).toThrow('A count must be a whole number from 0, not -1.');
});
