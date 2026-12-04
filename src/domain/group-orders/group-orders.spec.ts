import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toCustomerId } from '../account/customer-id';
import { ItemChoice } from '../restaurants/item-choice';
import { PEPPERONI, SIZE } from '../restaurants/menu.testing';
import { deepFrozen } from '../system/classes/deep-freeze.testing';
import type { FieldsOf } from '../system/classes/fields-of';
import { toCount } from '../system/math/math';
import type { Result } from '../system/results/result';
import { toOrderId } from '../system/ids/order-id';
import type { IGroupMember } from './group-member';
import { GroupOrder, MAX_MEMBERS, groupLineKey } from './group-order';
import { GroupOrderFailure } from './group-order-failure';
import { GroupOrderStatus } from './group-order-status';
import type { IGroupOrderLine } from './group-order-line';
import type { IGroupRestaurant } from './group-restaurant';
import {
    EAST,
    FAR,
    FIRST,
    FRIEND,
    HOST,
    NEW_GROUP_ORDER,
    NORTH,
    SALAD,
    SOUTH,
    STARTED_AT,
} from './group-orders.testing';
import { restaurantLimitFailure, restaurantsOutOfRange } from './restaurant-limits';

const ONE = toCount(1);
const TWO = toCount(2);
const STRANGER = toCustomerId('stranger');
const NO_RESTAURANTS = List<IGroupRestaurant>();
const ORDER_ID = toOrderId('order-1');
const OTHER_ORDER_ID = toOrderId('order-2');

/** The value of a result that must have succeeded. */
function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}

/** A friend with no name given, by their place among the friends. */
const friendNumber = (index: number): IGroupMember => ({
    customerId: toCustomerId(`friend-${index}`),
    name: null,
    joinedAt: STARTED_AT,
});

const STARTED = deepFrozen(NEW_GROUP_ORDER);
const JOINED = NEW_GROUP_ORDER.withMember(FRIEND);
const JOINED_ORDER = valueOf(JOINED);
const WITH_FRIEND = deepFrozen(JOINED_ORDER);
const NINE_FRIENDS = Array.from({ length: MAX_MEMBERS - 1 }, (_, index) => friendNumber(index));
const ELEVENTH = friendNumber(MAX_MEMBERS);

/** The group order with friends who joined, in turn. */
function joinedBy(friends: readonly IGroupMember[]): GroupOrder {
    return friends.reduce((groupOrder, friend) => {
        const joined = groupOrder.withMember(friend);
        return valueOf(joined);
    }, STARTED);
}

/** The group order with a salad added by the host, and one by the friend, from the first. */
function withBothSalads(): GroupOrder {
    const byHost = WITH_FRIEND.add(HOST.customerId, FIRST, SALAD, ONE);
    const byBoth = valueOf(byHost).add(FRIEND.customerId, FIRST, SALAD, TWO);
    return valueOf(byBoth);
}

/** The key of a member's first line. */
function keyOf(groupOrder: GroupOrder, memberId: IGroupMember['customerId']): string {
    const line = groupOrder.linesOf(memberId).first()!;
    return groupLineKey(line);
}

/** The group order placed by its host. */
function placedOrder(): GroupOrder {
    const placed = WITH_FRIEND.placed(HOST.customerId, ORDER_ID);
    return valueOf(placed);
}

/** The group order cancelled by its host. */
function cancelledOrder(): GroupOrder {
    const cancelled = WITH_FRIEND.cancelled(HOST.customerId);
    return valueOf(cancelled);
}

/** The group order with a salad from each restaurant, added by the host, in turn. */
function withSaladsFrom(...restaurants: readonly IGroupRestaurant[]): GroupOrder {
    return restaurants.reduce((groupOrder, restaurant) => {
        const added = groupOrder.add(HOST.customerId, restaurant, SALAD, ONE);
        return valueOf(added);
    }, WITH_FRIEND);
}

/** The restaurants' IDs, in order. */
const idsOf = (restaurants: List<IGroupRestaurant>): string[] =>
    restaurants.map((restaurant) => restaurant.restaurantId).toArray();

/** A group order's fields, to make it again. */
function fieldsOf(groupOrder: GroupOrder): FieldsOf<GroupOrder> {
    return {
        id: groupOrder.id,
        joinToken: groupOrder.joinToken,
        hostId: groupOrder.hostId,
        startedAt: groupOrder.startedAt,
        members: groupOrder.members,
        restaurants: groupOrder.restaurants,
        lines: groupOrder.lines,
        status: groupOrder.status,
        orderId: groupOrder.orderId,
    };
}

