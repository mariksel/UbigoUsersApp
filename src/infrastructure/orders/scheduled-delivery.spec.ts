import { describe, expect, it } from 'vitest';

import { toCustomerId } from '../../domain/account/customer-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { slotAt, tirane } from './arrangements.testing';
import type { IDeliveryPlan } from './delivery-plan';
import { ANSWER_DELAY } from './order-timeline';
import { scheduleDelivery } from './scheduled-delivery';
import type { IStoredDelivery } from './stored-delivery';

const PLACED_AT = tirane(13);

/** A route as soon as possible: the driver at 13:02, collecting at 13:12, home at 13:20. */
const AS_SOON_AS_POSSIBLE: IDeliveryPlan = {
    driverAssignedAt: tirane(13, 2),
    stops: [
        {
            restaurantId: toRestaurantId('restaurant-1'),
            arriveAt: tirane(13, 8),
            pickUpAt: tirane(13, 12),
            preparationStartsAt: tirane(13, 2),
        },
    ],
    deliveredAt: tirane(13, 20),
};

const DELIVERY: IStoredDelivery = {
    orderId: toOrderId('order-1'),
    customerId: toCustomerId('customer-1'),
    driverStart: GeoPoint.at(41.33, 19.82),
    parts: [],
    plan: AS_SOON_AS_POSSIBLE,
    addOnKeys: [],
};

describe('a combined delivery scheduled for a slot', () => {
    it('is handed over as the slot starts, its route moved later', () => {
        const slot = slotAt(19);

        const { delivery } = scheduleDelivery(DELIVERY, slot, PLACED_AT);

        const stop = delivery.plan.stops[0];
        expect(delivery.plan.deliveredAt).toEqual(slot.start);
        const pickUpAt = tirane(18, 52);
        expect(stop?.pickUpAt).toEqual(pickUpAt);
    });

    it('asks its restaurants 15 minutes before the first starts preparing', () => {
        const slot = slotAt(19);

        const { answerAt } = scheduleDelivery(DELIVERY, slot, PLACED_AT);

        const expected = tirane(18, 27).plus(ANSWER_DELAY);
        expect(answerAt).toEqual(expected);
    });

    it('is prepared as soon as possible, with its new time, when the slot cannot be reached', () => {
        const slot = slotAt(13, 15);

        const { delivery, answerAt } = scheduleDelivery(DELIVERY, slot, PLACED_AT);

        expect(delivery.plan).toEqual(AS_SOON_AS_POSSIBLE);
        const aMinuteIn = tirane(13, 1);
        const isAskedAtOnce = answerAt.isBefore(aMinuteIn);
        expect(isAskedAtOnce).toBe(true);
    });
});
