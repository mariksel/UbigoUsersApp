import { afterEach, describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { IAddGroupItemRequest } from '../../application-core/group-orders/group-orders-api';
import { RestaurantFailure } from '../../application-core/restaurants/restaurant-failure';
import type { CustomerId } from '../../domain/account/customer-id';
import { toCustomerId } from '../../domain/account/customer-id';
import type { GroupOrder } from '../../domain/group-orders/group-order';
import { MAX_MEMBERS, groupLineKey } from '../../domain/group-orders/group-order';
import { GroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import { GroupOrderStatus } from '../../domain/group-orders/group-order-status';
import { toGroupOrderId } from '../../domain/group-orders/group-order-id';
import type { IGroupRestaurant } from '../../domain/group-orders/group-restaurant';
import { EAST, FAR, FIRST, NORTH, SOUTH } from '../../domain/group-orders/group-orders.testing';
import { toJoinToken } from '../../domain/group-orders/join-token';
import { ItemChoiceFailure } from '../../domain/restaurants/item-choice-failure';
import { CAESAR_SALAD, PEPPERONI } from '../../domain/restaurants/menu.testing';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { GROUP_ORDERS_STORE } from './group-orders-store';
import type { IPersistedGroupOrder } from './persisted-group-order';
import { SAMPLE_GROUP_ORDER_ID } from './sample-group-orders';
import type { ITestGroupOrders } from './group-orders.testing';
import { signInAs, testGroupOrders, withAccount } from './group-orders.testing';

const HOST = toCustomerId('host');
const FRIEND = toCustomerId('friend');
const STRANGER = toCustomerId('stranger');
const START_KEY = toIdempotencyKey('start-1');
const KEY_1 = toIdempotencyKey('add-1');
const KEY_2 = toIdempotencyKey('add-2');
const ONE = toCount(1);
const THREE = toCount(3);
const ORDER_ID = toOrderId('order-1');
const NINE = Array.from({ length: MAX_MEMBERS - 1 }, (_, index) => index);

const OPENED: IndexedDbFakeBackendData[] = [];

/** The value of a result that must have succeeded. */
function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}

/** The Group Orders fake with the host signed in, and the test restaurants known. */
async function hostSignedIn(fake = testGroupOrders()): Promise<ITestGroupOrders> {
    OPENED.push(fake.backend);
    fake.restaurants.has(FIRST, NORTH, SOUTH, EAST, FAR);
    await signInAs(fake, HOST, 'Arta', 'Hoxha');
    return fake;
}

/** The host's group order, started. */
async function started(fake: ITestGroupOrders): Promise<GroupOrder> {
    const request = { idempotencyKey: START_KEY };
    const result = await fake.groupOrders.startGroupOrder(request);
    return valueOf(result);
}

/** The host's group order, which the friend, Besa Kola, has joined through its link. */
async function joined(fake: ITestGroupOrders): Promise<GroupOrder> {
    const groupOrder = await started(fake);
    await withAccount(fake, FRIEND, 'Besa', 'Kola');
    const result = await fake.groupOrders.joinAs(FRIEND, groupOrder.joinToken);
    return valueOf(result);
}

/** A request to add one of an item, a Caesar salad unless told otherwise. */
function adding(
    groupOrder: GroupOrder,
    restaurant: IGroupRestaurant,
    key = KEY_1,
    menuItemId = CAESAR_SALAD.id,
): IAddGroupItemRequest {
    return {
        groupOrderId: groupOrder.id,
        idempotencyKey: key,
        restaurantId: restaurant.restaurantId,
        menuItemId,
        optionIds: [],
        quantity: ONE,
    };
}

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe('starting a group order', () => {
    it('makes the signed-in customer its host, with their name and a join token', async () => {
        const fake = await hostSignedIn();

        const groupOrder = await started(fake);

        const host = groupOrder.members.first();
        const name = host?.name?.full();
        expect(groupOrder.hostId).toBe(HOST);
        expect(name).toBe('Arta Hoxha');
        const now = fake.clock.now();
        expect(host?.joinedAt).toEqual(now);
        expect(groupOrder.joinToken).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    });

    it('gives each group order a join code of its own', async () => {
        const fake = await hostSignedIn();
        const first = await started(fake);

        const result = await fake.groupOrders.startGroupOrder({ idempotencyKey: KEY_2 });

        const second = valueOf(result);
        expect(second.joinToken).not.toBe(first.joinToken);
    });

    it('gives the same group order when started again with one key', async () => {
        const fake = await hostSignedIn();
        const first = await started(fake);

        const again = await started(fake);

        expect(again).toEqual(first);
    });

    it('starts another with another key', async () => {
        const fake = await hostSignedIn();
        const first = await started(fake);
        const request = { idempotencyKey: KEY_2 };

        const result = await fake.groupOrders.startGroupOrder(request);

        expect(valueOf(result).id).not.toBe(first.id);
    });

    it('needs sign-in', async () => {
        const fake = testGroupOrders();
        OPENED.push(fake.backend);
        const request = { idempotencyKey: START_KEY };

        const result = await fake.groupOrders.startGroupOrder(request);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails when Demo says so', async () => {
        const fake = await hostSignedIn();
        fake.backend.failNextCall();
        const request = { idempotencyKey: START_KEY };

        const result = await fake.groupOrders.startGroupOrder(request);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });

    it('keeps it across a restart', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        await fake.backend.close();
        const again = testGroupOrders(fake.factory);
        const restarted = await hostSignedIn(again);

        const result = await restarted.groupOrders.getGroupOrder(groupOrder.id);

        expect(result).toEqual({ isOk: true, value: groupOrder });
    });
});

