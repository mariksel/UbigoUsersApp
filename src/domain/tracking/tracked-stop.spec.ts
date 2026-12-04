import { describe, expect, it } from 'vitest';

import { PartStatus } from '../orders/parts/part-status';
import { toRestaurantId } from '../system/ids/restaurant-id';
import { GeoPoint } from '../system/places/geo-point';
import { TrackedStop } from './tracked-stop';

const POSITION = GeoPoint.at(41.325, 19.8131);

function stopNamed(restaurantName: string): TrackedStop {
    return TrackedStop.create({
        restaurantId: toRestaurantId('kodra-burger-co'),
        restaurantName,
        position: POSITION,
        status: PartStatus.Waiting,
        readyAt: null,
    });
}

describe('a stop on a tracked delivery', () => {
    it('keeps its restaurant, place and part status, and cannot change', () => {
        const stop = stopNamed('Kodra Burger Co.');

        const isFrozen = Object.isFrozen(stop);
        expect(stop.restaurantName).toBe('Kodra Burger Co.');
        expect(stop.position).toBe(POSITION);
        expect(stop.status).toBe(PartStatus.Waiting);
        expect(isFrozen).toBe(true);
    });

    it('needs a name', () => {
        const making = (): TrackedStop => stopNamed('  ');

        expect(making).toThrow(RangeError);
    });
});
