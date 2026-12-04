import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { IPlaceOrderRequest } from '../../application-core/orders/order-request';
import { Address } from '../../domain/addresses/address';
import { HandoverFailure } from '../../domain/orders/handover-failure';
import { IdCheck } from '../../domain/orders/id-check';
import type { OrderArrangements } from '../../domain/orders/order-arrangements';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { PickupFailure } from '../../domain/orders/pickup-failure';
import { ScheduleFailure } from '../../domain/orders/schedule-failure';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toCount } from '../../domain/system/math/math';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { formatTimeOfDay } from '../../domain/system/time/tirane-time';
import { FakeSignedInCustomer } from '../account/signed-in-customer';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import { arrangements, PICKUP, slotAt, tirane, valueOf } from './arrangements.testing';
import { FakeOrderArrangementsApi } from './fake-order-arrangements-api';
import { ORDER_EXTRAS_STORE } from './order-extras-store';
import type { ITestOrders } from './orders.testing';
import {
    BYREK,
    DURRES_ADDRESS,
    placing,
    signIn,
    SOMEONE_ELSE,
    testOrders,
} from './orders.testing';
import { DEMO_HOME_ADDRESS } from './sample-orders';
import { NO_EXTRAS, persistedOrderExtras } from './persisted-order-extras';

const ONE_PM = tirane(13);
const TWO_PM = tirane(14);
const READY_AFTER = Duration.ofSeconds(645);
const READY_AT = ONE_PM.plus(READY_AFTER);
const LULJA_ONLY = List([SampleRestaurantId.ByrektoreLulja]);
const PETULLA = { ...BYREK, menuItemId: toMenuItemId('lulja-petulla') };
const HOME = DEMO_HOME_ADDRESS.position;
const ONE_MINUTE = Duration.ofMinutes(1);
/** The flat next to the demo customer's home: the same building, another apartment. */
const NEXT_DOOR = Address.create({
    position: HOME,
    city: DEMO_HOME_ADDRESS.city,
    street: DEMO_HOME_ADDRESS.street,
    houseNumber: DEMO_HOME_ADDRESS.houseNumber,
    floor: DEMO_HOME_ADDRESS.floor,
    apartment: 'Next door',
    instructions: null,
    label: null,
});

interface ITestArrangementsApi {
    readonly test: ITestOrders;
    readonly api: FakeOrderArrangementsApi;
}

interface IPlacedArrangements extends ITestArrangementsApi {
    readonly orderId: OrderId;
}

async function signedIn(start?: Instant): Promise<ITestArrangementsApi> {
    const test = testOrders(undefined, start);
    await signIn(test);
    const customers = new FakeSignedInCustomer(test.backend, test.sessions);
    const api = new FakeOrderArrangementsApi(test.backend, test.clock, test.orders, customers);
    return { test, api };
}

function arranged(chosen: OrderArrangements): IPlaceOrderRequest {
    const request = placing();
    return { ...request, arrangements: chosen };
}

async function placedWith(request: IPlaceOrderRequest): Promise<IPlacedArrangements> {
    const setUp = await signedIn();
    const result = await setUp.test.orders.placeOrder(request);
    const snapshot = valueOf(result);
    return { ...setUp, orderId: snapshot.order.id };
}

async function statusOf(test: ITestOrders, orderId: OrderId): Promise<OrderStatus> {
    const result = await test.orders.getOrder(orderId);
    const snapshot = valueOf(result);
    return snapshot.version.status();
}

