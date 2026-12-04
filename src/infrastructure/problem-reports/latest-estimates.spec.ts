import { describe, expect, it } from 'vitest';

import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import type { Instant } from '../../domain/system/time/instant';
import { OrdersLatestEstimates } from './latest-estimates';

const ORDER_ID = toOrderId('order-1');

describe("latest delivery estimates, from Orders' fakes", () => {
    it('are what the Orders fake gives for the order', async () => {
        const asked: OrderId[] = [];
        const latestEstimateOf = (orderId: OrderId): Promise<Instant | undefined> => {
            asked.push(orderId);
            return Promise.resolve(MANUAL_CLOCK_START);
        };
        const estimates = new OrdersLatestEstimates({ latestEstimateOf });

        const latest = await estimates.latestEstimateOf(ORDER_ID);

        expect([latest, asked]).toEqual([MANUAL_CLOCK_START, [ORDER_ID]]);
    });
});
