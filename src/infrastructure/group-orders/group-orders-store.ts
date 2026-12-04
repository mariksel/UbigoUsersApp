import { List, Set } from 'immutable';

import { toCustomerId } from '../../domain/account/customer-id';
import { PersonName } from '../../domain/account/person-name';
import { CartLine } from '../../domain/cart/cart-line';
import type { IGroupMember } from '../../domain/group-orders/group-member';
import { GroupOrder } from '../../domain/group-orders/group-order';
import { toGroupOrderId } from '../../domain/group-orders/group-order-id';
import type { IGroupOrderLine } from '../../domain/group-orders/group-order-line';
import type { IGroupRestaurant } from '../../domain/group-orders/group-restaurant';
import { GroupOrderStatus } from '../../domain/group-orders/group-order-status';
import { toJoinToken } from '../../domain/group-orders/join-token';
import type { Illustration } from '../../domain/restaurants/illustration';
import { Illustration as Illustrations } from '../../domain/restaurants/illustration';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { MenuOption } from '../../domain/restaurants/menu-option';
import { toOptionId } from '../../domain/restaurants/option-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { required } from '../../domain/system/validation/required';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type {
    IPersistedGroupLine,
    IPersistedGroupMember,
    IPersistedGroupOption,
    IPersistedGroupOrder,
    IPersistedGroupRestaurant,
} from './persisted-group-order';
import { sampleGroupOrders } from './sample-group-orders';
import {
    GROUP_ORDER_MIGRATIONS,
    GROUP_ORDER_SCHEMA_VERSION,
    isPersistedGroupOrder,
} from './persisted-group-order';

/**
 * A group order as the fake keeps it: the group order, the key the host started it with, and
 * the keys of the item requests it has applied, so a repeated request changes nothing (O-3).
 */
export interface IStoredGroupOrder {
    /** The group order. */
    readonly groupOrder: GroupOrder;
    /** The key the host started it with. */
    readonly startKey: IdempotencyKey;
    /** The keys of the item requests it has applied. */
    readonly appliedKeys: Set<IdempotencyKey>;
}

/**
 * The fake backend's `group-orders` store: each group order's shared cart (FND-75). It starts,
 * and a reset restarts it, with the sample group order the demo customer hosts (U212).
 */
export const GROUP_ORDERS_STORE: IStoreDefinition<IPersistedGroupOrder> = {
    database: StorageDatabase.FakeBackend,
    name: 'group-orders',
    schemaVersion: GROUP_ORDER_SCHEMA_VERSION,
    seedVersion: 2,
    keyOf: (record) => record.groupOrderId,
    seed: ({ now }) => sampleGroupOrders(now),
    migrations: GROUP_ORDER_MIGRATIONS,
    isRecord: isPersistedGroupOrder,
};

const ILLUSTRATIONS: readonly Illustration[] = Object.values(Illustrations);

function toPersistedMember(member: IGroupMember): IPersistedGroupMember {
    return {
        customerId: member.customerId,
        firstName: member.name?.firstName ?? null,
        lastName: member.name?.lastName ?? null,
        joinedAt: toIsoTime(member.joinedAt),
    };
}

const toPersistedRestaurant = (restaurant: IGroupRestaurant): IPersistedGroupRestaurant => ({
    restaurantId: restaurant.restaurantId,
    name: restaurant.name,
    latitude: restaurant.position.latitude,
    longitude: restaurant.position.longitude,
});

const toPersistedOption = (option: MenuOption): IPersistedGroupOption => ({
    optionId: option.id,
    name: option.name,
    extraPriceLek: option.extraPrice,
});

function toPersistedLine({ memberId, restaurantId, line }: IGroupOrderLine): IPersistedGroupLine {
    return {
        memberId,
        restaurantId,
        menuItemId: line.menuItemId,
        name: line.name,
        illustration: line.illustration,
        priceLek: line.price,
        options: line.options.map(toPersistedOption).toArray(),
        quantity: line.quantity,
    };
}

/** A group order as it is stored. */
export function toPersistedGroupOrder(stored: IStoredGroupOrder): IPersistedGroupOrder {
    const { groupOrder } = stored;
    return {
        schemaVersion: GROUP_ORDER_SCHEMA_VERSION,
        groupOrderId: groupOrder.id,
        joinToken: groupOrder.joinToken,
        hostId: groupOrder.hostId,
        startKey: stored.startKey,
        startedAt: toIsoTime(groupOrder.startedAt),
        members: groupOrder.members.map(toPersistedMember).toArray(),
        restaurants: groupOrder.restaurants.map(toPersistedRestaurant).toArray(),
        lines: groupOrder.lines.map(toPersistedLine).toArray(),
        appliedKeys: stored.appliedKeys.toArray(),
        status: groupOrder.status,
        orderId: groupOrder.orderId,
    };
}

function memberOf(record: IPersistedGroupMember): IGroupMember {
    const { firstName, lastName } = record;
    const name =
        firstName === null || lastName === null
            ? null
            : PersonName.create({ firstName, lastName });
    return {
        customerId: toCustomerId(record.customerId),
        name,
        joinedAt: fromIsoTime(record.joinedAt),
    };
}

function restaurantOf(record: IPersistedGroupRestaurant): IGroupRestaurant {
    const position = GeoPoint.at(record.latitude, record.longitude);
    return { restaurantId: toRestaurantId(record.restaurantId), name: record.name, position };
}

function optionOf(record: IPersistedGroupOption): MenuOption {
    const id = toOptionId(record.optionId);
    const extraPrice = toMoney(record.extraPriceLek);
    return MenuOption.create({ id, name: record.name, extraPrice });
}

/** A stored illustration's key as the domain's; the stored check lets only known ones in. */
const illustrationOf = (key: string | null): Illustration | null =>
    ILLUSTRATIONS.find((known) => known === key) ?? null;

function lineOf(record: IPersistedGroupLine): IGroupOrderLine {
    const optionList = record.options.map(optionOf);
    const line = CartLine.create({
        menuItemId: toMenuItemId(record.menuItemId),
        name: record.name,
        illustration: illustrationOf(record.illustration),
        price: toMoney(record.priceLek),
        options: List(optionList),
        quantity: toCount(record.quantity),
    });
    const memberId = toCustomerId(record.memberId);
    return { memberId, restaurantId: toRestaurantId(record.restaurantId), line };
}

const STATUSES: readonly GroupOrderStatus[] = Object.values(GroupOrderStatus);

/** A stored status as the domain's; the stored check lets only known ones in. */
function statusOf(status: string): GroupOrderStatus {
    const known = STATUSES.find((each) => each === status);
    return required(known, `the group order status "${status}"`);
}

/** A stored group order as the fake uses it. It throws when the record breaks its rules. */
export function fromPersistedGroupOrder(record: IPersistedGroupOrder): IStoredGroupOrder {
    const members = record.members.map(memberOf);
    const restaurants = record.restaurants.map(restaurantOf);
    const lines = record.lines.map(lineOf);
    const keys = record.appliedKeys.map(toIdempotencyKey);
    const groupOrder = GroupOrder.create({
        id: toGroupOrderId(record.groupOrderId),
        joinToken: toJoinToken(record.joinToken),
        hostId: toCustomerId(record.hostId),
        startedAt: fromIsoTime(record.startedAt),
        members: List(members),
        restaurants: List(restaurants),
        lines: List(lines),
        status: statusOf(record.status),
        orderId: record.orderId === null ? null : toOrderId(record.orderId),
    });
    return {
        groupOrder,
        startKey: toIdempotencyKey(record.startKey),
        appliedKeys: Set(keys),
    };
}