describe('joining a group order through its link', () => {
    it('adds the signed-in friend, with their name, and tells the watchers', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        const told: GroupOrder[] = [];
        fake.groupOrders.watchGroupOrder(groupOrder.id, (changed) => {
            told.push(changed);
        });
        await signInAs(fake, FRIEND, 'Besa', 'Kola');

        const result = await fake.groupOrders.joinGroupOrder(groupOrder.joinToken);

        const friend = valueOf(result).members.last();
        const name = friend?.name?.full();
        expect(friend?.customerId).toBe(FRIEND);
        expect(name).toBe('Besa Kola');
        expect(told).toEqual([valueOf(result)]);
    });

    it('changes nothing for someone already in it', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);

        const result = await fake.groupOrders.joinGroupOrder(groupOrder.joinToken);

        expect(result).toEqual({ isOk: true, value: groupOrder });
    });

    it('refuses an unknown link', async () => {
        const fake = await hostSignedIn();
        const token = toJoinToken('ZZZZ-ZZZZ');

        const result = await fake.groupOrders.joinGroupOrder(token);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.NotFound });
    });

    it('refuses anyone not signed in', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        await fake.sessions.clearSession();

        const result = await fake.groupOrders.joinGroupOrder(groupOrder.joinToken);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails when Demo says so', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        fake.backend.failNextCall();

        const result = await fake.groupOrders.joinGroupOrder(groupOrder.joinToken);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });

    it('lets Demo join a friend with an account, but no one without one', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);

        const result = await fake.groupOrders.joinAs(STRANGER, groupOrder.joinToken);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });
});

describe('reading a group order', () => {
    it('is refused to someone not in it', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        await signInAs(fake, STRANGER);

        const result = await fake.groupOrders.getGroupOrder(groupOrder.id);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.NotFound });
    });

    it('is refused for an unknown group order', async () => {
        const fake = await hostSignedIn();
        const unknown = toGroupOrderId('unknown');

        const result = await fake.groupOrders.getGroupOrder(unknown);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.NotFound });
    });

    it('needs sign-in', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        await fake.sessions.clearSession();

        const result = await fake.groupOrders.getGroupOrder(groupOrder.id);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails when Demo says so', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        fake.backend.failNextCall();

        const result = await fake.groupOrders.getGroupOrder(groupOrder.id);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});

