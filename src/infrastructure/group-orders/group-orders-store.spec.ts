import { Set } from 'immutable';
import { describe, expect, it } from 'vitest';

import { ItemChoice } from '../../domain/restaurants/item-choice';
import { EXTRAS, PEPPERONI, SIZE } from '../../domain/restaurants/menu.testing';
import {
    FIRST,
    FRIEND,
    HOST,
    NEW_GROUP_ORDER,
    NORTH,
    SALAD,
} from '../../domain/group-orders/group-orders.testing';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import type { Result } from '../../domain/system/results/result';
import type { IStoredGroupOrder } from './group-orders-store';
import {
    GROUP_ORDERS_STORE,
    fromPersistedGroupOrder,
    toPersistedGroupOrder,
} from './group-orders-store';
import { upgradedRecord } from '../system/fake-backend/record-upgrade';
import { isPersistedGroupOrder } from './persisted-group-order';
import { SAMPLE_JOIN_CODE } from './sample-group-orders';

const ONE = toCount(1);
const START_KEY = toIdempotencyKey('start-1');
const ADD_KEY = toIdempotencyKey('add-1');
const ORDER_ID = toOrderId('order-1');

/** The value of a result that must have succeeded. */
function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}

/** A group order the friend joined, with the host's salad and the friend's pizza with options. */
function busyGroupOrder(): IStoredGroupOrder {
    const size = SIZE.options.get(1)!;
    const extra = EXTRAS.options.get(0)!;
    const pizza = ItemChoice.choose(PEPPERONI, [size.id, extra.id]);
    const joining = NEW_GROUP_ORDER.withMember(FRIEND);
    const joined = valueOf(joining);
    const salad = joined.add(HOST.customerId, FIRST, SALAD, ONE);
    const pizzaChoice = valueOf(pizza);
    const both = valueOf(salad).add(FRIEND.customerId, NORTH, pizzaChoice, ONE);
    const appliedKeys = Set<IdempotencyKey>([ADD_KEY]);
    return { groupOrder: valueOf(both), startKey: START_KEY, appliedKeys };
}

const BUSY = busyGroupOrder();
const RECORD = toPersistedGroupOrder(BUSY);

describe('a stored group order', () => {
    it('reads back as it was written', () => {
        const isRecord = isPersistedGroupOrder(RECORD);

        const read = fromPersistedGroupOrder(RECORD);

        expect(isRecord).toBe(true);
        expect(read).toEqual(BUSY);
    });

    it('reads back placed, with its order', () => {
        const placing = BUSY.groupOrder.placed(HOST.customerId, ORDER_ID);
        const placed = { ...BUSY, groupOrder: valueOf(placing) };
        const record = toPersistedGroupOrder(placed);

        const read = fromPersistedGroupOrder(record);

        expect(read).toEqual(placed);
    });

    it('is keyed by its ID, and starts with the sample group order, open, with code 7K2M-QX9P', () => {
        const key = GROUP_ORDERS_STORE.keyOf(RECORD);
        const now = BUSY.groupOrder.startedAt;

        const seed = GROUP_ORDERS_STORE.seed({ now });
        const isEveryRecordValid = seed.every(isPersistedGroupOrder);
        const groupOrders = seed.map((record) => fromPersistedGroupOrder(record).groupOrder);
        const codes = groupOrders.map((groupOrder) => groupOrder.joinToken);
        const isOpen = groupOrders.every((groupOrder) => groupOrder.isOpen());
        const lineCounts = groupOrders.map((groupOrder) => groupOrder.lines.size);

        expect(key).toBe(BUSY.groupOrder.id);
        expect(isEveryRecordValid).toBe(true);
        expect(codes).toEqual([SAMPLE_JOIN_CODE]);
        expect(isOpen).toBe(true);
        expect(lineCounts).toEqual([2]);
        expect(GROUP_ORDERS_STORE.seedVersion).toBe(2);
    });

    it.each([
        ['not an object', null],
        ['of another schema version', { ...RECORD, schemaVersion: 1 }],
        ['without a join token', { ...RECORD, joinToken: '' }],
        ['with a join token that is not a code', { ...RECORD, joinToken: 'token-1' }],
        ['with a bad start time', { ...RECORD, startedAt: 'yesterday' }],
        [
            'with a member with only a first name',
            { ...RECORD, members: [{ ...RECORD.members[0]!, lastName: null }] },
        ],
        [
            'with a restaurant with no position',
            { ...RECORD, restaurants: [{ ...RECORD.restaurants[0]!, latitude: 'north' }] },
        ],
        [
            'with a line of an unknown picture',
            { ...RECORD, lines: [{ ...RECORD.lines[0]!, illustration: 'unknown' }] },
        ],
        [
            'with a line of no quantity',
            { ...RECORD, lines: [{ ...RECORD.lines[0]!, quantity: 0 }] },
        ],
        [
            'with an option of no name',
            {
                ...RECORD,
                lines: [{ ...RECORD.lines[1]!, options: [{ optionId: 'x', name: ' ' }] }],
            },
        ],
        ['with lines that are not a list', { ...RECORD, lines: 'none' }],
        ['with a bad applied key', { ...RECORD, appliedKeys: ['not a key'] }],
        ['of an unknown status', { ...RECORD, status: 'closed' }],
        ['with a bad order ID', { ...RECORD, orderId: 'not an ID' }],
    ])('is refused when it is %s', (_case, value) => {
        const isRecord = isPersistedGroupOrder(value);

        expect(isRecord).toBe(false);
    });
});

describe('a group order stored before join tokens were codes', () => {
    const oldJoinId = '00000000-0000-4000-8000-000000000001';
    const versionOne = { ...RECORD, schemaVersion: 1, joinToken: oldJoinId };

    it('reads with a code worked out from its old token, the same each time', () => {
        const upgraded = upgradedRecord(versionOne, GROUP_ORDERS_STORE);
        const again = upgradedRecord(versionOne, GROUP_ORDERS_STORE);

        expect(upgraded?.wasMigrated).toBe(true);
        expect(upgraded?.record.joinToken).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
        expect(again?.record.joinToken).toBe(upgraded?.record.joinToken);
    });

    it('is not read when it has no token', () => {
        const record = { ...versionOne, joinToken: 7 };

        const upgraded = upgradedRecord(record, GROUP_ORDERS_STORE);

        expect(upgraded).toBeUndefined();
    });
});
