import type {
    AddToGroupFailure,
    CloseGroupFailure,
    EditGroupLineFailure,
    GroupOrder,
    JoinGroupFailure,
    LeaveGroupFailure,
} from '../../domain/group-orders/group-order';
import type { GroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import type { GroupOrderId } from '../../domain/group-orders/group-order-id';
import type { JoinToken } from '../../domain/group-orders/join-token';
import type { ItemChoiceFailure } from '../../domain/restaurants/item-choice-failure';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import type { OptionId } from '../../domain/restaurants/option-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Count } from '../../domain/system/math/math';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { AccountFailure } from '../account/account-failure';
import type { RestaurantFailure } from '../restaurants/restaurant-failure';
import type { ISubscription } from '../system/subscription';

/** A host's request to start a group order. */
export interface IStartGroupOrderRequest {
    /** The GUID it is sent with, so starting again with it gives the same group order (O-3). */
    readonly idempotencyKey: IdempotencyKey;
}

/** A member's request to add an item to a group order's shared cart, labelled as theirs. */
export interface IAddGroupItemRequest {
    /** The group order. */
    readonly groupOrderId: GroupOrderId;
    /** The GUID it is sent with, so sending it again adds the item once (O-3). */
    readonly idempotencyKey: IdempotencyKey;
    /** The restaurant or shop the item is from. */
    readonly restaurantId: RestaurantId;
    /** The item. */
    readonly menuItemId: MenuItemId;
    /** The options chosen, which must be a valid choice for the item. */
    readonly optionIds: readonly OptionId[];
    /** How many, from 1. */
    readonly quantity: Count;
}

/** A member's request to change one of their own lines' quantity (FND-100). */
export interface IChangeGroupLineRequest {
    /** The group order. */
    readonly groupOrderId: GroupOrderId;
    /** The line, by its `groupLineKey`. */
    readonly lineKey: string;
    /** How many, from 1. */
    readonly quantity: Count;
}

/** A member's request to remove a line: their own, or, for the host, anyone's (FND-100). */
export interface IRemoveGroupLineRequest {
    /** The group order. */
    readonly groupOrderId: GroupOrderId;
    /** The line, by its `groupLineKey`. */
    readonly lineKey: string;
}

/** Why a group order could not be started. */
export type StartGroupOrderFailure = typeof AccountFailure.SessionEnded | NetworkFailure;

/** Why a group order could not be read. */
export type ReadGroupOrderFailure =
    typeof AccountFailure.SessionEnded | typeof GroupOrderFailure.NotFound | NetworkFailure;

/**
 * Why a group order could not be joined: besides reading it, it has 10 people already, or its
 * host placed or cancelled it, so its link no longer works (FND-100).
 */
export type JoinGroupOrderFailure = ReadGroupOrderFailure | JoinGroupFailure;

/** Why a line could not be changed or removed (FND-100). */
export type EditGroupLineRequestFailure = ReadGroupOrderFailure | EditGroupLineFailure;

/**
 * Why a friend could not leave a group order: the host cannot, and no one can once it was placed
 * or cancelled (FND-100, U207).
 */
export type LeaveGroupOrderFailure = ReadGroupOrderFailure | LeaveGroupFailure;

/** Why a group order could not be placed or cancelled: only its host can, while it is open. */
export type CloseGroupOrderFailure = ReadGroupOrderFailure | CloseGroupFailure;

/**
 * Why an item could not be added: the group order, the restaurant or the item, or a restaurant
 * the combined-delivery limits refuse (FND-57).
 */
export type AddGroupItemFailure =
    | ReadGroupOrderFailure
    | AddToGroupFailure
    | RestaurantFailure
    | ItemChoiceFailure
    | typeof GroupOrderFailure.ItemNotFound;

/**
 * The backend's group orders (FND-75, FND-100, docs/design/modules/group-orders.md): a signed-in
 * host starts one and shares its link, the app link `/group/` and a random code such as
 * `7K2M-QX9P` (U207); signed-in friends join through the link, up to 10 people in all, and add
 * their own items to one shared cart, each line labelled with its member; each person edits only
 * their own lines, and the host can remove anyone's. A friend can leave, which removes their
 * items; the host cannot leave, only cancel. The link works until the host places it through
 * Orders and pays, or cancels it; members then see its status, read-only. Every call needs
 * sign-in. The fake is `FakeGroupOrdersApi`.
 */
export abstract class GroupOrdersApi {
    /**
     * Starts a group order hosted by the signed-in customer, with a join token for its share
     * link. Starting again with the same key gives the group order already started.
     */
    abstract startGroupOrder(
        request: IStartGroupOrderRequest,
    ): Promise<Result<GroupOrder, StartGroupOrderFailure>>;

    /**
     * Joins the signed-in customer to the group order a share link's token is for; joining one
     * already joined gives it unchanged, open or not.
     */
    abstract joinGroupOrder(
        joinToken: JoinToken,
    ): Promise<Result<GroupOrder, JoinGroupOrderFailure>>;

    /**
     * A group order the signed-in customer is in, as it is now, open, placed or cancelled; Orders
     * reads it to place it.
     */
    abstract getGroupOrder(
        groupOrderId: GroupOrderId,
    ): Promise<Result<GroupOrder, ReadGroupOrderFailure>>;

    /**
     * Adds an item, at the menu's current prices, to the shared cart as the signed-in member's
     * line, under the combined-delivery limits (FND-57, FND-75).
     */
    abstract addItem(
        request: IAddGroupItemRequest,
    ): Promise<Result<GroupOrder, AddGroupItemFailure>>;

    /** Changes the quantity of one of the signed-in member's own lines (FND-100). */
    abstract changeLineQuantity(
        request: IChangeGroupLineRequest,
    ): Promise<Result<GroupOrder, EditGroupLineRequestFailure>>;

    /** Removes the signed-in member's own line, or, for the host, anyone's (FND-100). */
    abstract removeLine(
        request: IRemoveGroupLineRequest,
    ): Promise<Result<GroupOrder, EditGroupLineRequestFailure>>;

    /**
     * Records that the signed-in host placed the group order as an order, which Orders does as it
     * places it: its link stops working, and members see the order's status (FND-100).
     */
    abstract markPlaced(
        groupOrderId: GroupOrderId,
        orderId: OrderId,
    ): Promise<Result<GroupOrder, CloseGroupOrderFailure>>;

    /**
     * Takes the signed-in friend out of an open group order, with their items, and gives it as it
     * is after; they can no longer read it. The host cannot leave, only cancel (U207).
     */
    abstract leaveGroupOrder(
        groupOrderId: GroupOrderId,
    ): Promise<Result<GroupOrder, LeaveGroupOrderFailure>>;

    /** Cancels the signed-in host's open group order: its link stops working (FND-100). */
    abstract cancelGroupOrder(
        groupOrderId: GroupOrderId,
    ): Promise<Result<GroupOrder, CloseGroupOrderFailure>>;

    /**
     * Calls back with a group order as it is after each change to it from now on, such as a
     * friend joining or adding an item.
     */
    abstract watchGroupOrder(
        groupOrderId: GroupOrderId,
        listener: (groupOrder: GroupOrder) => void,
    ): ISubscription;
}