describe('adding an item to the shared cart', () => {
    it("adds it as the member's line, at the menu's price, and tells the watchers", async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        const told: GroupOrder[] = [];
        fake.groupOrders.watchGroupOrder(groupOrder.id, (changed) => {
            told.push(changed);
        });
        const request = adding(groupOrder, FIRST);

        const result = await fake.groupOrders.addItem(request);

        const line = valueOf(result).lines.first();
        expect(line?.memberId).toBe(HOST);
        expect(line?.restaurantId).toBe(FIRST.restaurantId);
        expect(line?.line.price).toBe(CAESAR_SALAD.price);
        expect(told).toEqual([valueOf(result)]);
    });

    it('adds it once when it is sent twice with one key', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        const request = adding(groupOrder, FIRST);
        await fake.groupOrders.addItem(request);

        const result = await fake.groupOrders.addItem(request);

        expect(valueOf(result).lines.first()?.line.quantity).toBe(1);
    });

    it("lets Demo add a friend's line", async () => {
        const fake = await hostSignedIn();
        const groupOrder = await joined(fake);
        const request = adding(groupOrder, NORTH);

        const result = await fake.groupOrders.addItemAs(FRIEND, request);

        const lines = valueOf(result).linesOf(FRIEND);
        expect(lines.size).toBe(1);
    });

    it('refuses a restaurant more than 2 km from the first, and adds nothing', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        const first = adding(groupOrder, FIRST);
        const far = adding(groupOrder, FAR, KEY_2);
        await fake.groupOrders.addItem(first);

        const result = await fake.groupOrders.addItem(far);

        const read = await fake.groupOrders.getGroupOrder(groupOrder.id);
        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.RestaurantTooFar });
        expect(valueOf(read).lines.size).toBe(1);
    });

    it('refuses a fourth restaurant', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        const requests = [FIRST, NORTH, EAST].map((restaurant, index) => {
            const key = toIdempotencyKey(`add-${restaurant.restaurantId}-${index}`);
            return adding(groupOrder, restaurant, key);
        });
        const none = Promise.resolve();
        await requests.reduce<Promise<unknown>>(async (previous, request) => {
            await previous;
            return fake.groupOrders.addItem(request);
        }, none);
        const fourth = adding(groupOrder, SOUTH, KEY_2);

        const result = await fake.groupOrders.addItem(fourth);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.TooManyRestaurants });
    });

    it("refuses an item not on the restaurant's menu", async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        const unknownItem = toMenuItemId('unknown-item');
        const request = adding(groupOrder, FIRST, KEY_1, unknownItem);

        const result = await fake.groupOrders.addItem(request);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.ItemNotFound });
    });

    it('refuses options that break the menu’s rules', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        const request = adding(groupOrder, FIRST, KEY_1, PEPPERONI.id);

        const result = await fake.groupOrders.addItem(request);

        expect(result).toEqual({ isOk: false, code: ItemChoiceFailure.TooFewOptions });
    });

    it('passes on an unknown restaurant, as Restaurants refuses it', async () => {
        const fake = testGroupOrders();
        OPENED.push(fake.backend);
        await signInAs(fake, HOST);
        const groupOrder = await started(fake);
        const request = adding(groupOrder, FIRST);

        const result = await fake.groupOrders.addItem(request);

        expect(result).toEqual({ isOk: false, code: RestaurantFailure.NotFound });
    });

    it('is refused to someone not in it', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        await signInAs(fake, STRANGER);
        const request = adding(groupOrder, FIRST);

        const result = await fake.groupOrders.addItem(request);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.NotFound });
    });

    it('needs sign-in', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        await fake.sessions.clearSession();
        const request = adding(groupOrder, FIRST);

        const result = await fake.groupOrders.addItem(request);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails when Demo says so', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        fake.backend.failNextCall();
        const request = adding(groupOrder, FIRST);

        const result = await fake.groupOrders.addItem(request);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });

    it('stops telling a watcher that stopped', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        const told: GroupOrder[] = [];
        const watching = fake.groupOrders.watchGroupOrder(groupOrder.id, (changed) => {
            told.push(changed);
        });
        watching.stop();
        const request = adding(groupOrder, FIRST);

        await fake.groupOrders.addItem(request);

        expect(told).toEqual([]);
    });
});

