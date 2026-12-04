import { describe, expect, it } from 'vitest';

import { clockTime, nextOpening, openingLine } from './opening-line';
import {
    CLOSED,
    CLOSES_AT,
    NOW,
    OPEN,
    OPENS_LATER_TODAY,
    OPENS_TOMORROW,
} from './restaurants.testing';

describe('the opening line', () => {
    it('writes a time on the 24-hour clock in Albanian time', () => {
        const time = clockTime(CLOSES_AT);

        expect(time).toBe('23:00');
    });

    it('says when an open restaurant closes', () => {
        const line = openingLine(OPEN, NOW);

        expect(line).toBe('Open until 23:00');
    });

    it('says a place open around the clock is open 24 hours', () => {
        const line = openingLine({ isOpen: true, closesAt: null }, NOW);

        expect(line).toBe('Open 24 hours');
    });

    it('says a closed restaurant opens tomorrow', () => {
        const line = openingLine(CLOSED, NOW);

        expect(line).toBe('Closed · Opens tomorrow at 11:00');
    });

    it('says a closed restaurant opens later today', () => {
        const opening = nextOpening(OPENS_LATER_TODAY, NOW);

        expect(opening).toBe('Opens at 18:00');
    });

    it('says tomorrow for an opening the next day', () => {
        const opening = nextOpening(OPENS_TOMORROW, NOW);

        expect(opening).toBe('Opens tomorrow at 11:00');
    });
});
