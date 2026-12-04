import { List } from 'immutable';

import type { CustomerId } from '../account/customer-id';
import { CartLine } from '../cart/cart-line';
import type { ItemChoice } from '../restaurants/item-choice';
import type { FieldsOf } from '../system/classes/fields-of';
import type { OrderId } from '../system/ids/order-id';
import type { Count } from '../system/math/math';
import { toCount } from '../system/math/math';
import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import { required } from '../system/validation/required';
import type { Instant } from '../system/time/instant';
import type { IGroupMember } from './group-member';
import { GroupOrderFailure } from './group-order-failure';
import type { GroupOrderId } from './group-order-id';
import type { IGroupOrderLine } from './group-order-line';
import { GroupOrderStatus } from './group-order-status';
import type { IGroupRestaurant } from './group-restaurant';
import type { JoinToken } from './join-token';
import type { RestaurantLimitFailure } from './restaurant-limits';
import {
    MAX_RESTAURANTS,
    restaurantLimitFailure,
    restaurantsOutOfRange,
} from './restaurant-limits';

const MOST_MEMBERS = 10;

/** The most people a group order can have, its host included (FND-100). */
export const MAX_MEMBERS: Count = toCount(MOST_MEMBERS);

/**
 * What names a line of the shared cart, and makes two lines one: the same member, restaurant,
 * item and options.
 */
export const groupLineKey = (line: IGroupOrderLine): string =>
    `${line.memberId}|${line.restaurantId}|${line.line.key()}`;

/** Why a customer cannot join a group order. */
export type JoinGroupFailure = typeof GroupOrderFailure.Full | typeof GroupOrderFailure.Closed;

/** Why an item cannot be added to a group order. */
export type AddToGroupFailure = typeof GroupOrderFailure.Closed | RestaurantLimitFailure;

/** Why a member cannot change or remove a line. */
export type EditGroupLineFailure =
    | typeof GroupOrderFailure.Closed
    | typeof GroupOrderFailure.LineNotFound
    | typeof GroupOrderFailure.NotYours;

/** Why a customer cannot place or cancel a group order. */
export type CloseGroupFailure = typeof GroupOrderFailure.NotHost | typeof GroupOrderFailure.Closed;

/** Why a member cannot leave a group order. */
export type LeaveGroupFailure =
    typeof GroupOrderFailure.HostCannotLeave | typeof GroupOrderFailure.Closed;

/** Why a group order's members break its rules, or undefined when they keep them. */
function memberInvalidity(fields: FieldsOf<GroupOrder>): string | undefined {
    const memberIds = fields.members.map((member) => member.customerId).toSet();
    if (memberIds.size !== fields.members.size || !memberIds.has(fields.hostId)) {
        return 'has its host among its members, each once';
    }
    if (fields.members.size > MAX_MEMBERS) {
        return `has at most ${MAX_MEMBERS} people`;
    }
    const isPlaced = fields.status === GroupOrderStatus.Placed;
    return isPlaced === (fields.orderId !== null)
        ? undefined
        : 'has an order exactly when it was placed';
}

/** Why a group order's fields break its rules, or undefined when they keep them. */
function invalidity(fields: FieldsOf<GroupOrder>): string | undefined {
    const memberProblem = memberInvalidity(fields);
    if (memberProblem !== undefined) {
        return memberProblem;
    }
    const memberIds = fields.members.map((member) => member.customerId).toSet();
    const restaurantIds = fields.restaurants.map((restaurant) => restaurant.restaurantId).toSet();
    if (restaurantIds.size !== fields.restaurants.size) {
        return 'holds each restaurant once';
    }
    if (fields.restaurants.size > MAX_RESTAURANTS) {
        return `holds at most ${MAX_RESTAURANTS} restaurants`;
    }
    const isEveryLineKnown = fields.lines.every(
        (line) => memberIds.has(line.memberId) && restaurantIds.has(line.restaurantId),
    );
    return isEveryLineKnown
        ? undefined
        : 'labels each line with a member and one of its restaurants';
}

/**
 * A group order: the shared cart a signed-in host started, which signed-in friends join through
 * its link, up to 10 people in all, and add their own items to, each line labelled with its
 * member; each person edits only their own lines, and the host can remove anyone's. A friend
 * can leave, which removes their items; the host cannot leave, only cancel. The link works until
 * the host places it through Orders and pays, or cancels it; then members see its status,
 * read-only (FND-75, FND-100, U207, docs/design/modules/group-orders.md). It combines at most
 * three restaurants, each within 2 km of the first, as any combined delivery (FND-57).
 */
export class GroupOrder {
    /** A group order from its fields, which must keep its rules. */
    static create(fields: FieldsOf<GroupOrder>): GroupOrder {
        const problem = invalidity(fields);
        if (problem !== undefined) {
            throw new RangeError(`Group order ${fields.id} ${problem}.`);
        }
        return new GroupOrder(
            fields.id,
            fields.joinToken,
            fields.hostId,
            fields.startedAt,
            fields.members,
            fields.restaurants,
            fields.lines,
            fields.status,
            fields.orderId,
        );
    }