/** The host's group order with the host's salad and the friend's salad, from the first. */
async function withBothSalads(fake: ITestGroupOrders): Promise<GroupOrder> {
    const groupOrder = await joined(fake);
    const byHost = adding(groupOrder, FIRST);
    await fake.groupOrders.addItem(byHost);
    const byFriend = adding(groupOrder, FIRST, KEY_2);
    const result = await fake.groupOrders.addItemAs(FRIEND, byFriend);
    return valueOf(result);
}

/** The key of a member's first line. */
function lineKeyOf(groupOrder: GroupOrder, memberId: CustomerId): string {
    const line = groupOrder.linesOf(memberId).first()!;
    return groupLineKey(line);
}

describe('joining a full or closed group order', () => {
    it('takes up to 10 people, its host included', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        const friends = NINE.map((index) => toCustomerId(`friend-${index}`));
        const accounts = friends.map((friend) => withAccount(fake, friend));
        await Promise.all(accounts);
        const joins = friends.map((friend) =>
            fake.groupOrders.joinAs(friend, groupOrder.joinToken),
        );
        await Promise.all(joins);
        await withAccount(fake, STRANGER);

        const result = await fake.groupOrders.joinAs(STRANGER, groupOrder.joinToken);

        const read = await fake.groupOrders.getGroupOrder(groupOrder.id);
        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.Full });
        expect(valueOf(read).members.size).toBe(MAX_MEMBERS);
    });

    it('refuses a new friend once the host cancelled it', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        await fake.groupOrders.cancelGroupOrder(groupOrder.id);
        await withAccount(fake, FRIEND);

        const result = await fake.groupOrders.joinAs(FRIEND, groupOrder.joinToken);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
    });
});

