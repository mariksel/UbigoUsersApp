import { describe, expect, it } from 'vitest';

import { Duration } from '../../domain/system/time/duration';
import { rideTime } from '../restaurants/delivery-rules';
import { SAMPLE_RESTAURANTS, SampleRestaurantId } from '../restaurants/sample-restaurants';
import { tirane } from './arrangements.testing';
import { ANSWER_DELAY } from './order-timeline';
import { DEMO_HOME_ADDRESS } from './sample-orders';
import { kitchenOf, soonestDone } from './slot-reach';

const LULJA = SAMPLE_RESTAURANTS.find(
    (sample) => sample.restaurant.id === SampleRestaurantId.ByrektoreLulja,
)!;
const HOME = DEMO_HOME_ADDRESS.position;

describe('a sample restaurant as a kitchen to reach a slot from', () => {
    it('rides in a straight line to the address', () => {
        const distance = LULJA.restaurant.position.straightLineMetresTo(HOME);
        const ride = rideTime(distance);

        const kitchen = kitchenOf(LULJA, HOME);

        expect(kitchen.ride).toEqual(ride);
        expect(kitchen.preparationTime).toEqual(LULJA.preparationTime);
        expect(kitchen.openingHours).toBe(LULJA.restaurant.openingHours);
    });

    it('rides nowhere for pickup', () => {
        const kitchen = kitchenOf(LULJA, null);

        const none = Duration.ofMilliseconds(0);
        expect(kitchen.ride).toEqual(none);
    });

    it('has a pickup order ready once answered and prepared', () => {
        const now = tirane(13);

        const done = soonestDone([LULJA], null, now);

        const expected = tirane(13, 10).plus(ANSWER_DELAY);
        expect(done).toEqual(expected);
    });
});
