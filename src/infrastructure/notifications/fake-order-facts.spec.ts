import { afterEach, describe, expect, it } from 'vitest';

import { DeclineReason } from '../../domain/orders/decline-reason';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { Duration } from '../../domain/system/time/duration';
import { arrangements, slotAt } from '../orders/arrangements.testing';
import type { ITestDeliveries } from '../orders/delivery-parts.testing';
import { FRIES, placingDelivery, testDeliveries } from '../orders/delivery-parts.testing';
import { ORDER_EXTRAS_STORE } from '../orders/order-extras-store';
import { QOFTE, signIn, ZGARA_ORDER } from '../orders/orders.testing';
import { NO_EXTRAS, persistedOrderExtras } from '../orders/persisted-order-extras';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { FakeOrderFacts } from './fake-order-facts';

const ZGARA = toRestaurantId('zgara-e-agimit');
const KODRA = toRestaurantId('kodra-burger-co');
const ANSWER = Duration.ofSeconds(45);
const OPENED: IndexedDbFakeBackendData[] = [];

interface ITestFacts {
    readonly test: ITestDeliveries;
    readonly facts: FakeOrderFacts;
}

async function testFacts(): Promise<ITestFacts> {
    const test = testDeliveries();
    OPENED.push(test.backend);
    await signIn(test);
    const facts = new FakeOrderFacts(test.backend, test.orders, test.deliveries, test.clock);
    return { test, facts };
}

/** Places a delivery from Zgara e Agimit, which declines, and Kodra Burger Co., which accepts. */
async function placedZgaraAndKodra(test: ITestDeliveries): Promise<OrderId> {
    const request = placingDelivery([
        [ZGARA, [QOFTE]],
        [KODRA, [FRIES]],
    ]);
    const placed = await test.deliveries.placeDelivery(request);
    if (!placed.isOk) {
        throw new Error(`The delivery was not placed: ${placed.code}.`);
    }
    return placed.value.orderId;
}

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe('what the push service reads of an order', () => {
    it('finds a declined part once its restaurant has answered', async () => {
        const { test, facts } = await testFacts();
        const orderId = await placedZgaraAndKodra(test);
        const before = await facts.declinedParts(orderId);

        test.clock.advanceBy(ANSWER);
        const after = await facts.declinedParts(orderId);

        expect(before).toEqual([]);
        expect(after).toMatchObject([
            {
                orderId,
                index: 0,
                restaurantName: 'Zgara e Agimit',
                reason: DeclineReason.KitchenBusy,
            },
        ]);
    });

    it('finds no part once every part has dropped, as the order is then declined', async () => {
        const { test, facts } = await testFacts();
        const orderId = await placedZgaraAndKodra(test);
        const answered = await test.deliveries.answerPartNow(orderId, KODRA, false);

        test.clock.advanceBy(ANSWER);
        const declined = await facts.declinedParts(orderId);

        expect(answered.isOk).toBe(true);
        expect(declined).toEqual([]);
    });

    it('finds no parts of an order from one restaurant, or of one not found', async () => {
        const { test, facts } = await testFacts();
        const placed = await test.orders.placeOrder(ZGARA_ORDER);
        const orderId = placed.isOk ? placed.value.order.id : toOrderId('none');
        test.clock.advanceBy(ANSWER);

        const single = await facts.declinedParts(orderId);
        const unknownId = toOrderId('unknown');
        const unknown = await facts.declinedParts(unknownId);

        expect(single).toEqual([]);
        expect(unknown).toEqual([]);
    });

    it('tells whether an order is scheduled, from its arrangements', async () => {
        const { test, facts } = await testFacts();
        const scheduled = toOrderId('order-scheduled');
        const slot = slotAt(19);
        const extras = { ...NO_EXTRAS, arrangements: arrangements({ slot }) };
        const record = persistedOrderExtras(scheduled, extras);
        await test.backend.store(ORDER_EXTRAS_STORE).put(record);

        const isScheduled = await facts.isScheduled(scheduled);
        const nowId = toOrderId('order-now');
        const isOtherScheduled = await facts.isScheduled(nowId);

        expect(isScheduled).toBe(true);
        expect(isOtherScheduled).toBe(false);
    });

    it("names an order's restaurant, or none for an order not found", async () => {
        const { test, facts } = await testFacts();
        const orderId = await placedZgaraAndKodra(test);

        const name = await facts.restaurantNameOf(orderId);
        const missingId = toOrderId('unknown');
        const none = await facts.restaurantNameOf(missingId);

        expect(name).toBe('Zgara e Agimit');
        expect(none).toBeNull();
    });
});
