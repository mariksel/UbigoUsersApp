import { describe, expect, it } from 'vitest';

import { Duration } from '../../domain/system/time/duration';
import type { RideTimes } from './visit-order';
import { shortestVisitOrder } from './visit-order';

/** Points on a line, by index: where the driver sets off, the stops, then the address. */
function alongALine(...positions: readonly number[]): RideTimes {
    return (from, to) => {
        const start = positions[from] ?? 0;
        const end = positions[to] ?? 0;
        const minutes = Math.abs(end - start);
        return Duration.ofMinutes(minutes);
    };
}

describe('the shortest order to visit stops in', () => {
    it('visits the stops on the way first', () => {
        const rides = alongALine(0, 9, 3, 6, 10);

        const order = shortestVisitOrder(3, rides);

        expect(order).toEqual([2, 3, 1]);
    });

    it('may go back on itself when that is shorter overall', () => {
        const rides = alongALine(5, 0, 6, 1);

        const order = shortestVisitOrder(2, rides);

        expect(order).toEqual([2, 1]);
    });

    it('keeps the order given when routes are equally short', () => {
        const same = (): Duration => Duration.ofMinutes(1);

        const order = shortestVisitOrder(3, same);

        expect(order).toEqual([1, 2, 3]);
    });

    it.each<[number, readonly number[]]>([
        [0, []],
        [1, [1]],
    ])('visits %i stops without choosing', (count, expected) => {
        const rides = alongALine(0, 1, 2);

        const order = shortestVisitOrder(count, rides);

        expect(order).toEqual(expected);
    });
});