describe("editing the shared cart's lines", () => {
    it("changes the signed-in member's own line, and tells the watchers", async () => {
        const fake = await hostSignedIn();
        const groupOrder = await withBothSalads(fake);
        const told: GroupOrder[] = [];
        fake.groupOrders.watchGroupOrder(groupOrder.id, (changed) => {
            told.push(changed);
        });
        const lineKey = lineKeyOf(groupOrder, HOST);
        const request = { groupOrderId: groupOrder.id, lineKey, quantity: THREE };

        const result = await fake.groupOrders.changeLineQuantity(request);

        const line = valueOf(result).linesOf(HOST).first();
        expect(line?.line.quantity).toBe(THREE);
        expect(told).toEqual([valueOf(result)]);
    });

    it("changes no friend's line for the host", async () => {
        const fake = await hostSignedIn();
        const groupOrder = await withBothSalads(fake);
        const lineKey = lineKeyOf(groupOrder, FRIEND);
        const request = { groupOrderId: groupOrder.id, lineKey, quantity: THREE };

        const result = await fake.groupOrders.changeLineQuantity(request);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.NotYours });
    });

    it("lets the host remove a friend's line", async () => {
        const fake = await hostSignedIn();
        const groupOrder = await withBothSalads(fake);
        const lineKey = lineKeyOf(groupOrder, FRIEND);
        const request = { groupOrderId: groupOrder.id, lineKey };

        const result = await fake.groupOrders.removeLine(request);

        const friendLines = valueOf(result).linesOf(FRIEND);
        expect(friendLines.size).toBe(0);
    });

    it("lets Demo have a friend change and remove the friend's own line only", async () => {
        const fake = await hostSignedIn();
        const groupOrder = await withBothSalads(fake);
        const friendKey = lineKeyOf(groupOrder, FRIEND);
        const hostKey = lineKeyOf(groupOrder, HOST);
        const change = { groupOrderId: groupOrder.id, lineKey: friendKey, quantity: THREE };
        await fake.groupOrders.changeLineQuantityAs(FRIEND, change);
        const changedKey = lineKeyOf(groupOrder, FRIEND);
        const removeHost = { groupOrderId: groupOrder.id, lineKey: hostKey };
        const removeOwn = { groupOrderId: groupOrder.id, lineKey: changedKey };

        const refused = await fake.groupOrders.removeLineAs(FRIEND, removeHost);
        const removed = await fake.groupOrders.removeLineAs(FRIEND, removeOwn);

        expect(refused).toEqual({ isOk: false, code: GroupOrderFailure.NotYours });
        expect(valueOf(removed).linesOf(FRIEND).size).toBe(0);
    });

    it('is refused to someone not in it', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await withBothSalads(fake);
        const lineKey = lineKeyOf(groupOrder, HOST);
        await withAccount(fake, STRANGER);
        const request = { groupOrderId: groupOrder.id, lineKey };

        const result = await fake.groupOrders.removeLineAs(STRANGER, request);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.NotFound });
    });

    it('needs sign-in', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await withBothSalads(fake);
        const lineKey = lineKeyOf(groupOrder, HOST);
        await fake.sessions.clearSession();
        const change = { groupOrderId: groupOrder.id, lineKey, quantity: THREE };
        const remove = { groupOrderId: groupOrder.id, lineKey };

        const changed = await fake.groupOrders.changeLineQuantity(change);
        const removed = await fake.groupOrders.removeLine(remove);

        expect(changed).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
        expect(removed).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails when Demo says so', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await withBothSalads(fake);
        const lineKey = lineKeyOf(groupOrder, HOST);
        fake.backend.failNextCall();
        const request = { groupOrderId: groupOrder.id, lineKey };

        const result = await fake.groupOrders.removeLine(request);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});

describe('placing or cancelling a group order', () => {
    it('records the order the host placed it as, which the friend then reads', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await withBothSalads(fake);

        const result = await fake.groupOrders.markPlaced(groupOrder.id, ORDER_ID);

        await signInAs(fake, FRIEND);
        const read = await fake.groupOrders.getGroupOrder(groupOrder.id);
        const lineKey = lineKeyOf(groupOrder, FRIEND);
        const request = { groupOrderId: groupOrder.id, lineKey };
        const removed = await fake.groupOrders.removeLine(request);
        const placed = valueOf(result);
        expect(placed.status).toBe(GroupOrderStatus.Placed);
        expect(placed.orderId).toBe(ORDER_ID);
        expect(read).toEqual(result);
        expect(removed).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
    });

    it('cancels the host’s group order', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);

        const result = await fake.groupOrders.cancelGroupOrder(groupOrder.id);

        expect(valueOf(result).status).toBe(GroupOrderStatus.Cancelled);
    });

    it('lets only the host place or cancel it', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await joined(fake);
        await signInAs(fake, FRIEND);

        const placed = await fake.groupOrders.markPlaced(groupOrder.id, ORDER_ID);
        const cancelled = await fake.groupOrders.cancelGroupOrder(groupOrder.id);

        expect(placed).toEqual({ isOk: false, code: GroupOrderFailure.NotHost });
        expect(cancelled).toEqual({ isOk: false, code: GroupOrderFailure.NotHost });
    });

    it('needs sign-in', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        await fake.sessions.clearSession();

        const placed = await fake.groupOrders.markPlaced(groupOrder.id, ORDER_ID);
        const cancelled = await fake.groupOrders.cancelGroupOrder(groupOrder.id);

        expect(placed).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
        expect(cancelled).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails when Demo says so', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);
        fake.backend.failNextCall();

        const result = await fake.groupOrders.cancelGroupOrder(groupOrder.id);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});

