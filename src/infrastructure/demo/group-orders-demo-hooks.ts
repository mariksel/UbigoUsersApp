import { AccountFailure } from '../../application-core/account/account-failure';
import { DemoFailure } from '../../application-core/demo/demo-failure';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import { toDemoOutcome } from '../../application-core/demo/demo-outcome';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { CustomerId } from '../../domain/account/customer-id';
import type { GroupOrder } from '../../domain/group-orders/group-order';
import { groupLineKey } from '../../domain/group-orders/group-order';
import { GroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Count } from '../../domain/system/math/math';
import { toCount } from '../../domain/system/math/math';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { fail } from '../../domain/system/results/result';
import { SampleFriendId } from '../account/persisted-account';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { FakeGroupOrdersApi } from '../group-orders/fake-group-orders-api';
import { fromPersistedGroupOrder, GROUP_ORDERS_STORE } from '../group-orders/group-orders-store';
import { sampleRestaurant, SampleRestaurantId } from '../restaurants/sample-restaurants';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';

/** The sample friends who join, in the order they join. */
const FRIENDS: readonly CustomerId[] = [SampleFriendId.Ana, SampleFriendId.Besnik];

/** The newest group order first. */
const byNewest = (first: GroupOrder, second: GroupOrder): number =>
    second.startedAt.epochMilliseconds - first.startedAt.epochMilliseconds;

/** An item that can be added with no choice to make: available, and every option optional. */
const isAddableAsIs = (item: MenuItem): boolean =>
    item.isAvailable && item.optionGroups.every((group) => group.minChoices === 0);

/**
 * The demo controls' hooks on the Group Orders fake (I02-E08-025): a sample friend joins the
 * signed-in host's open group order through its link, as on another phone, and a friend who
 * joined adds an item, changes the quantity of one of their lines, or removes it (FND-75,
 * FND-100). The fake reads the restaurant's menu through the
 * Restaurants port, which asks the "fail the next call" switch; while that switch is set, the
 * controls refuse at once instead, so the failure stays for the screens.
 */
export class GroupOrdersDemoHooks {
    constructor(
        private readonly groupOrders: FakeGroupOrdersApi,
        private readonly backend: IndexedDbFakeBackendData,
        private readonly signedIn: FakeSignedInCustomer,
        private readonly random: RandomSource,
    ) {}

    /** The signed-in customer's open group order as its host, the newest; undefined for none. */
    async openGroupOrder(): Promise<GroupOrder | undefined> {
        const customerId = await this.signedIn.customerId();
        if (customerId === undefined) {
            return undefined;
        }
        const records = await this.backend.store(GROUP_ORDERS_STORE).getAll();
        const hosted = records
            .map((record) => fromPersistedGroupOrder(record).groupOrder)
            .filter((groupOrder) => groupOrder.hostId === customerId && groupOrder.isOpen());
        return hosted.toSorted(byNewest)[0];
    }

    /** The next sample friend not in the open group order joins it by its link. */
    async friendJoins(): Promise<DemoOutcome> {
        return this.withOpenGroupOrder(async (groupOrder) => {
            const friend = FRIENDS.find((candidate) => !groupOrder.isMember(candidate));
            if (friend === undefined) {
                return fail(DemoFailure.NothingToActOn);
            }
            const joined = await this.groupOrders.joinAs(friend, groupOrder.joinToken);
            return toDemoOutcome(joined);
        });
    }

    /**
     * A sample friend who joined adds one of an item to the open group order: from its first
     * restaurant, or Pizzeria Vesa when it has none yet, the first item with no choice to make.
     */
    async friendAddsItem(): Promise<DemoOutcome> {
        return this.withOpenGroupOrder(async (groupOrder) => {
            const friend = FRIENDS.find((candidate) => groupOrder.isMember(candidate));
            const restaurantId: RestaurantId =
                groupOrder.restaurants.first()?.restaurantId ?? SampleRestaurantId.PizzeriaVesa;
            const item = sampleRestaurant(restaurantId)?.menu.allItems().find(isAddableAsIs);
            if (friend === undefined || item === undefined) {
                return fail(DemoFailure.NothingToActOn);
            }
            const added = await this.groupOrders.addItemAs(friend, {
                groupOrderId: groupOrder.id,
                idempotencyKey: this.random.newId('IdempotencyKey'),
                restaurantId,
                menuItemId: item.id,
                optionIds: [],
                quantity: toCount(1),
            });
            return toDemoOutcome(added);
        });
    }

    /** A sample friend changes the quantity of one of their own lines, as on their phone. */
    async friendChangesQuantity(lineKey: string, quantity: Count): Promise<DemoOutcome> {
        return this.withFriendLine(lineKey, async (groupOrder, friend) => {
            const changed = await this.groupOrders.changeLineQuantityAs(friend, {
                groupOrderId: groupOrder.id,
                lineKey,
                quantity,
            });
            return toDemoOutcome(changed);
        });
    }

    /** A sample friend removes one of their own lines, as on their phone. */
    async friendRemovesLine(lineKey: string): Promise<DemoOutcome> {
        return this.withFriendLine(lineKey, async (groupOrder, friend) => {
            const removed = await this.groupOrders.removeLineAs(friend, {
                groupOrderId: groupOrder.id,
                lineKey,
            });
            return toDemoOutcome(removed);
        });
    }

    /**
     * Runs a control on a sample friend's line of the open group order: refused as nothing to act
     * on when the line is gone or is not a sample friend's.
     */
    private async withFriendLine(
        lineKey: string,
        control: (groupOrder: GroupOrder, friend: CustomerId) => Promise<DemoOutcome>,
    ): Promise<DemoOutcome> {
        return this.withOpenGroupOrder(async (groupOrder) => {
            const line = groupOrder.lines.find((each) => groupLineKey(each) === lineKey);
            const friend = FRIENDS.find((candidate) => candidate === line?.memberId);
            return friend === undefined
                ? fail(DemoFailure.NothingToActOn)
                : control(groupOrder, friend);
        });
    }

    /** Runs a control on the open group order, refused while the next call is set to fail. */
    private async withOpenGroupOrder(
        control: (groupOrder: GroupOrder) => Promise<DemoOutcome>,
    ): Promise<DemoOutcome> {
        if (this.backend.isNextCallFailing()) {
            return fail(NetworkFailure.Unavailable);
        }
        const customerId = await this.signedIn.customerId();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const groupOrder = await this.openGroupOrder();
        return groupOrder === undefined ? fail(GroupOrderFailure.NotFound) : control(groupOrder);
    }
}
