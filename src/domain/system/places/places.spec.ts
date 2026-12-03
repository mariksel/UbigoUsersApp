import { describe, expect, it } from 'vitest';

import { GeoPoint, straightLineMetres } from './geo-point';
import { toDegrees, toMetres } from './numbers';

describe("places' numbers", () => {
    it.each<[string, (value: number) => number, number]>([
        ['an angle', toDegrees, -19.5],
        ['a distance', toMetres, 1200.5],
    ])('make %s from %s', (_name, create, value) => {
        const made = create(value);

        expect(made).toBe(value);
    });

    it.each<[string, (value: number) => number, number]>([
        ['an angle', toDegrees, Number.NaN],
        ['an angle', toDegrees, Number.POSITIVE_INFINITY],
        ['a distance', toMetres, -1],
        ['a distance', toMetres, Number.NaN],
    ])('refuse %s of %s', (_name, create, value) => {
        const making = (): number => create(value);

        expect(making).toThrow(RangeError);
    });
});

describe('a position', () => {
    it('keeps its latitude and longitude, and cannot change', () => {
        const latitude = toDegrees(41.3275);
        const longitude = toDegrees(19.8187);

        const tirana = GeoPoint.create({ latitude, longitude });

        const isFrozen = Object.isFrozen(tirana);
        expect(tirana).toMatchObject({ latitude: 41.3275, longitude: 19.8187 });
        expect(isFrozen).toBe(true);
    });

    it.each([
        [90, 180],
        [-90, -180],
        [0, 0],
    ])('takes a latitude of %s and a longitude of %s', (latitude, longitude) => {
        const point = GeoPoint.at(latitude, longitude);

        expect(point).toMatchObject({ latitude, longitude });
    });

    it.each([
        [91, 0],
        [-91, 0],
        [0, 181],
        [0, -181],
        [Number.NaN, 0],
        [0, Number.POSITIVE_INFINITY],
    ])('refuses a latitude of %s and a longitude of %s', (latitude, longitude) => {
        const making = (): GeoPoint => GeoPoint.at(latitude, longitude);

        expect(making).toThrow(RangeError);
    });

    it.each<[number, number, boolean]>([
        [41.3275, 19.8187, true],
        [41.3275, 19.8188, false],
        [41.3276, 19.8187, false],
    ])('says whether %s, %s is the same as Tirana: %s', (latitude, longitude, isExpected) => {
        const tirana = GeoPoint.at(41.3275, 19.8187);
        const other = GeoPoint.at(latitude, longitude);

        const isSame = tirana.equals(other);

        expect(isSame).toBe(isExpected);
    });
});

describe('the straight-line distance between two positions', () => {
    it('is zero for the same position', () => {
        const point = GeoPoint.at(41.3275, 19.8187);

        const distance = point.straightLineMetresTo(point);

        expect(distance).toBe(0);
    });

    it.each<[string, readonly [number, number], readonly [number, number], number, number]>([
        ['one degree of latitude', [0, 0], [1, 0], 111_194.93, 1],
        ['one degree of longitude at 60 degrees north', [60, 0], [60, 1], 55_597.2, 0],
        ['half the Earth', [0, 0], [0, 180], Math.PI * 6_371_000, 0],
        ['Tirana to Durrës', [41.3275, 19.8187], [41.3231, 19.4414], 31_500, -3],
    ])(
        'measures %s',
        (_name, [fromLatitude, fromLongitude], [toLatitude, toLongitude], metres, digits) => {
            const from = GeoPoint.at(fromLatitude, fromLongitude);
            const to = GeoPoint.at(toLatitude, toLongitude);

            const distance = straightLineMetres(from, to);

            expect(distance).toBeCloseTo(metres, digits);
        },
    );

    it('is the same in both directions', () => {
        const from = GeoPoint.at(41.3275, 19.8187);
        const to = GeoPoint.at(41.3231, 19.4414);

        const there = from.straightLineMetresTo(to);
        const back = to.straightLineMetresTo(from);

        expect(there).toBeCloseTo(back, 6);
    });
});
