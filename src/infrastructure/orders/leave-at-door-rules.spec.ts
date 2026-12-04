import { describe, expect, it } from 'vitest';

import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import { arrangements, tirane } from './arrangements.testing';
import { DURRES_ADDRESS } from './orders.testing';
import type { IPastHandover } from './leave-at-door-rules';
import { leaveAtDoorDefaultFor } from './leave-at-door-rules';
import { DEMO_HOME_ADDRESS } from './sample-orders';

/** A past order to an address, placed at an hour, left at the door or not, or picked up. */
function pastOrder(
    hour: number,
    isLeftAtDoor: boolean,
    fulfilment: Fulfilment = Fulfilment.Delivery,
    deliveryAddress = DEMO_HOME_ADDRESS,
): IPastHandover {
    const chosen = arrangements({ isLeftAtDoor, fulfilment });
    return { placedAt: tirane(hour), deliveryAddress, arrangements: chosen };
}

describe('the default for leave at the door', () => {
    it.each<[string, readonly IPastHandover[], boolean]>([
        ['off with no past order', [], false],
        ['the latest choice for the address', [pastOrder(10, true), pastOrder(11, false)], false],
        [
            'the latest, whatever the order given',
            [pastOrder(12, true), pastOrder(11, false)],
            true,
        ],
        [
            'not taken from another address',
            [pastOrder(12, true, Fulfilment.Delivery, DURRES_ADDRESS)],
            false,
        ],
        [
            'not taken from a pickup order, which has no door',
            [pastOrder(10, true), pastOrder(11, false, Fulfilment.Pickup)],
            true,
        ],
    ])('is %s', (_case, orders, isExpected) => {
        const isLeftAtDoor = leaveAtDoorDefaultFor(DEMO_HOME_ADDRESS, orders);

        expect(isLeftAtDoor).toBe(isExpected);
    });
});
