import { describe, expect, it } from 'vitest';

import { Instant } from '../../../domain/system/time/instant';
import { fromIsoTime, isIsoTime, toIsoTime } from './iso-time';

const MOMENT_MS = Date.UTC(2026, 11, 3, 12, 30, 15, 250);
const MOMENT = Instant.ofEpochMilliseconds(MOMENT_MS);

describe('ISO-8601 UTC time', () => {
    it('writes a moment to the millisecond', () => {
        const text = toIsoTime(MOMENT);

        expect(text).toBe('2026-12-03T12:30:15.250Z');
    });

    it('reads back the moment it wrote', () => {
        const text = toIsoTime(MOMENT);

        const moment = fromIsoTime(text);

        expect(moment).toEqual(MOMENT);
    });

    it.each([
        [42],
        ['2026-12-03'],
        ['2026-12-03T12:30:15Z'],
        ['2026-12-03T12:30:15.250+01:00'],
        ['2026-02-30T12:30:15.250Z'],
        ['1969-12-31T23:59:59.999Z'],
    ])('refuses %j, which it does not write', (value) => {
        const isTime = isIsoTime(value);

        expect(isTime).toBe(false);
    });

    it('throws on reading text it does not write, which is a bug', () => {
        const reading = (): Instant => fromIsoTime('yesterday');

        expect(reading).toThrow(RangeError);
    });
});
