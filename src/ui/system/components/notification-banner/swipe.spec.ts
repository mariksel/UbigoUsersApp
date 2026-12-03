import { describe, expect, it } from 'vitest';

import { isSwipeAway } from './swipe';

describe('isSwipeAway', () => {
    it.each([
        [100, 164, true],
        [100, 36, true],
        [100, 163, false],
        [100, 100, false],
    ])('from %d to %d sends it away: %s', (startX, endX, isExpected) => {
        const isAway = isSwipeAway(startX, endX);

        expect(isAway).toBe(isExpected);
    });
});
