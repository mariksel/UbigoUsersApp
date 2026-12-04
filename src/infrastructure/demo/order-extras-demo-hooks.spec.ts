import { describe, expect, it } from 'vitest';

import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { HandoverFailure } from '../../domain/orders/handover-failure';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { FakeSignedInCustomer } from '../account/signed-in-customer';
import { tirane, valueOf } from '../orders/arrangements.testing';
import type { ITestDeliveries } from '../orders/delivery-parts.testing';
import { testDeliveries } from '../orders/delivery-parts.testing';
import { FakeOrderArrangementsApi } from '../orders/fake-order-arrangements-api';
import { FakeSoldOutApi } from '../orders/fake-sold-out-api';
import { BYREK, placing, signIn } from '../orders/orders.testing';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import { OrderExtrasDemoHooks } from './order-extras-demo-hooks';

const PETULLA = { ...BYREK, menuItemId: toMenuItemId('lulja-petulla') };
const SECOND_LINE = toCount(1);
const RAISED_AT = tirane(13, 2);
const DONE = { isOk: true, value: undefined };
const NOWHERE = toOrderId('nowhere');

interface ITestHooks {
    readonly test: ITestDeliveries;
    readonly hooks: OrderExtrasDemoHooks;
    readonly soldOut: FakeSoldOutApi;
    readonly orderId: OrderId;
}

/** The hooks over the Orders fakes, with a byrek and a petulla from Lulja placed at 13:00. */
async function placedOrder(): Promise<ITestHooks> {
    const test = testDeliveries();
    await signIn(test);
    const { backend, clock, scheduler, orders, sessions, deliveries: parts } = test;
    const random = new FixedRandomSource([0]);
    const soldOut = new FakeSoldOutApi(backend, clock, scheduler, random, orders, parts);
    const customers = new FakeSignedInCustomer(backend, sessions);
    const arrangements = new FakeOrderArrangementsApi(backend, clock, orders, customers);
    const hooks = new OrderExtrasDemoHooks({ orders, soldOut, arrangements, parts });
    const request = placing(SampleRestaurantId.ByrektoreLulja, [BYREK, PETULLA]);
    const placed = await orders.placeOrder(request);
    return { test, hooks, soldOut, orderId: valueOf(placed).order.id };
}

describe("Demo's hooks on the orders' extras", () => {
    it('raises a sold-out prompt with a substitute suitable for the customer (U230)', async () => {
        const { test, hooks, soldOut, orderId } = await placedOrder();
        test.clock.setTo(RAISED_AT);

        const raised = await hooks.raiseSoldOut(orderId, SECOND_LINE);

        const items = await soldOut.getSoldOutItems(orderId);
        const prompt = valueOf(items).prompts.first();
        expect(raised).toEqual(DONE);
        expect(prompt?.isSubstituteAgeRestricted).toBe(false);
    });

    it('passes on the refusals of the fakes beneath', async () => {
        const { hooks, orderId } = await placedOrder();

        const failing = await hooks.failIdCheck(orderId);
        const collected = await hooks.markCollected(orderId);

        expect(failing).toEqual({ isOk: false, code: HandoverFailure.NoIdCheck });
        expect(collected.isOk).toBe(false);
    });

    it("lists an order's parts, and none for an order the fake does not have", async () => {
        const { hooks, orderId } = await placedOrder();

        const parts = await hooks.parts(orderId);
        const none = await hooks.parts(NOWHERE);

        const ids = parts.map((part) => part.restaurantId);
        expect(ids).toEqual([SampleRestaurantId.ByrektoreLulja]);
        expect(none).toEqual([]);
    });
});