/** The host's line of a salad from the first restaurant. */
function saladLine(): IGroupOrderLine {
    const added = NEW_GROUP_ORDER.add(HOST.customerId, FIRST, SALAD, ONE);
    return valueOf(added).lines.first()!;
}

/** The pepperoni pizza in one of its sizes. */
function pizzaOfSize(index: number): ItemChoice {
    const size = SIZE.options.get(index)!;
    const choice = ItemChoice.choose(PEPPERONI, [size.id]);
    return valueOf(choice);
}

const SALAD_LINE = saladLine();

describe('a group order', () => {
    it('starts with its host alone and an empty shared cart', () => {
        const groupOrder = STARTED;

        const members = groupOrder.members.toArray();
        expect(groupOrder.hostId).toBe(HOST.customerId);
        expect(groupOrder.startedAt).toBe(HOST.joinedAt);
        expect(members).toEqual([HOST]);
        expect(groupOrder.lines.size).toBe(0);
        expect(groupOrder.restaurants.size).toBe(0);
    });

    it('takes a friend who joins, once', () => {
        const again = WITH_FRIEND.withMember(FRIEND);

        const isMember = WITH_FRIEND.isMember(FRIEND.customerId);
        expect(isMember).toBe(true);
        expect(again).toEqual({ isOk: true, value: WITH_FRIEND });
    });

    it('takes up to 10 people, its host included', () => {
        const full = joinedBy(NINE_FRIENDS);

        const result = full.withMember(ELEVENTH);

        expect(full.members.size).toBe(MAX_MEMBERS);
        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.Full });
    });

    it.each([
        ['placed', placedOrder],
        ['cancelled', cancelledOrder],
    ])('takes no one new once %s, but still its members', (_case, closed) => {
        const groupOrder = closed();

        const stranger = groupOrder.withMember(ELEVENTH);
        const member = groupOrder.withMember(FRIEND);

        expect(stranger).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
        expect(member).toEqual({ isOk: true, value: groupOrder });
    });

    it("labels each line with the member who added it, apart from others' lines", () => {
        const byHost = WITH_FRIEND.add(HOST.customerId, FIRST, SALAD, ONE);
        const byBoth = valueOf(byHost).add(FRIEND.customerId, FIRST, SALAD, TWO);

        const groupOrder = valueOf(byBoth);

        const hostLines = groupOrder.linesOf(HOST.customerId);
        const friendLines = groupOrder.linesOf(FRIEND.customerId);
        expect(groupOrder.lines.size).toBe(2);
        expect(hostLines.first()?.line.quantity).toBe(1);
        expect(friendLines.first()?.line.quantity).toBe(2);
    });

    it("adds to a member's line of the same item and options", () => {
        const once = WITH_FRIEND.add(FRIEND.customerId, FIRST, SALAD, ONE);
        const twice = valueOf(once).add(FRIEND.customerId, FIRST, SALAD, TWO);

        const groupOrder = valueOf(twice);

        expect(groupOrder.lines.size).toBe(1);
        expect(groupOrder.lines.first()?.line.quantity).toBe(3);
    });

    it('keeps the same item with other options on a line of its own', () => {
        const small = pizzaOfSize(0);
        const large = pizzaOfSize(2);
        const once = WITH_FRIEND.add(HOST.customerId, FIRST, small, ONE);

        const twice = valueOf(once).add(HOST.customerId, FIRST, large, ONE);

        expect(valueOf(twice).lines.size).toBe(2);
    });

    it('holds up to three restaurants, the first first', () => {
        const groupOrder = withSaladsFrom(FIRST, NORTH, EAST, NORTH);

        const ids = idsOf(groupOrder.restaurants);
        expect(ids).toEqual(['first', 'north', 'east']);
    });

    it('refuses a fourth restaurant', () => {
        const three = withSaladsFrom(FIRST, NORTH, EAST);

        const result = three.add(FRIEND.customerId, SOUTH, SALAD, ONE);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.TooManyRestaurants });
    });

    it('refuses a restaurant more than 2 km from the first', () => {
        const one = withSaladsFrom(FIRST);

        const result = one.add(FRIEND.customerId, FAR, SALAD, ONE);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.RestaurantTooFar });
    });

    it('measures from the first restaurant, not the others', () => {
        const two = withSaladsFrom(FIRST, NORTH);

        const result = two.add(FRIEND.customerId, SOUTH, SALAD, ONE);

        expect(result.isOk).toBe(true);
    });

    it.each([
        ['placed', placedOrder],
        ['cancelled', cancelledOrder],
    ])('takes no item once %s', (_case, closed) => {
        const groupOrder = closed();

        const result = groupOrder.add(FRIEND.customerId, FIRST, SALAD, ONE);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
    });

    it('lets only a member add', () => {
        const adding = (): unknown => STARTED.add(STRANGER, FIRST, SALAD, ONE);

        expect(adding).toThrow(RangeError);
    });

    it('takes a friend out with their lines, and the restaurants left with none', () => {
        const byHost = withSaladsFrom(FIRST);
        const byFriend = byHost.add(FRIEND.customerId, NORTH, SALAD, ONE);

        const groupOrder = valueOf(byFriend).withoutMember(FRIEND.customerId);

        const isMember = groupOrder.isMember(FRIEND.customerId);
        const ids = idsOf(groupOrder.restaurants);
        expect(isMember).toBe(false);
        expect(groupOrder.lines.size).toBe(1);
        expect(ids).toEqual(['first']);
    });

    it('never takes its host out', () => {
        const leaving = (): unknown => STARTED.withoutMember(HOST.customerId);

        expect(leaving).toThrow(RangeError);
    });

    it('flags a restaurant out of range once the first changed', () => {
        const byFriend = WITH_FRIEND.add(FRIEND.customerId, FIRST, SALAD, ONE);
        const north = valueOf(byFriend).add(HOST.customerId, NORTH, SALAD, ONE);
        const south = valueOf(north).add(HOST.customerId, SOUTH, SALAD, ONE);

        const groupOrder = valueOf(south).withoutMember(FRIEND.customerId);

        const ids = idsOf(groupOrder.restaurants);
        const outOfRange = groupOrder.outOfRangeRestaurants();
        const flagged = idsOf(outOfRange);
        expect(ids).toEqual(['north', 'south']);
        expect(flagged).toEqual(['south']);
    });

    it.each([
        ['eleven people', { members: List([...NINE_FRIENDS, HOST, ELEVENTH]) }],
        ['an order while it is open', { orderId: ORDER_ID }],
        ['no order once it was placed', { status: GroupOrderStatus.Placed }],
        ['a host who is not a member', { members: List([FRIEND]) }],
        ['a member twice', { members: List([HOST, HOST]) }],
        ['a restaurant twice', { restaurants: List([FIRST, FIRST]) }],
        ['four restaurants', { restaurants: List([FIRST, NORTH, SOUTH, EAST]) }],
        [
            'a line of someone who is not a member',
            {
                restaurants: List([FIRST]),
                lines: List([{ ...SALAD_LINE, memberId: STRANGER }]),
            },
        ],
        ['a line of a restaurant it does not hold', { lines: List([SALAD_LINE]) }],
    ])('cannot be made with %s', (_case, change) => {
        const fields = { ...fieldsOf(STARTED), ...change };

        const making = (): GroupOrder => GroupOrder.create(fields);

        expect(making).toThrow(RangeError);
    });

    it('is made again from its fields', () => {
        const groupOrder = withSaladsFrom(FIRST, NORTH);
        const fields = fieldsOf(groupOrder);

        const made = GroupOrder.create(fields);

        expect(made).toEqual(groupOrder);
    });
});

