import { Set } from 'immutable';

import { AccountFailure } from '../../application-core/account/account-failure';
import type {
    AddGroupItemFailure,
    CloseGroupOrderFailure,
    EditGroupLineRequestFailure,
    IAddGroupItemRequest,
    IChangeGroupLineRequest,
    IRemoveGroupLineRequest,
    IStartGroupOrderRequest,
    JoinGroupOrderFailure,
    LeaveGroupOrderFailure,
    ReadGroupOrderFailure,
    StartGroupOrderFailure,
} from '../../application-core/group-orders/group-orders-api';
import { GroupOrdersApi } from '../../application-core/group-orders/group-orders-api';
import type { RestaurantsApi } from '../../application-core/restaurants/restaurants-api';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { ISubscription } from '../../application-core/system/subscription';
import type { Clock } from '../../application-core/system/time/clock';
import type { CustomerId } from '../../domain/account/customer-id';
import type { IGroupMember } from '../../domain/group-orders/group-member';
import type { AddToGroupFailure, CloseGroupFailure } from '../../domain/group-orders/group-order';
import { GroupOrder } from '../../domain/group-orders/group-order';
import { GroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import type { PlacedGroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import type { GroupOrderId } from '../../domain/group-orders/group-order-id';
import type { IGroupRestaurant } from '../../domain/group-orders/group-restaurant';
import type { JoinToken } from '../../domain/group-orders/join-token';
import { ItemChoice } from '../../domain/restaurants/item-choice';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import { required } from '../../domain/system/validation/required';
import type { IAccountDeletionHook } from '../account/account-deletion-hook';
import type { IPersistedAccount } from '../account/persisted-account';
import { ACCOUNTS_STORE, profileOf } from '../account/persisted-account';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { IStoredGroupOrder } from './group-orders-store';
import {
    GROUP_ORDERS_STORE,
    fromPersistedGroupOrder,
    toPersistedGroupOrder,
} from './group-orders-store';
import { randomJoinToken } from './join-codes';
import type { IPersistedGroupOrder } from './persisted-group-order';

/** Why a host's group order cannot be placed as an order, on the backend's side (FND-100). */
export type HostPlacingFailure = typeof GroupOrderFailure.NotFound | CloseGroupFailure;

/** Someone watching one group order. */
interface IWatcher {
    readonly groupOrderId: GroupOrderId;
    readonly listener: (groupOrder: GroupOrder) => void;
}

/** What an item request needs from Restaurants: the restaurant, and the item chosen. */
interface IChosenItem {
    readonly restaurant: IGroupRestaurant;
    readonly choice: ItemChoice;
}

/**
 * Group orders while the fakes are bound (FND-75, docs/design/modules/group-orders.md). It keeps
 * each shared cart in the fake backend's `group-orders` store; a signed-in host starts one, with
 * a random join token for its link; signed-in friends join through the token and add items,
 * which it prices from Restaurants' menus and labels with the member, under the combined-delivery
 * limits (FND-57). Each request with an idempotency key is applied once (O-3).
 *
 * Up to 10 people join (FND-100); each member changes and removes only their own lines, and the
 * host removes anyone's; once the host places or cancels it, its link stops working and it no
 * longer changes, while members still read it.
 *
 * A friend can leave, which removes their items; the host cannot leave, only cancel (U207). Its
 * join tokens are random codes such as `7K2M-QX9P`, each unlike any other group order's.
 *
 * Friends on other phones are simulated through its hooks for Demo, `joinAs`, `addItemAs`,
 * `changeLineQuantityAs`, `removeLineAs` and `leaveAs`, which act for any customer with an
 * account.
 */
export class FakeGroupOrdersApi extends GroupOrdersApi implements IAccountDeletionHook {
    private readonly store: FakeStore<IPersistedGroupOrder>;
    private readonly accounts: FakeStore<IPersistedAccount>;
    private watchers: readonly IWatcher[] = [];

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly customers: FakeSignedInCustomer,
        private readonly restaurants: RestaurantsApi,
        private readonly clock: Clock,
        private readonly random: RandomSource,
    ) {
        super();
        this.store = backend.store(GROUP_ORDERS_STORE);
        this.accounts = backend.store(ACCOUNTS_STORE);
    }

    async startGroupOrder(
        request: IStartGroupOrderRequest,
    ): Promise<Result<GroupOrder, StartGroupOrderFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const customerId = await this.customers.customerId();
        const host = customerId === undefined ? undefined : await this.memberFor(customerId);
        if (host === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const all = await this.allGroupOrders();
        const started = all.find(
            ({ groupOrder, startKey }) =>
                groupOrder.hostId === host.customerId && startKey === request.idempotencyKey,
        );
        if (started !== undefined) {
            return succeed(started.groupOrder);
        }
        const id = this.random.newId('GroupOrderId');
        const joinToken = this.newJoinToken(all);
        const groupOrder = GroupOrder.createNew(id, joinToken, host);
        const stored: IStoredGroupOrder = {
            groupOrder,
            startKey: request.idempotencyKey,
            appliedKeys: Set(),
        };
        const record = toPersistedGroupOrder(stored);
        await this.store.put(record);
        return succeed(groupOrder);
    }

    async joinGroupOrder(
        joinToken: JoinToken,
    ): Promise<Result<GroupOrder, JoinGroupOrderFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const customerId = await this.customers.customerId();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        return this.joinAs(customerId, joinToken);
    }

    async getGroupOrder(
        groupOrderId: GroupOrderId,
    ): Promise<Result<GroupOrder, ReadGroupOrderFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const customerId = await this.customers.customerId();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const stored = await this.memberGroupOrder(customerId, groupOrderId);
        if (stored === undefined) {
            return fail(GroupOrderFailure.NotFound);
        }
        return succeed(stored.groupOrder);
    }

    async addItem(
        request: IAddGroupItemRequest,
    ): Promise<Result<GroupOrder, AddGroupItemFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const customerId = await this.customers.customerId();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        return this.addItemAs(customerId, request);
    }

    async changeLineQuantity(
        request: IChangeGroupLineRequest,
    ): Promise<Result<GroupOrder, EditGroupLineRequestFailure>> {
        const customerId = await this.caller();
        if (!customerId.isOk) {
            return customerId;
        }
        return this.changeLineQuantityAs(customerId.value, request);
    }

    async removeLine(
        request: IRemoveGroupLineRequest,
    ): Promise<Result<GroupOrder, EditGroupLineRequestFailure>> {
        const customerId = await this.caller();
        if (!customerId.isOk) {
            return customerId;
        }
        return this.removeLineAs(customerId.value, request);
    }

    async markPlaced(
        groupOrderId: GroupOrderId,
        orderId: OrderId,
    ): Promise<Result<GroupOrder, CloseGroupOrderFailure>> {
        const customerId = await this.caller();
        if (!customerId.isOk) {
            return customerId;
        }
        const host = customerId.value;
        return this.editAsMember(host, groupOrderId, (groupOrder) =>
            groupOrder.placed(host, orderId),
        );
    }

    /**
     * Records on the backend's side that a host placed their group order as an order, as the
     * Orders fake does when checkout places it (FND-100): no session, and Demo's "fail the next
     * call" is left alone.
     */
    markPlacedAs(
        host: CustomerId,
        groupOrderId: GroupOrderId,
        orderId: OrderId,
    ): Promise<Result<GroupOrder, HostPlacingFailure>> {
        return this.editAsMember(host, groupOrderId, (groupOrder) =>
            groupOrder.placed(host, orderId),
        );
    }

    /**
     * Whether a host can place their group order as an order, changing nothing, as the Orders
     * fake checks before it charges (FND-100): refused when it is not theirs to place, or was
     * placed as another order or cancelled. No session, and "fail the next call" is left alone.
     */
    /**
     * The order a group order was placed as, for one of its members, changing nothing (U231,
     * U233): through it Orders lets the host's friends follow it. Like the other hooks, it does
     * not use up Demo's "fail the next call"; the Orders call does.
     */
    async placedOrderFor(
        customerId: CustomerId,
        groupOrderId: GroupOrderId,
    ): Promise<Result<OrderId, PlacedGroupOrderFailure>> {
        const record = await this.store.get(groupOrderId);
        if (record === undefined) {
            return fail(GroupOrderFailure.NotFound);
        }
        const { groupOrder } = fromPersistedGroupOrder(record);
        if (!groupOrder.isMember(customerId)) {
            return fail(GroupOrderFailure.NotMember);
        }
        const { orderId } = groupOrder;
        return orderId === null ? fail(GroupOrderFailure.NotPlaced) : succeed(orderId);
    }

    async checkPlacingAs(
        host: CustomerId,
        groupOrderId: GroupOrderId,
        orderId: OrderId,
    ): Promise<Result<GroupOrder, HostPlacingFailure>> {
        const stored = await this.memberGroupOrder(host, groupOrderId);
        if (stored === undefined) {
            return fail(GroupOrderFailure.NotFound);
        }
        return stored.groupOrder.placed(host, orderId);
    }

    async leaveGroupOrder(
        groupOrderId: GroupOrderId,
    ): Promise<Result<GroupOrder, LeaveGroupOrderFailure>> {
        const customerId = await this.caller();
        if (!customerId.isOk) {
            return customerId;
        }
        return this.leaveAs(customerId.value, groupOrderId);
    }

    async cancelGroupOrder(
        groupOrderId: GroupOrderId,
    ): Promise<Result<GroupOrder, CloseGroupOrderFailure>> {
        const customerId = await this.caller();
        if (!customerId.isOk) {
            return customerId;
        }
        const host = customerId.value;
        return this.editAsMember(host, groupOrderId, (groupOrder) => groupOrder.cancelled(host));
    }

    watchGroupOrder(
        groupOrderId: GroupOrderId,
        listener: (groupOrder: GroupOrder) => void,
    ): ISubscription {
        const watcher: IWatcher = { groupOrderId, listener };
        this.watchers = [...this.watchers, watcher];
        return {
            stop: (): void => {
                this.watchers = this.watchers.filter((known) => known !== watcher);
            },
        };
    }

    /**
     * Joins a customer to the group order a token is for, as the signed-in customer joins; also
     * the hook for Demo to simulate a friend joining on another phone. Only a customer with an
     * account can join, as only signed-in app users can (FND-75), up to 10 people in all, and
     * only while the link works (FND-100).
     */
    async joinAs(
        customerId: CustomerId,
        joinToken: JoinToken,
    ): Promise<Result<GroupOrder, JoinGroupOrderFailure>> {
        const all = await this.allGroupOrders();
        const found = all.find(({ groupOrder }) => groupOrder.joinToken === joinToken);
        if (found === undefined) {
            return fail(GroupOrderFailure.NotFound);
        }
        if (found.groupOrder.isMember(customerId)) {
            return succeed(found.groupOrder);
        }
        const member = await this.memberFor(customerId);
        if (member === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        return this.edit(found.groupOrder.id, (groupOrder) => groupOrder.withMember(member));
    }

    /**
     * Adds an item as a member's line, as the signed-in member adds one; also the hook for Demo
     * to simulate a friend adding on another phone.
     */
    async addItemAs(
        customerId: CustomerId,
        request: IAddGroupItemRequest,
    ): Promise<Result<GroupOrder, AddGroupItemFailure>> {
        const stored = await this.memberGroupOrder(customerId, request.groupOrderId);
        if (stored === undefined) {
            return fail(GroupOrderFailure.NotFound);
        }
        if (stored.appliedKeys.has(request.idempotencyKey)) {
            return succeed(stored.groupOrder);
        }
        const chosen = await this.chosenItem(request);
        if (!chosen.isOk) {
            return chosen;
        }
        const { restaurant, choice } = chosen.value;
        let refusal: AddToGroupFailure | undefined;
        const changed = await this.change(request.groupOrderId, (current) => {
            if (current.appliedKeys.has(request.idempotencyKey)) {
                return current;
            }
            const added = current.groupOrder.add(customerId, restaurant, choice, request.quantity);
            if (!added.isOk) {
                refusal = added.code;
                return current;
            }
            const appliedKeys = current.appliedKeys.add(request.idempotencyKey);
            return { ...current, groupOrder: added.value, appliedKeys };
        });
        return refusal === undefined ? succeed(changed) : fail(refusal);
    }

    /**
     * Changes a member's own line's quantity, as the signed-in member does; also the hook for
     * Demo to simulate a friend doing so on another phone.
     */
    changeLineQuantityAs(
        customerId: CustomerId,
        request: IChangeGroupLineRequest,
    ): Promise<Result<GroupOrder, EditGroupLineRequestFailure>> {
        const { groupOrderId, lineKey, quantity } = request;
        return this.editAsMember(customerId, groupOrderId, (groupOrder) =>
            groupOrder.withQuantity(customerId, lineKey, quantity),
        );
    }

    /**
     * Removes a line, as the signed-in member does: their own, or, for the host, anyone's; also
     * the hook for Demo to simulate a friend doing so on another phone.
     */
    removeLineAs(
        customerId: CustomerId,
        request: IRemoveGroupLineRequest,
    ): Promise<Result<GroupOrder, EditGroupLineRequestFailure>> {
        const { groupOrderId, lineKey } = request;
        return this.editAsMember(customerId, groupOrderId, (groupOrder) =>
            groupOrder.withoutLine(customerId, lineKey),
        );
    }

    /**
     * Takes a friend out of an open group order, with their items, as the signed-in friend
     * leaves; also the hook for Demo to simulate a friend leaving on another phone (U207).
     */
    leaveAs(
        customerId: CustomerId,
        groupOrderId: GroupOrderId,
    ): Promise<Result<GroupOrder, LeaveGroupOrderFailure>> {
        return this.editAsMember(customerId, groupOrderId, (groupOrder) =>
            groupOrder.left(customerId),
        );
    }

    /** A customer's group orders never stop their account being deleted. */
    hasActiveOrder(): Promise<boolean> {
        return Promise.resolve(false);
    }

    /**
     * Removes a deleted customer from group orders (REQ-PROF-7): those they host go, and in the
     * others they and their lines are taken out.
     */
    async eraseCustomer(customerId: CustomerId): Promise<void> {
        const all = await this.allGroupOrders();
        const changes = all
            .filter(({ groupOrder }) => groupOrder.isMember(customerId))
            .map((stored) => {
                const { groupOrder } = stored;
                if (groupOrder.hostId === customerId) {
                    return this.store.deleting(groupOrder.id);
                }
                const without = groupOrder.withoutMember(customerId);
                const record = toPersistedGroupOrder({ ...stored, groupOrder: without });
                return this.store.putting(record);
            });
        await this.backend.write(changes);
    }

    /** The signed-in customer, after any network failure Demo asked for. */
    private async caller(): Promise<Result<CustomerId, StartGroupOrderFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const customerId = await this.customers.customerId();
        return customerId === undefined ? fail(AccountFailure.SessionEnded) : succeed(customerId);
    }

    /** Changes a group order a customer is in, as {@link edit} does; not found for others. */
    private async editAsMember<TFailure extends `${string}.${string}`>(
        customerId: CustomerId,
        groupOrderId: GroupOrderId,
        changeGroupOrder: (groupOrder: GroupOrder) => Result<GroupOrder, TFailure>,
    ): Promise<Result<GroupOrder, TFailure | typeof GroupOrderFailure.NotFound>> {
        const stored = await this.memberGroupOrder(customerId, groupOrderId);
        if (stored === undefined) {
            return fail(GroupOrderFailure.NotFound);
        }
        return this.edit(groupOrderId, changeGroupOrder);
    }

    /**
     * Changes a stored group order in one transaction, as the domain allows; nothing changes when
     * it refuses.
     */
    private async edit<TFailure extends `${string}.${string}`>(
        groupOrderId: GroupOrderId,
        changeGroupOrder: (groupOrder: GroupOrder) => Result<GroupOrder, TFailure>,
    ): Promise<Result<GroupOrder, TFailure>> {
        let refusal: Result<GroupOrder, TFailure> | undefined;
        const changed = await this.change(groupOrderId, (current) => {
            const result = changeGroupOrder(current.groupOrder);
            if (!result.isOk) {
                refusal = result;
                return current;
            }
            return { ...current, groupOrder: result.value };
        });
        return refusal ?? succeed(changed);
    }

    /** The restaurant and the item chosen, from Restaurants' menu at its current prices. */
    private async chosenItem(
        request: IAddGroupItemRequest,
    ): Promise<Result<IChosenItem, AddGroupItemFailure>> {
        const page = await this.restaurants.restaurant(request.restaurantId, null);
        if (!page.isOk) {
            return page;
        }
        const { restaurant: found, menu } = page.value;
        const item = menu.item(request.menuItemId);
        if (item === undefined) {
            return fail(GroupOrderFailure.ItemNotFound);
        }
        const choice = ItemChoice.choose(item, request.optionIds);
        if (!choice.isOk) {
            return choice;
        }
        const restaurant: IGroupRestaurant = {
            restaurantId: found.id,
            name: found.name,
            position: found.position,
        };
        return succeed({ restaurant, choice: choice.value });
    }

    /** A group order a customer is in; undefined when there is none, or they are not in it. */
    private async memberGroupOrder(
        customerId: CustomerId,
        groupOrderId: GroupOrderId,
    ): Promise<IStoredGroupOrder | undefined> {
        const record = await this.store.get(groupOrderId);
        if (record === undefined) {
            return undefined;
        }
        const stored = fromPersistedGroupOrder(record);
        return stored.groupOrder.isMember(customerId) ? stored : undefined;
    }

    /** A customer with an account as a member joining now; undefined for no account. */
    private async memberFor(customerId: CustomerId): Promise<IGroupMember | undefined> {
        const account = await this.accounts.get(customerId);
        if (account === undefined) {
            return undefined;
        }
        const { name } = profileOf(account);
        const joinedAt = this.clock.now();
        return { customerId, name, joinedAt };
    }

    /**
     * Changes a stored group order in one transaction, and gives it; its watchers are told when
     * it changed.
     */
    private async change(
        groupOrderId: GroupOrderId,
        changeStored: (stored: IStoredGroupOrder) => IStoredGroupOrder,
    ): Promise<GroupOrder> {
        let before: IStoredGroupOrder | undefined;
        let after: IStoredGroupOrder | undefined;
        await this.store.update(groupOrderId, (current) => {
            if (current === undefined) {
                return undefined;
            }
            before = fromPersistedGroupOrder(current);
            after = changeStored(before);
            return toPersistedGroupOrder(after);
        });
        const changed = required(after, `group order ${groupOrderId}, while it was changed`);
        if (changed !== before) {
            this.tell(changed.groupOrder);
        }
        return changed.groupOrder;
    }

    /** A random join code that none of the group orders given has. */
    private newJoinToken(all: readonly IStoredGroupOrder[]): JoinToken {
        const token = randomJoinToken(this.random);
        const isTaken = all.some(({ groupOrder }) => groupOrder.joinToken === token);
        return isTaken ? this.newJoinToken(all) : token;
    }

    private tell(groupOrder: GroupOrder): void {
        this.watchers
            .filter((watcher) => watcher.groupOrderId === groupOrder.id)
            .forEach((watcher) => {
                watcher.listener(groupOrder);
            });
    }

    private async allGroupOrders(): Promise<readonly IStoredGroupOrder[]> {
        const records = await this.store.getAll();
        return records.map(fromPersistedGroupOrder);
    }
}
