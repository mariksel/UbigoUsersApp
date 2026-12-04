import { describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { toCustomerId } from '../../domain/account/customer-id';
import { GroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import type { GroupOrderId } from '../../domain/group-orders/group-order-id';
import { toGroupOrderId } from '../../domain/group-orders/group-order-id';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { PartStatus } from '../../domain/orders/parts/part-status';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { Duration } from '../../domain/system/time/duration';
import { DEMO_CUSTOMER_ID } from '../account/persisted-account';
import { FakeSignedInCustomer } from '../account/signed-in-customer';
import { FakeGroupOrdersApi } from '../group-orders/fake-group-orders-api';
import { StubRestaurantsApi } from '../group-orders/group-orders.testing';
import { valueOf } from './arrangements.testing';
import type { ITestDeliveries } from './delivery-parts.testing';
import { testDeliveries } from './delivery-parts.testing';
import { FakeDeliveryPartsApi } from './fake-delivery-parts-api';
import { GroupOrdersOrderGroups } from './group-orders-order-groups';
import { placing, signIn } from './orders.testing';

const HOST = DEMO_CUSTOMER_ID;
const FRIEND = toCustomerId('friend');
const STRANGER = toCustomerId('stranger');
const ANSWER = Duration.ofSeconds(45);
const NOWHERE = toGroupOrderId('nowhere');
const GONE = toOrderId('gone');
const FRACTIONS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];

interface ITestFollowing {
    readonly test: ITestDeliveries;
    readonly groupOrders: FakeGroupOrdersApi;
    readonly deliveries: FakeDeliveryPartsApi;
    readonly groupOrderId: GroupOrderId;
}

/**
 * The host's group order, started and joined by a friend, over the Group Orders fake on the
 * same storage as the Orders fakes, with the deliveries fake reaching it through Orders' seam.
 */
async function joined(): Promise<ITestFollowing> {
    const test = testDeliveries();
    await signIn(test, FRIEND);
    await signIn(test, STRANGER);
    await signIn(test, HOST);
    const customers = new FakeSignedInCustomer(test.backend, test.sessions);
    const restaurants = new StubRestaurantsApi();
    const random = new FixedRandomSource(FRACTIONS);
    const groupOrders = new FakeGroupOrdersApi(
        test.backend,
        customers,
        restaurants,
        test.clock,
        random,
    );
    const groups = new GroupOrdersOrderGroups(groupOrders);
    const deliveries = new FakeDeliveryPartsApi(
        test.orders,
        test.backend,
        test.clock,
        random,
        test.routes,
        groups,
    );
    const request = { idempotencyKey: toIdempotencyKey('start-1') };
    const started = await groupOrders.startGroupOrder(request);
    const groupOrder = valueOf(started);
    await groupOrders.joinAs(FRIEND, groupOrder.joinToken);
    return { test, groupOrders, deliveries, groupOrderId: groupOrder.id };
}

/** The group order placed by its host as an order from Byrektore Lulja. */
async function placed(following: ITestFollowing): Promise<OrderId> {
    const { test, groupOrders, groupOrderId } = following;
    const request = placing();
    const result = await test.orders.placeOrder(request);
    const orderId = valueOf(result).order.id;
    await groupOrders.markPlacedAs(HOST, groupOrderId, orderId);
    return orderId;
}

describe('a friend following a placed group order through Orders (U231, U233)', () => {
    it("reads the host's order: its status, arrival and parts", async () => {
        const following = await joined();
        const orderId = await placed(following);
        await signIn(following.test, FRIEND);

        const result = await following.deliveries.getGroupOrderProgress(following.groupOrderId);

        const progress = valueOf(result);
        const statuses = progress.parts.map(({ version }) => version?.status);
        expect(progress.orderId).toBe(orderId);
        expect(progress.status).toBe(OrderStatus.AwaitingAcceptance);
        expect(progress.estimatedDeliveryAt).not.toBeNull();
        expect(statuses).toEqual([PartStatus.Waiting]);
    });

    it('follows the order as it goes on the clock', async () => {
        const following = await joined();
        await placed(following);
        await signIn(following.test, FRIEND);
        following.test.clock.advanceBy(ANSWER);

        const result = await following.deliveries.getGroupOrderProgress(following.groupOrderId);

        const progress = valueOf(result);
        const now = following.test.clock.now();
        expect(progress.status).toBe(OrderStatus.Preparing);
        expect(progress.asOf).toEqual(now);
    });

    it('is open to the host too', async () => {
        const following = await joined();
        const orderId = await placed(following);

        const result = await following.deliveries.getGroupOrderProgress(following.groupOrderId);

        expect(valueOf(result).orderId).toBe(orderId);
    });

    it.each([
        ['not one of its members', STRANGER, true, GroupOrderFailure.NotMember],
        ['before the host places it', FRIEND, false, GroupOrderFailure.NotPlaced],
    ])('is refused to a customer %s', async (_name, reader, isPlaced, code) => {
        const following = await joined();
        await (isPlaced ? placed(following) : Promise.resolve());
        await signIn(following.test, reader);

        const result = await following.deliveries.getGroupOrderProgress(following.groupOrderId);

        expect(result).toEqual({ isOk: false, code });
    });

    it('is refused for a group order there is not', async () => {
        const following = await joined();

        const result = await following.deliveries.getGroupOrderProgress(NOWHERE);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.NotFound });
    });

    it('is refused when the order it was placed as is no longer there', async () => {
        const test = testDeliveries();
        await signIn(test);
        const groupOrderId = toGroupOrderId('group-1');
        test.groups.placed = [[HOST, groupOrderId, GONE]];

        const result = await test.deliveries.getGroupOrderProgress(groupOrderId);

        expect(result).toEqual({ isOk: false, code: OrderFailure.NotFound });
    });

    it('is refused with no one signed in', async () => {
        const following = await joined();
        await placed(following);
        await following.test.sessions.clearSession();

        const result = await following.deliveries.getGroupOrderProgress(following.groupOrderId);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('honours "fail the next call", then reads as before', async () => {
        const following = await joined();
        await placed(following);
        following.test.backend.failNextCall();

        const failed = await following.deliveries.getGroupOrderProgress(following.groupOrderId);
        const again = await following.deliveries.getGroupOrderProgress(following.groupOrderId);

        expect(failed).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(again.isOk).toBe(true);
    });
});