describe('leaving a group order', () => {
    it('takes the signed-in friend out with their items, and tells the watchers', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await withBothSalads(fake);
        const seen: GroupOrder[] = [];
        fake.groupOrders.watchGroupOrder(groupOrder.id, (changed) => {
            seen.push(changed);
        });
        await signInAs(fake, FRIEND);

        const result = await fake.groupOrders.leaveGroupOrder(groupOrder.id);

        const read = await fake.groupOrders.getGroupOrder(groupOrder.id);
        const left = valueOf(result);
        const isMember = left.isMember(FRIEND);
        expect(isMember).toBe(false);
        expect(left.linesOf(FRIEND).size).toBe(0);
        expect(left.linesOf(HOST).size).toBe(1);
        expect(seen).toEqual([left]);
        expect(read).toEqual({ isOk: false, code: GroupOrderFailure.NotFound });
    });

    it('lets the friend join again through the link while it is open', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await joined(fake);
        await fake.groupOrders.leaveAs(FRIEND, groupOrder.id);

        const result = await fake.groupOrders.joinAs(FRIEND, groupOrder.joinToken);

        const rejoined = valueOf(result);
        const isMember = rejoined.isMember(FRIEND);
        expect(isMember).toBe(true);
    });

    it('is refused to the host, who can only cancel', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await joined(fake);

        const result = await fake.groupOrders.leaveGroupOrder(groupOrder.id);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.HostCannotLeave });
    });

    it('is refused once the host placed it', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await joined(fake);
        await fake.groupOrders.markPlaced(groupOrder.id, ORDER_ID);

        const result = await fake.groupOrders.leaveAs(FRIEND, groupOrder.id);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
    });

    it('is refused to someone not in it', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await started(fake);

        const result = await fake.groupOrders.leaveAs(STRANGER, groupOrder.id);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.NotFound });
    });

    it('needs sign-in', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await joined(fake);
        await fake.sessions.clearSession();

        const result = await fake.groupOrders.leaveGroupOrder(groupOrder.id);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails when Demo says so', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await joined(fake);
        fake.backend.failNextCall();

        const result = await fake.groupOrders.leaveGroupOrder(groupOrder.id);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});

/** The stored group orders, leaving out the sample group order the store is seeded with. */
async function testRecords(
    backend: IndexedDbFakeBackendData,
): Promise<readonly IPersistedGroupOrder[]> {
    const all = await backend.store(GROUP_ORDERS_STORE).getAll();
    return all.filter((record) => record.groupOrderId !== SAMPLE_GROUP_ORDER_ID);
}

describe("the Group Orders fake's storage", () => {
    it('erases the group orders a deleted customer hosts', async () => {
        const fake = await hostSignedIn();
        await joined(fake);

        await fake.groupOrders.eraseCustomer(HOST);

        const records = await testRecords(fake.backend);
        expect(records).toEqual([]);
    });

    it('takes a deleted friend and their lines out of the group orders they joined', async () => {
        const fake = await hostSignedIn();
        const groupOrder = await joined(fake);
        const request = adding(groupOrder, FIRST);
        await fake.groupOrders.addItemAs(FRIEND, request);

        await fake.groupOrders.eraseCustomer(FRIEND);

        const read = await fake.groupOrders.getGroupOrder(groupOrder.id);
        const kept = valueOf(read);
        const isMember = kept.isMember(FRIEND);
        expect(isMember).toBe(false);
        expect(kept.lines.size).toBe(0);
    });

    it('leaves the group orders of others alone, and never stops a deletion', async () => {
        const fake = await hostSignedIn();
        await started(fake);

        await fake.groupOrders.eraseCustomer(STRANGER);
        const isActive = await fake.groupOrders.hasActiveOrder();

        const records = await testRecords(fake.backend);
        expect(records).toHaveLength(1);
        expect(isActive).toBe(false);
    });

    it('empties on a reset', async () => {
        const fake = await hostSignedIn();
        await started(fake);

        await fake.backend.reset();

        const records = await testRecords(fake.backend);
        expect(records).toEqual([]);
    });
});