    /** A group order a host has just started, with no items yet and no one else in it. */
    static createNew(id: GroupOrderId, joinToken: JoinToken, host: IGroupMember): GroupOrder {
        const members = List.of(host);
        const restaurants = List<IGroupRestaurant>();
        const lines = List<IGroupOrderLine>();
        return new GroupOrder(
            id,
            joinToken,
            host.customerId,
            host.joinedAt,
            members,
            restaurants,
            lines,
            GroupOrderStatus.Open,
            null,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The backend's ID for it. */
        readonly id: GroupOrderId,
        /** What its share link carries, so friends can join. */
        readonly joinToken: JoinToken,
        /** The customer who started it, and who places and pays for it. */
        readonly hostId: CustomerId,
        /** When the host started it. */
        readonly startedAt: Instant,
        /** The host, then each friend, in the order they joined. */
        readonly members: List<IGroupMember>,
        /** The restaurants it holds items from, the first restaurant first. */
        readonly restaurants: List<IGroupRestaurant>,
        /** The shared cart's lines, each labelled with its member, in the order added. */
        readonly lines: List<IGroupOrderLine>,
        /** Whether its link still works, or the host placed or cancelled it. */
        readonly status: GroupOrderStatus,
        /** The order the host placed it as; null until then. */
        readonly orderId: OrderId | null,
    ) {
        Object.freeze(this);
    }

    /** Whether a customer is in it: the host, or a friend who joined. */
    isMember(customerId: CustomerId): boolean {
        return this.members.some((member) => member.customerId === customerId);
    }

    /** Whether its link still works and its shared cart can change. */
    isOpen(): boolean {
        return this.status === GroupOrderStatus.Open;
    }

    /**
     * It with a friend who joined through its link; one already in it changes nothing. No one
     * joins once it has 10 people, or once the host placed or cancelled it (FND-100).
     */
    withMember(member: IGroupMember): Result<GroupOrder, JoinGroupFailure> {
        if (this.isMember(member.customerId)) {
            return succeed(this);
        }
        if (!this.isOpen()) {
            return fail(GroupOrderFailure.Closed);
        }
        if (this.members.size >= MAX_MEMBERS) {
            return fail(GroupOrderFailure.Full);
        }
        const members = this.members.push(member);
        const joined = this.with({ members });
        return succeed(joined);
    }

    /**
     * It with a member's item added, from a restaurant: to the member's line of the same item
     * and options when there is one, or as a new line. A restaurant that would break the
     * combined-delivery limits is refused (FND-57), as is any item once the host placed or
     * cancelled it (FND-100). Only a member can add.
     */
    add(
        memberId: CustomerId,
        restaurant: IGroupRestaurant,
        choice: ItemChoice,
        quantity: Count,
    ): Result<GroupOrder, AddToGroupFailure> {
        if (!this.isMember(memberId)) {
            throw new RangeError(`${memberId} has not joined group order ${this.id}.`);
        }
        if (!this.isOpen()) {
            return fail(GroupOrderFailure.Closed);
        }
        const failure = restaurantLimitFailure(this.restaurants, restaurant);
        if (failure !== undefined) {
            return fail(failure);
        }
        const isKnown = this.restaurants.some(
            (known) => known.restaurantId === restaurant.restaurantId,
        );
        const restaurants = isKnown ? this.restaurants : this.restaurants.push(restaurant);
        const line = CartLine.ofChoice(choice, quantity);
        const added: IGroupOrderLine = { memberId, restaurantId: restaurant.restaurantId, line };
        const lines = this.withLine(added);
        const groupOrder = this.with({ restaurants, lines });
        return succeed(groupOrder);
    }

    /**
     * It with a member's own line at a new quantity, from 1: each person edits only their own
     * items, while the group order is open (FND-100).
     */
    withQuantity(
        memberId: CustomerId,
        key: string,
        quantity: Count,
    ): Result<GroupOrder, EditGroupLineFailure> {
        const index = this.editableIndex(memberId, key, false);
        if (!index.isOk) {
            return index;
        }
        const found = this.lines.get(index.value);
        const existing = required(found, `line ${key}`);
        const line = existing.line.withQuantity(quantity);
        const lines = this.lines.set(index.value, { ...existing, line });
        const changed = this.with({ lines });
        return succeed(changed);
    }

    /**
     * It without a line: a member removes their own, and the host anyone's, while the group
     * order is open (FND-100). A restaurant left with no lines goes too.
     */
    withoutLine(memberId: CustomerId, key: string): Result<GroupOrder, EditGroupLineFailure> {
        const index = this.editableIndex(memberId, key, memberId === this.hostId);
        if (!index.isOk) {
            return index;
        }
        const lines = this.lines.delete(index.value);
        const remaining = this.linesAndRestaurants(lines);
        const changed = this.with(remaining);
        return succeed(changed);
    }

    /**
     * It placed by its host as an order: its link stops working, and members see its status
     * (FND-100). Placing it again as the same order changes nothing.
     */
    placed(customerId: CustomerId, orderId: OrderId): Result<GroupOrder, CloseGroupFailure> {
        if (customerId !== this.hostId) {
            return fail(GroupOrderFailure.NotHost);
        }
        if (this.orderId === orderId) {
            return succeed(this);
        }
        if (!this.isOpen()) {
            return fail(GroupOrderFailure.Closed);
        }
        const placed = this.with({ status: GroupOrderStatus.Placed, orderId });
        return succeed(placed);
    }

    /**
     * It cancelled by its host: its link stops working, and members see so (FND-100). Cancelling
     * it again changes nothing; a placed one cannot be cancelled here.
     */
    cancelled(customerId: CustomerId): Result<GroupOrder, CloseGroupFailure> {
        if (customerId !== this.hostId) {
            return fail(GroupOrderFailure.NotHost);
        }
        if (this.status === GroupOrderStatus.Cancelled) {
            return succeed(this);
        }
        if (!this.isOpen()) {
            return fail(GroupOrderFailure.Closed);
        }
        const cancelled = this.with({ status: GroupOrderStatus.Cancelled });
        return succeed(cancelled);
    }

    /**
     * It without a friend who left, and their lines, while it is open (FND-100, U207); a
     * restaurant left with no lines goes too. The host cannot leave, only cancel it.
     */
    left(customerId: CustomerId): Result<GroupOrder, LeaveGroupFailure> {
        if (!this.isMember(customerId)) {
            throw new RangeError(`${customerId} has not joined group order ${this.id}.`);
        }
        if (customerId === this.hostId) {
            return fail(GroupOrderFailure.HostCannotLeave);
        }
        if (!this.isOpen()) {
            return fail(GroupOrderFailure.Closed);
        }
        const without = this.withoutMember(customerId);
        return succeed(without);
    }

    /**
     * It without a friend and their lines, as when their account is deleted; a restaurant left
     * with no lines goes too, so the next may become the first. The host cannot be taken out.
     */
    withoutMember(customerId: CustomerId): GroupOrder {
        if (customerId === this.hostId) {
            throw new RangeError(`The host cannot leave group order ${this.id}.`);
        }
        const members = this.members.filter((member) => member.customerId !== customerId);
        const lines = this.lines.filter((line) => line.memberId !== customerId);
        return this.with({ members, ...this.linesAndRestaurants(lines) });
    }

    /**
     * The restaurants, after the first, more than 2 km from the first, flagged for the customer
     * to remove once the first restaurant changed (FND-57); none while each was added in range.
     */
    outOfRangeRestaurants(): List<IGroupRestaurant> {
        return restaurantsOutOfRange(this.restaurants);
    }

    /** A member's lines, in the order they were added. */
    linesOf(memberId: CustomerId): List<IGroupOrderLine> {
        return this.lines.filter((line) => line.memberId === memberId);
    }

    /**
     * Where a line a member may edit is: their own, or anyone's when they may edit every line,
     * while the group order is open.
     */
    private editableIndex(
        memberId: CustomerId,
        key: string,
        isAnyLine: boolean,
    ): Result<number, EditGroupLineFailure> {
        if (!this.isOpen()) {
            return fail(GroupOrderFailure.Closed);
        }
        const index = this.lines.findIndex((line) => groupLineKey(line) === key);
        const line = index === -1 ? undefined : this.lines.get(index);
        if (line === undefined) {
            return fail(GroupOrderFailure.LineNotFound);
        }
        return isAnyLine || line.memberId === memberId
            ? succeed(index)
            : fail(GroupOrderFailure.NotYours);
    }

    /** These lines, and only the restaurants they still hold items from. */
    private linesAndRestaurants(
        lines: List<IGroupOrderLine>,
    ): Pick<FieldsOf<GroupOrder>, 'lines' | 'restaurants'> {
        const restaurantIds = lines.map((line) => line.restaurantId).toSet();
        const restaurants = this.restaurants.filter((restaurant) =>
            restaurantIds.has(restaurant.restaurantId),
        );
        return { restaurants, lines };
    }

    /** The lines with one added, or merged into the same member's line of the same item. */
    private withLine(added: IGroupOrderLine): List<IGroupOrderLine> {
        const key = groupLineKey(added);
        const index = this.lines.findIndex((line) => groupLineKey(line) === key);
        // Not `get(index)` alone: Immutable.js reads -1, for no line found, as the last line.
        const existing = index === -1 ? undefined : this.lines.get(index);
        if (existing === undefined) {
            return this.lines.push(added);
        }
        const quantity = toCount(existing.line.quantity + added.line.quantity);
        const line = existing.line.withQuantity(quantity);
        return this.lines.set(index, { ...existing, line });
    }

    private with(changes: Partial<FieldsOf<GroupOrder>>): GroupOrder {
        return GroupOrder.create({ ...this.fields(), ...changes });
    }

    private fields(): FieldsOf<GroupOrder> {
        return {
            id: this.id,
            joinToken: this.joinToken,
            hostId: this.hostId,
            startedAt: this.startedAt,
            members: this.members,
            restaurants: this.restaurants,
            lines: this.lines,
            status: this.status,
            orderId: this.orderId,
        };
    }
}
