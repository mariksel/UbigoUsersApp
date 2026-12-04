import { describe, expect, it } from 'vitest';

import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { Duration } from '../../domain/system/time/duration';
import { Instant } from '../../domain/system/time/instant';
import type { IPlannedStop, IStopToTime } from './delivery-plan';
import { timeStops } from './delivery-plan';

const SET_OFF = Instant.ofEpochMilliseconds(1_796_299_200_000);
const minutes = (count: number): Duration => Duration.ofMinutes(count);

/** The moment some minutes after setting off, or before it for a negative count. */
function at(count: number): Instant {
    const size = Math.abs(count);
    const length = minutes(size);
    return count < 0 ? SET_OFF.minus(length) : SET_OFF.plus(length);
}

function stop(id: string, readyFrom: number, startedAt: Instant | null = null): IStopToTime {
    return {
        restaurantId: toRestaurantId(id),
        readyFrom: at(readyFrom),
        preparationTime: minutes(10),
        startedAt,
    };
}

/** The times of a planned stop, by minutes after setting off. */
function times({ arriveAt, pickUpAt, preparationStartsAt }: IPlannedStop): readonly number[] {
    return [arriveAt, pickUpAt, preparationStartsAt].map((moment) => {
        const sinceSetOff = moment.epochMilliseconds - SET_OFF.epochMilliseconds;
        return sinceSetOff / Duration.ofMinutes(1).milliseconds;
    });
}

const RIDES = [minutes(4), minutes(3), minutes(5)];

describe('timing the stops of a ride', () => {
    it('collects on arrival and starts each restaurant so its food is ready then', () => {
        const stops = [stop('a', 2), stop('b', 5)];

        const timed = timeStops(SET_OFF, stops, RIDES);

        const planned = timed.stops.map(times);
        const deliveredAt = at(12);
        expect(planned).toEqual([
            [4, 4, -6],
            [7, 7, -3],
        ]);
        expect(timed.deliveredAt).toEqual(deliveredAt);
    });

    it('waits at a stop until its food can be ready, and leaves from there', () => {
        const stops = [stop('a', 20), stop('b', 5)];

        const timed = timeStops(SET_OFF, stops, RIDES);

        const planned = timed.stops.map(times);
        const deliveredAt = at(28);
        expect(planned).toEqual([
            [4, 20, 10],
            [23, 23, 13],
        ]);
        expect(timed.deliveredAt).toEqual(deliveredAt);
    });

    it('keeps the start of a restaurant that has started preparing', () => {
        const started = at(-1);
        const stops = [stop('a', 9, started)];
        const rides = [minutes(4), minutes(5)];

        const timed = timeStops(SET_OFF, stops, rides);

        const planned = timed.stops.map(times);
        expect(planned).toEqual([[4, 9, -1]]);
    });

    it('rides straight to the address with no stops left', () => {
        const rides = [minutes(6)];

        const timed = timeStops(SET_OFF, [], rides);

        const deliveredAt = at(6);
        expect(timed.stops).toEqual([]);
        expect(timed.deliveredAt).toEqual(deliveredAt);
    });

    it.each<[string, readonly Duration[]]>([
        ['a stop', []],
        ['the address', [minutes(4)]],
    ])('needs a ride to %s', (_name, rides) => {
        const stops = [stop('a', 0)];

        const timing = (): unknown => timeStops(SET_OFF, stops, rides);

        expect(timing).toThrow(RangeError);
    });
});