describe("editing a group order's lines", () => {
    it("changes a member's own line", () => {
        const groupOrder = withBothSalads();
        const key = keyOf(groupOrder, FRIEND.customerId);

        const result = groupOrder.withQuantity(FRIEND.customerId, key, ONE);

        const line = valueOf(result).linesOf(FRIEND.customerId).first();
        expect(line?.line.quantity).toBe(1);
    });

    it("changes no one else's line, not even the host", () => {
        const groupOrder = withBothSalads();
        const key = keyOf(groupOrder, FRIEND.customerId);

        const result = groupOrder.withQuantity(HOST.customerId, key, ONE);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.NotYours });
    });

    it("removes a member's own line", () => {
        const groupOrder = withBothSalads();
        const key = keyOf(groupOrder, FRIEND.customerId);

        const result = groupOrder.withoutLine(FRIEND.customerId, key);

        const friendLines = valueOf(result).linesOf(FRIEND.customerId);
        expect(friendLines.size).toBe(0);
    });

    it("lets a friend remove no one else's line", () => {
        const groupOrder = withBothSalads();
        const key = keyOf(groupOrder, HOST.customerId);

        const result = groupOrder.withoutLine(FRIEND.customerId, key);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.NotYours });
    });

    it("lets the host remove anyone's line, and a restaurant left with none", () => {
        const added = WITH_FRIEND.add(FRIEND.customerId, FIRST, SALAD, ONE);
        const groupOrder = valueOf(added);
        const key = keyOf(groupOrder, FRIEND.customerId);

        const result = groupOrder.withoutLine(HOST.customerId, key);

        const removed = valueOf(result);
        expect(removed.lines.size).toBe(0);
        expect(removed.restaurants.size).toBe(0);
    });

    it('finds no line that is not there', () => {
        const groupOrder = withBothSalads();

        const changed = groupOrder.withQuantity(HOST.customerId, 'none', ONE);
        const removed = groupOrder.withoutLine(HOST.customerId, 'none');

        expect(changed).toEqual({ isOk: false, code: GroupOrderFailure.LineNotFound });
        expect(removed).toEqual({ isOk: false, code: GroupOrderFailure.LineNotFound });
    });

    it('changes no line once the host placed it', () => {
        const groupOrder = withBothSalads();
        const key = keyOf(groupOrder, HOST.customerId);
        const placed = groupOrder.placed(HOST.customerId, ORDER_ID);

        const result = valueOf(placed).withoutLine(HOST.customerId, key);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
    });
});