describe('the slots offered', () => {
    it('run from 30 minutes ahead to the last before closing', async () => {
        const { api } = await signedIn();

        const result = await api.offeredSlots(LULJA_ONLY, HOME);

        const slots = valueOf(result);
        const times = slots.map((slot) => formatTimeOfDay(slot.start));
        const first = times.first();
        const last = times.last();
        expect(first).toBe('13:30');
        expect(last).toBe('21:45');
    });

    it("fall within every restaurant's hours", async () => {
        const { api } = await signedIn();
        const ids = List([SampleRestaurantId.ByrektoreLulja, SampleRestaurantId.MiraSweets]);

        const result = await api.offeredSlots(ids, HOME);

        const slots = valueOf(result);
        const last = slots.last();
        const lastTime = last === undefined ? undefined : formatTimeOfDay(last.start);
        expect(lastTime).toBe('17:45');
    });

    it.each<[string, List<RestaurantId>, string]>([
        ['no restaurant', List(), OrderFailure.NoItems],
        [
            'an unknown restaurant',
            List([toRestaurantId('nowhere')]),
            OrderFailure.RestaurantNotFound,
        ],
    ])('are refused for %s', async (_name, ids, code) => {
        const { api } = await signedIn();

        const result = await api.offeredSlots(ids, HOME);

        expect(result).toEqual({ isOk: false, code });
    });

    it('leave out those the kitchen cannot reach, for a pickup order', async () => {
        const { api } = await signedIn();
        const hana = List([SampleRestaurantId.HanaSushiBar]);

        const result = await api.offeredSlots(hana, null);

        const first = valueOf(result).first();
        const firstTime = first === undefined ? undefined : formatTimeOfDay(first.start);
        expect(firstTime).toBe('13:45');
    });

    it('leave out those the driver cannot reach, for a delivery', async () => {
        const { api } = await signedIn();
        const hana = List([SampleRestaurantId.HanaSushiBar]);
        const forPickup = await api.offeredSlots(hana, null);
        const forDelivery = await api.offeredSlots(hana, HOME);

        const pickupSlots = valueOf(forPickup);
        const deliverySlots = valueOf(forDelivery);

        expect(deliverySlots.size).toBeLessThanOrEqual(pickupSlots.size);
        expect(deliverySlots.first()?.start.isBefore(pickupSlots.first()!.start)).toBe(false);
    });

    it('start once a restaurant closed now has opened and can have the order ready', async () => {
        const fiveAm = tirane(5);
        const { api } = await signedIn(fiveAm);

        const result = await api.offeredSlots(LULJA_ONLY, null);

        const first = valueOf(result).first();
        const firstTime = first === undefined ? undefined : formatTimeOfDay(first.start);
        expect(firstTime).toBe('06:15');
    });

    it('fail when the next call is made to fail', async () => {
        const { test, api } = await signedIn();
        test.backend.failNextCall();

        const result = await api.offeredSlots(LULJA_ONLY, HOME);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});

describe('a scheduled order', () => {
    const atSeven = slotAt(19);
    const atSevenArrangements = arrangements({ slot: atSeven });
    const scheduled = arranged(atSevenArrangements);

    it('keeps its slot and is due as the slot starts', async () => {
        const { test, api, orderId } = await placedWith(scheduled);

        const result = await api.getArrangements(orderId);

        const details = valueOf(result);
        const order = await test.orders.getOrder(orderId);
        const snapshot = valueOf(order);
        expect(details.arrangements.slot).toEqual(atSeven);
        expect(details.pickup).toBeNull();
        expect(snapshot.version.estimatedDeliveryAt).toEqual(atSeven.start);
    });

    it('waits for the restaurant until it is asked, 15 minutes before preparing', async () => {
        const { test, orderId } = await placedWith(scheduled);
        const beforeAsking = tirane(18, 30);
        test.clock.setTo(beforeAsking);

        const status = await statusOf(test, orderId);

        expect(status).toBe(OrderStatus.AwaitingAcceptance);
    });

    it('can be cancelled until the restaurant answers', async () => {
        const { test, orderId } = await placedWith(scheduled);
        const beforeAsking = tirane(18, 29);
        test.clock.setTo(beforeAsking);

        const result = await test.orders.cancelOrder(orderId);

        const snapshot = valueOf(result);
        const status = snapshot.version.status();
        expect(status).toBe(OrderStatus.Cancelled);
    });

    it.each<[string, number, number, string]>([
        ['too soon', 13, 15, ScheduleFailure.TooSoon],
        ['after closing', 22, 0, ScheduleFailure.OutsideOpeningHours],
        ['for tomorrow', 37, 0, ScheduleFailure.NotToday],
    ])('is refused %s', async (_name, hour, minute, code) => {
        const { test } = await signedIn();
        const slot = slotAt(hour, minute);
        const chosen = arrangements({ slot });
        const request = arranged(chosen);

        const result = await test.orders.placeOrder(request);

        expect(result).toEqual({ isOk: false, code });
    });

    it('is refused for a slot the kitchen cannot reach, as too soon', async () => {
        const fiveAm = tirane(5);
        const { test } = await signedIn(fiveAm);
        const slot = slotAt(6);
        const chosen = arrangements({ slot });
        const request = arranged(chosen);

        const result = await test.orders.placeOrder(request);

        expect(result).toEqual({ isOk: false, code: ScheduleFailure.TooSoon });
    });

    it('is taken from a restaurant closed now, for a slot after it opens', async () => {
        const fiveAm = tirane(5);
        const { test } = await signedIn(fiveAm);
        const slot = slotAt(7);
        const chosen = arrangements({ slot });
        const request = arranged(chosen);

        const result = await test.orders.placeOrder(request);

        expect(result.isOk).toBe(true);
    });
});

describe('a pickup order', () => {
    it('is priced with no delivery fee, wherever the customer is', async () => {
        const { test } = await signedIn();
        const pickup = arranged(PICKUP);
        const request: IPlaceOrderRequest = { ...pickup, deliveryAddress: DURRES_ADDRESS };

        const result = await test.orders.placeOrder(request);

        const snapshot = valueOf(result);
        expect(snapshot.order.prices.deliveryFee).toBe(0);
    });

    it('gives where and when to collect it', async () => {
        const pickup = arranged(PICKUP);
        const { api, orderId } = await placedWith(pickup);

        const result = await api.getArrangements(orderId);

        const details = valueOf(result);
        expect(details.pickup).toMatchObject({
            restaurantName: 'Byrektore Lulja',
            readyAt: READY_AT,
        });
        expect(details.idCheck).toBe(IdCheck.NotNeeded);
    });

    it('is ready for pickup, then collected when the restaurant marks it', async () => {
        const pickup = arranged(PICKUP);
        const { test, api, orderId } = await placedWith(pickup);
        test.clock.setTo(READY_AT);
        const ready = await statusOf(test, orderId);

        const collected = await api.markCollected(orderId);

        const after = await statusOf(test, orderId);
        expect(ready).toBe(OrderStatus.ReadyForPickup);
        expect(collected.isOk).toBe(true);
        expect(after).toBe(OrderStatus.Collected);
    });

    it('cannot be marked collected before it is ready', async () => {
        const pickup = arranged(PICKUP);
        const { api, orderId } = await placedWith(pickup);

        const collected = await api.markCollected(orderId);

        expect(collected).toEqual({ isOk: false, code: PickupFailure.NotReady });
    });

    it('is the only kind that can be marked collected', async () => {
        const delivery = placing();
        const { api, orderId } = await placedWith(delivery);

        const collected = await api.markCollected(orderId);

        expect(collected).toEqual({ isOk: false, code: PickupFailure.NotPickup });
    });
});

describe("an order's arrangements", () => {
    it('are a delivery as soon as possible for an order placed with none', async () => {
        const delivery = placing();
        const { api, orderId } = await placedWith(delivery);

        const result = await api.getArrangements(orderId);

        const details = valueOf(result);
        expect(details.arrangements).toEqual(NO_EXTRAS.arrangements);
        expect(details.withheldLines.size).toBe(0);
    });

    it("cannot be read for an order that is not the customer's", async () => {
        const { api } = await signedIn();
        const orderId = toOrderId('someone-elses');

        const result = await api.getArrangements(orderId);

        expect(result).toEqual({ isOk: false, code: OrderFailure.NotFound });
    });

    it('cannot be read when the next call is made to fail', async () => {
        const { test, api } = await signedIn();
        const orderId = toOrderId('someone-elses');
        test.backend.failNextCall();

        const result = await api.getArrangements(orderId);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });

    it('cannot be read with no one signed in', async () => {
        const { test, api } = await signedIn();
        const orderId = toOrderId('someone-elses');
        await test.sessions.clearSession();

        const result = await api.getArrangements(orderId);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('are refused when leaving a cash order at the door', async () => {
        const { test } = await signedIn();
        const atDoor = arrangements({ isLeftAtDoor: true });
        const request = arranged(atDoor);

        const result = await test.orders.placeOrder(request);

        expect(result).toEqual({ isOk: false, code: HandoverFailure.LeaveAtDoorWithCash });
    });
});

describe('the default for leave at the door', () => {
    /** Places an order to an address and stores whether it was left at the door. */
    async function placedTo(
        setUp: ITestArrangementsApi,
        key: string,
        isLeftAtDoor: boolean,
        deliveryAddress = DEMO_HOME_ADDRESS,
    ): Promise<void> {
        const request: IPlaceOrderRequest = {
            ...placing(undefined, undefined, key),
            deliveryAddress,
        };
        const result = await setUp.test.orders.placeOrder(request);
        const { order } = valueOf(result);
        const chosen = arrangements({ isLeftAtDoor });
        const record = persistedOrderExtras(order.id, { ...NO_EXTRAS, arrangements: chosen });
        await setUp.test.backend.store(ORDER_EXTRAS_STORE).put(record);
        setUp.test.clock.advanceBy(ONE_MINUTE);
    }

    it('is off for an address the customer has had nothing delivered to', async () => {
        const setUp = await signedIn();

        const result = await setUp.api.leaveAtDoorDefault(DEMO_HOME_ADDRESS);

        expect(result).toEqual({ isOk: true, value: false });
    });

    it("is the address's last choice", async () => {
        const setUp = await signedIn();
        await placedTo(setUp, 'key-1', false);
        await placedTo(setUp, 'key-2', true);

        const result = await setUp.api.leaveAtDoorDefault(DEMO_HOME_ADDRESS);

        expect(result).toEqual({ isOk: true, value: true });
    });

    it('is not taken from another address', async () => {
        const setUp = await signedIn();
        await placedTo(setUp, 'key-1', true, NEXT_DOOR);

        const result = await setUp.api.leaveAtDoorDefault(DEMO_HOME_ADDRESS);

        expect(result).toEqual({ isOk: true, value: false });
    });

    it("is not taken from another customer's orders", async () => {
        const setUp = await signedIn();
        await placedTo(setUp, 'key-1', true);
        await signIn(setUp.test, SOMEONE_ELSE);

        const result = await setUp.api.leaveAtDoorDefault(DEMO_HOME_ADDRESS);

        expect(result).toEqual({ isOk: true, value: false });
    });

    it('needs sign-in', async () => {
        const { test, api } = await signedIn();
        await test.sessions.clearSession();

        const result = await api.leaveAtDoorDefault(DEMO_HOME_ADDRESS);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails when the next call is made to fail', async () => {
        const { test, api } = await signedIn();
        test.backend.failNextCall();

        const result = await api.leaveAtDoorDefault(DEMO_HOME_ADDRESS);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});

describe("an order's ID check", () => {
    /** An order whose second line is, as the fake keeps it, an 18+ item. */
    async function with18Plus(): Promise<IPlacedArrangements> {
        const twoLines = placing(SampleRestaurantId.ByrektoreLulja, [BYREK, PETULLA]);
        const setUp = await placedWith(twoLines);
        const ageRestrictedLines = [toCount(1)];
        const handover = { ageRestrictedLines, isIdCheckFailing: false };
        const record = persistedOrderExtras(setUp.orderId, { ...NO_EXTRAS, handover });
        const extras = setUp.test.backend.store(ORDER_EXTRAS_STORE);
        await extras.put(record);
        return setUp;
    }

    it('passes at handover', async () => {
        const { test, api, orderId } = await with18Plus();
        test.clock.setTo(TWO_PM);

        const result = await api.getArrangements(orderId);

        const details = valueOf(result);
        expect(details.idCheck).toBe(IdCheck.Passed);
        expect(details.withheldLines.size).toBe(0);
    });

    it('fails at handover when Demo makes it fail, and the 18+ items are taken off', async () => {
        const { test, api, orderId } = await with18Plus();

        const failing = await api.failIdCheck(orderId);

        test.clock.setTo(TWO_PM);
        const result = await api.getArrangements(orderId);
        const details = valueOf(result);
        expect(failing.isOk).toBe(true);
        expect(details.idCheck).toBe(IdCheck.Failed);
        expect(details.withheldLines.size).toBe(1);
    });

    it('is made at the counter for a pickup order, and without ID the 18+ items stay', async () => {
        const twoLines = placing(SampleRestaurantId.ByrektoreLulja, [BYREK, PETULLA]);
        const pickup = { ...twoLines, arrangements: PICKUP };
        const { test, api, orderId } = await placedWith(pickup);
        const handover = { ageRestrictedLines: [toCount(1)], isIdCheckFailing: false };
        const extras = { ...NO_EXTRAS, arrangements: PICKUP, handover };
        const record = persistedOrderExtras(orderId, extras);
        await test.backend.store(ORDER_EXTRAS_STORE).put(record);
        test.clock.setTo(READY_AT);
        const waiting = await api.getArrangements(orderId);

        const failing = await api.failIdCheck(orderId);
        await api.markCollected(orderId);

        const result = await api.getArrangements(orderId);
        const details = valueOf(result);
        expect(valueOf(waiting).idCheck).toBe(IdCheck.Pending);
        expect(failing.isOk).toBe(true);
        expect(details.idCheck).toBe(IdCheck.Failed);
        expect(details.withheldLines.size).toBe(1);
    });

    it('cannot be made to fail for an order with no 18+ items', async () => {
        const delivery = placing();
        const { api, orderId } = await placedWith(delivery);

        const failing = await api.failIdCheck(orderId);

        expect(failing).toEqual({ isOk: false, code: HandoverFailure.NoIdCheck });
    });

    it('cannot be made to fail for an order the fake does not have', async () => {
        const { api } = await signedIn();
        const orderId = toOrderId('nowhere');

        const failing = await api.failIdCheck(orderId);

        expect(failing).toEqual({ isOk: false, code: OrderFailure.NotFound });
    });
});
