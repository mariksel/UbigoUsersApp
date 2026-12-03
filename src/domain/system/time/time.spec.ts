import { describe, expect, it } from 'vitest';

import { Duration } from './duration';
import { byTime, earlierOf, Instant, laterOf } from './instant';
import { toEpochMilliseconds, toMilliseconds } from './numbers';

const at = (epochMilliseconds: number): Instant => Instant.ofEpochMilliseconds(epochMilliseconds);

describe("time's numbers", () => {
    it.each([
        ['a moment', toEpochMilliseconds],
        ['a length of time', toMilliseconds],
    ])('make %s from a whole number from 0', (_name, create) => {
        const made = create(1500);

        expect(made).toBe(1500);
    });

    it.each([
        ['a moment', toEpochMilliseconds, -1],
        ['a moment', toEpochMilliseconds, 0.5],
        ['a length of time', toMilliseconds, -1],
        ['a length of time', toMilliseconds, Number.NaN],
    ])('refuse %s of %s', (_name, create, value) => {
        const making = (): number => create(value);

        expect(making).toThrow(RangeError);
    });
});

describe('a duration', () => {
    it.each<[string, Duration, number]>([
        ['milliseconds', Duration.ofMilliseconds(250), 250],
        ['seconds', Duration.ofSeconds(45), 45_000],
        ['minutes', Duration.ofMinutes(2), 120_000],
        ['none', Duration.none, 0],
    ])('is made from %s', (_unit, duration, expected) => {
        const milliseconds = duration.milliseconds;

        expect(milliseconds).toBe(expected);
    });

    it('is made from its fields, and cannot change', () => {
        const milliseconds = toMilliseconds(30);

        const duration = Duration.create({ milliseconds });

        const isFrozen = Object.isFrozen(duration);
        expect(duration.milliseconds).toBe(30);
        expect(isFrozen).toBe(true);
    });

    it.each([-1, 0.000_1, Number.POSITIVE_INFINITY])('refuses %s seconds', (seconds) => {
        const making = (): Duration => Duration.ofSeconds(seconds);

        expect(making).toThrow(RangeError);
    });

    it('adds another length', () => {
        const first = Duration.ofSeconds(1);
        const second = Duration.ofMilliseconds(500);

        const sum = first.plus(second);

        expect(sum.milliseconds).toBe(1500);
    });

    it.each<[number, number]>([
        [2.5, 2500],
        [1 / 3, 333],
        [0, 0],
    ])('scales by %s, rounding to whole milliseconds', (factor, expected) => {
        const second = Duration.ofSeconds(1);

        const scaled = second.times(factor);

        expect(scaled.milliseconds).toBe(expected);
    });

    it.each<[number, number, boolean, boolean, boolean]>([
        [1000, 500, true, false, false],
        [500, 1000, false, true, false],
        [500, 500, false, false, true],
    ])(
        'compares %s ms with %s ms: longer %s, shorter %s, equal %s',
        (first, second, isLonger, isShorter, isEqual) => {
            const one = Duration.ofMilliseconds(first);
            const other = Duration.ofMilliseconds(second);

            const comparisons = [
                one.isLongerThan(other),
                one.isShorterThan(other),
                one.equals(other),
            ];

            expect(comparisons).toEqual([isLonger, isShorter, isEqual]);
        },
    );
});

describe('a moment', () => {
    it('is made from its fields, and cannot change', () => {
        const epochMilliseconds = toEpochMilliseconds(1000);

        const moment = Instant.create({ epochMilliseconds });

        const isFrozen = Object.isFrozen(moment);
        expect(moment.epochMilliseconds).toBe(1000);
        expect(isFrozen).toBe(true);
    });

    it('moves forward and back by a length of time', () => {
        const moment = at(10_000);
        const step = Duration.ofSeconds(2);

        const later = moment.plus(step);
        const earlier = moment.minus(step);

        expect(later.epochMilliseconds).toBe(12_000);
        expect(earlier.epochMilliseconds).toBe(8000);
    });

    it('refuses to move back before 1970', () => {
        const moment = at(1000);
        const step = Duration.ofSeconds(2);

        const moving = (): Instant => moment.minus(step);

        expect(moving).toThrow(RangeError);
    });

    it.each<[number, number, number]>([
        [1500, 1000, 500],
        [1000, 1000, 0],
        [900, 1000, 0],
    ])('at %s ms, measures %s ms as %s ms ago', (now, earlier, expected) => {
        const moment = at(now);
        const before = at(earlier);

        const age = moment.since(before);

        expect(age.milliseconds).toBe(expected);
    });

    it.each<[number, number, boolean, boolean, boolean, boolean]>([
        [1000, 2000, true, false, false, false],
        [2000, 1000, false, true, true, false],
        [1000, 1000, false, false, true, true],
    ])(
        'compares %s ms with %s ms: before %s, after %s, at or after %s, equal %s',
        (first, second, isBefore, isAfter, isAtOrAfter, isEqual) => {
            const one = at(first);
            const other = at(second);

            const comparisons = [
                one.isBefore(other),
                one.isAfter(other),
                one.isAtOrAfter(other),
                one.equals(other),
            ];

            expect(comparisons).toEqual([isBefore, isAfter, isAtOrAfter, isEqual]);
        },
    );

    it('picks the later and the earlier of two, and sorts by time', () => {
        const first = at(1000);
        const second = at(2000);

        const later = laterOf(first, second);
        const earlier = earlierOf(second, first);
        const sorted = [second, first].toSorted(byTime);

        expect(later).toBe(second);
        expect(earlier).toBe(first);
        expect(sorted).toEqual([first, second]);
    });

    it('picks the first of two moments that are the same', () => {
        const first = at(1000);
        const second = at(1000);

        const later = laterOf(first, second);
        const earlier = earlierOf(first, second);

        expect(later).toBe(first);
        expect(earlier).toBe(first);
    });
});