describe('placing or cancelling a group order', () => {
    it('is placed by its host as an order, once', () => {
        const groupOrder = placedOrder();

        const again = groupOrder.placed(HOST.customerId, ORDER_ID);
        const other = groupOrder.placed(HOST.customerId, OTHER_ORDER_ID);

        const isOpen = groupOrder.isOpen();
        expect(groupOrder.status).toBe(GroupOrderStatus.Placed);
        expect(groupOrder.orderId).toBe(ORDER_ID);
        expect(isOpen).toBe(false);
        expect(again).toEqual({ isOk: true, value: groupOrder });
        expect(other).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
    });

    it('is cancelled by its host, once, and then not placed', () => {
        const groupOrder = cancelledOrder();

        const again = groupOrder.cancelled(HOST.customerId);
        const placed = groupOrder.placed(HOST.customerId, ORDER_ID);

        expect(groupOrder.status).toBe(GroupOrderStatus.Cancelled);
        expect(again).toEqual({ isOk: true, value: groupOrder });
        expect(placed).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
    });

    it('is not cancelled once placed', () => {
        const groupOrder = placedOrder();

        const result = groupOrder.cancelled(HOST.customerId);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
    });

    it('is placed or cancelled by its host only', () => {
        const placed = WITH_FRIEND.placed(FRIEND.customerId, ORDER_ID);
        const cancelled = WITH_FRIEND.cancelled(FRIEND.customerId);

        expect(placed).toEqual({ isOk: false, code: GroupOrderFailure.NotHost });
        expect(cancelled).toEqual({ isOk: false, code: GroupOrderFailure.NotHost });
    });
});

describe('leaving a group order', () => {
    it('takes a friend out, with their items, while it is open', () => {
        const groupOrder = withBothSalads();

        const left = groupOrder.left(FRIEND.customerId);

        const remaining = valueOf(left);
        const isMember = remaining.isMember(FRIEND.customerId);
        expect(isMember).toBe(false);
        expect(remaining.linesOf(FRIEND.customerId).size).toBe(0);
        expect(remaining.linesOf(HOST.customerId).size).toBe(1);
    });

    it('is refused to the host, who can only cancel it', () => {
        const result = WITH_FRIEND.left(HOST.customerId);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.HostCannotLeave });
    });

    it.each([
        ['placed', placedOrder],
        ['cancelled', cancelledOrder],
    ])('is refused once it was %s', (_status, closed) => {
        const groupOrder = closed();

        const result = groupOrder.left(FRIEND.customerId);

        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
    });

    it('is a bug for a customer who is not in it', () => {
        const leaving = (): unknown => WITH_FRIEND.left(STRANGER);

        expect(leaving).toThrow(RangeError);
    });
});

describe('the combined-delivery limits', () => {
    it('let any restaurant be the first', () => {
        const failure = restaurantLimitFailure(NO_RESTAURANTS, FAR);

        expect(failure).toBeUndefined();
    });

    it('flag nothing without restaurants', () => {
        const flagged = restaurantsOutOfRange(NO_RESTAURANTS);

        expect(flagged.size).toBe(0);
    });
});
