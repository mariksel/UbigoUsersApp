import { afterEach, describe, expect, it } from 'vitest';

import { toCustomerId } from '../../domain/account/customer-id';
import type { GroupOrder } from '../../domain/group-orders/group-order';
import { GroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import { GroupOrderStatus } from '../../domain/group-orders/group-order-status';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import type { ITestGroupOrders } from '../group-orders/group-orders.testing';
import { signInAs, testGroupOrders, withAccount } from '../group-orders/group-orders.testing';
import { GroupOrdersOrderGroups } from './group-orders-order-groups';

const HOST = toCustomerId('host');
const FRIEND = toCustomerId('friend');
const STRANGER = toCustomerId('stranger');
const ORDER_ID = toOrderId('order-1');
const OTHER_ORDER = toOrderId('order-2');
const DONE = { isOk: true, value: null };
const OPENED: ITestGroupOrders[] = [];

afterEach(async () => {
    const closing = OPENED.splice(0).map((fake) => fake.backend.close());
    await Promise.all(closing);
});

function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}

/** The host's group order, started, which a friend has joined through its link. */
async function joined(): Promise<{ fake: ITestGroupOrders; groupOrder: GroupOrder }> {
    const fake = testGroupOrders();
    OPENED.push(fake);
    await signInAs(fake, HOST, 'Arta', 'Hoxha');
    const request = { idempotencyKey: toIdempotencyKey('start-1') };
    const started = await fake.groupOrders.startGroupOrder(request);
    const groupOrder = valueOf(started);
    await withAccount(fake, FRIEND, 'Besa', 'Kola');
    await fake.groupOrders.joinAs(FRIEND, groupOrder.joinToken);
    return { fake, groupOrder };
}

describe("the Orders fake placing a host's group order (FND-75, FND-100)", () => {
    it('checks it can be placed without changing it, then marks it placed once', async () => {
        const { fake, groupOrder } = await joined();
        const groups = new GroupOrdersOrderGroups(fake.groupOrders);

        const checked = await groups.checkPlacing(HOST, groupOrder.id, ORDER_ID);
        const read = await fake.groupOrders.getGroupOrder(groupOrder.id);
        const marked = await groups.markPlaced(HOST, groupOrder.id, ORDER_ID);
        const again = await groups.markPlaced(HOST, groupOrder.id, ORDER_ID);

        expect(checked).toEqual(DONE);
        expect(valueOf(read).status).toBe(GroupOrderStatus.Open);
        expect([marked, again]).toEqual([DONE, DONE]);
    });

    it('refuses one placed as another order, not the host’s, or not theirs', async () => {
        const { fake, groupOrder } = await joined();
        const groups = new GroupOrdersOrderGroups(fake.groupOrders);
        await groups.markPlaced(HOST, groupOrder.id, ORDER_ID);

        const other = await groups.checkPlacing(HOST, groupOrder.id, OTHER_ORDER);
        const marked = await groups.markPlaced(HOST, groupOrder.id, OTHER_ORDER);
        const friend = await groups.checkPlacing(FRIEND, groupOrder.id, ORDER_ID);
        const stranger = await groups.checkPlacing(STRANGER, groupOrder.id, ORDER_ID);

        expect(other).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
        expect(marked).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
        expect(friend).toEqual({ isOk: false, code: GroupOrderFailure.NotHost });
        expect(stranger).toEqual({ isOk: false, code: GroupOrderFailure.NotFound });
    });
});
