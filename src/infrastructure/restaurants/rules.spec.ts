import { describe, expect, it } from 'vitest';

import type { Openness } from '../../application-core/restaurants/openness';
import { City } from '../../domain/system/albania/city';
import { toMoney } from '../../domain/system/money/numbers';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { toMetres } from '../../domain/system/places/numbers';
import { Duration } from '../../domain/system/time/duration';
import { Instant } from '../../domain/system/time/instant';
import { deliveryFee, deliveryQuote, deliveryTimeRange, rideTime } from './delivery-rules';
import { byOpenFirst, opennessAt } from './openness-rules';
import { sampleRestaurant, SampleRestaurantId } from './sample-restaurants';
import { isMatch, searchable } from './search-rules';

const minutes = (count: number): Duration => Duration.ofMinutes(count);
const at = (epochMilliseconds: number): Instant => Instant.ofEpochMilliseconds(epochMilliseconds);

/** A December 2026 moment in Tirane, an hour ahead of UTC. */
function tiraneAt(hour: number, minute: number, day = 3): Instant {
    const epochMilliseconds = Date.UTC(2026, 11, day, hour - 1, minute);
    return Instant.ofEpochMilliseconds(epochMilliseconds);
}

describe('the delivery fee', () => {
    it.each<[number, number]>([
        [0, 150],
        [1999, 150],
        [2000, 150],
        [2001, 200],
        [3000, 200],
        [3001, 250],
        [6500, 400],
    ])('at %s metres from a 150 ALL base fee is %s ALL', (metres, expected) => {
        const baseFee = toMoney(150);
        const distance = toMetres(metres);

        const fee = deliveryFee(baseFee, distance);

        expect(fee).toBe(expected);
    });
});

describe('the ride time', () => {
    it.each<[number, number]>([
        [0, 0],
        [1000, 144_000],
        [2500, 360_000],
    ])('for %s metres at 25 km/h is %s ms', (metres, expected) => {
        const distance = toMetres(metres);

        const ride = rideTime(distance);

        expect(ride.milliseconds).toBe(expected);
    });
});

describe('the delivery time range', () => {
    it.each<[number, number, number, number]>([
        [20, 3, 25, 35],
        [20, 0, 20, 30],
        [10, 0.5, 15, 25],
        [30, 4.9, 35, 45],
        [15, 6, 25, 35],
    ])(
        'for %s minutes to prepare and %s to ride is %s–%s min',
        (preparing, riding, earliest, latest) => {
            const preparation = minutes(preparing);
            const ride = minutes(riding);

            const [from, to] = deliveryTimeRange(preparation, ride);

            expect(from.milliseconds / 60_000).toBe(earliest);
            expect(to.milliseconds / 60_000).toBe(latest);
        },
    );
});

describe('a delivery quote', () => {
    const vesa = sampleRestaurant(SampleRestaurantId.PizzeriaVesa)!;

    it('is given up to 7 km from the restaurant, with the fee for the distance', () => {
        const sixKilometresEast = GeoPoint.at(41.3265, 19.8065 + 6000 / 83_540);
        const place = { position: sixKilometresEast, city: City.Tirana };

        const quote = deliveryQuote(vesa, place);

        expect(quote?.distance).toBeCloseTo(6000, -1);
        expect(quote?.fee).toBe(350);
    });

    it.each<[string, number, City]>([
        ['more than 7 km away', 7500, City.Tirana],
        ['in another city', 500, City.Durres],
    ])('is not given %s', (_case, metresEast, city) => {
        const position = GeoPoint.at(41.3265, 19.8065 + metresEast / 83_540);
        const place = { position, city };

        const quote = deliveryQuote(vesa, place);

        expect(quote).toBeUndefined();
    });
});

describe('whether a restaurant is open', () => {
    const vesa = sampleRestaurant(SampleRestaurantId.PizzeriaVesa)!.restaurant;

    it('is open, until it closes', () => {
        const now = tiraneAt(19, 12);

        const openness = opennessAt(vesa, now);

        const closesAt = tiraneAt(23, 0);
        expect(openness).toEqual({ isOpen: true, closesAt });
    });

    it('is closed, until it next opens', () => {
        const now = tiraneAt(23, 30);

        const openness = opennessAt(vesa, now);

        const opensAt = tiraneAt(11, 0, 4);
        expect(openness).toEqual({ isOpen: false, opensAt });
    });

    it('lists open restaurants first, then closed ones, the soonest to open first', () => {
        const open: Openness = { isOpen: true, closesAt: at(5000) };
        const alsoOpen: Openness = { isOpen: true, closesAt: at(1000) };
        const opensLater: Openness = { isOpen: false, opensAt: at(9000) };
        const opensSooner: Openness = { isOpen: false, opensAt: at(2000) };
        const listed = [opensLater, open, opensSooner, alsoOpen];

        const sorted = listed.toSorted(byOpenFirst);

        expect(sorted).toEqual([open, alsoOpen, opensSooner, opensLater]);
    });
});

describe('search', () => {
    it.each<[string, string]>([
        ['Fërgesë', 'fergese'],
        ['  BYREK   with  Spinach ', 'byrek with spinach'],
        ['Kulaç', 'kulac'],
        ['Bowl & Leaf', 'bowl & leaf'],
    ])('compares %j as %j', (text, expected) => {
        const compared = searchable(text);

        expect(compared).toBe(expected);
    });

    it.each<[string, string, boolean]>([
        ['Fërgesë', 'fergese', true],
        ['Byrek with spinach', 'spinach', true],
        ['Pepperoni pizza', 'pizza', true],
        ['Pepperoni pizza', 'burger', false],
        ['Pepperoni pizza', '', false],
    ])('matches %j against %j: %s', (name, searched, isExpected) => {
        const isFound = isMatch(name, searched);

        expect(isFound).toBe(isExpected);
    });
});
