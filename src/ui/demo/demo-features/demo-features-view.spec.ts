import { describe, expect, it } from 'vitest';

import type { IDemoWarehouse } from '../../../application-core/demo/demo-feature-views';
import type { IMembershipSnapshot } from '../../../application-core/membership/membership-snapshot';
import { PersonName } from '../../../domain/account/person-name';
import { toCustomerId } from '../../../domain/account/customer-id';
import { groupLineKey } from '../../../domain/group-orders/group-order';
import {
    FIRST,
    FRIEND,
    HOST,
    NEW_GROUP_ORDER,
    SALAD,
} from '../../../domain/group-orders/group-orders.testing';
import { MembershipState } from '../../../domain/membership/membership-state';
import { CardRefund } from '../../../domain/payments/card-refund';
import { toPaymentId } from '../../../domain/payments/payment-id';
import { toRefundId } from '../../../domain/payments/refund-id';
import { Instant } from '../../../domain/system/time/instant';
import { toMoney } from '../../../domain/system/money/numbers';
import { toCount } from '../../../domain/system/math/math';
import type { FailureCode, Result } from '../../../domain/system/results/result';
import type { Review } from '../../../domain/restaurants/review';
import { toReviewId } from '../../../domain/restaurants/review-id';
import { toMenuItemId } from '../../../domain/restaurants/menu-item-id';
import type { Warehouse } from '../../../domain/restaurants/warehouse';
import { toWarehouseId } from '../../../domain/restaurants/warehouse-id';
import { DEMO_TEXT } from '../../system/text/demo-text';
import {
    amountFrom,
    countFrom,
    friendLineRows,
    groupOrderLine,
    lineIndexFrom,
    quantityFrom,
    membershipLine,
    refundRows,
    reviewRows,
    stockQuantity,
} from './demo-features-view';

const WAREHOUSE_ID = toWarehouseId('ubigo-west');
const PRODUCT_ID = toMenuItemId('ubigo-water');
const NO_STOCK: IDemoWarehouse = {
    warehouse: { id: WAREHOUSE_ID } as unknown as Warehouse,
    stock: null,
};

describe('the lines of the controls for the extended features', () => {
    it('list a refund to a card on its way by its amount and when it was made', () => {
        const noonInTirana = Date.UTC(2026, 11, 4, 11, 0);
        const refundedAt = Instant.ofEpochMilliseconds(noonInTirana);
        const refund = CardRefund.createNew({
            id: toRefundId('refund-1'),
            paymentId: toPaymentId('payment-1'),
            amount: toMoney(750),
            refundedAt,
        });

        const rows = refundRows([refund]);

        expect(rows).toEqual([
            {
                id: 'refund-1',
                label: 'Refund of 750 ALL to the card, made 4 Dec, 12:00, on its way',
            },
        ]);
    });

    it('say there is no membership, and one with no end date', () => {
        const ongoing = {
            state: MembershipState.Active,
            benefitsEndAt: null,
            renewsAt: null,
        } as unknown as IMembershipSnapshot;

        const none = membershipLine(undefined);
        const active = membershipLine(ongoing);

        expect(none).toBe('The signed-in customer has no membership.');
        expect(active).toBe('Membership: active.');
    });

    it.each([
        [1, 1, 'Open group order: 1 member, 1 line.'],
        [2, 0, 'Open group order: 2 members, 0 lines.'],
        [3, 2, 'Open group order: 3 members, 2 lines.'],
    ])('count %i members and %i lines in the singular or plural', (members, lines, words) => {
        const summary = DEMO_TEXT.features.groupOrder(members, lines);

        expect(summary).toBe(words);
    });

    it('say there is no open group order', () => {
        const line = groupOrderLine(undefined);

        expect(line).toBe('The signed-in customer hosts no open group order.');
    });

    it('name an unnamed reviewer, with no reply line', () => {
        const review = {
            id: toReviewId('review-1'),
            reviewer: null,
            stars: 5,
            comment: 'Lovely.',
            reply: null,
        } as unknown as Review;

        const rows = reviewRows([review]);

        expect(rows).toEqual([
            { id: review.id, label: '5★ · A customer · Lovely.', replyLine: '' },
        ]);
    });

    it('count no stock where the backend holds none, or nothing is chosen', () => {
        const held = stockQuantity([NO_STOCK], WAREHOUSE_ID, PRODUCT_ID);
        const unchosen = stockQuantity([NO_STOCK], undefined, PRODUCT_ID);

        expect(held).toBe(0);
        expect(unchosen).toBe(0);
    });
});

describe('the fields of the controls for the extended features', () => {
    it.each([
        ['300', 300],
        [' 45 ', 45],
        ['0', undefined],
        ['-5', undefined],
        ['1.5', undefined],
        ['', undefined],
    ])('read an amount from "%s"', (text, expected) => {
        const amount = amountFrom(text);

        expect(amount).toBe(expected);
    });

    it.each([
        ['0', 0],
        ['12', 12],
        ['x', undefined],
    ])('read a count from "%s"', (text, expected) => {
        const count = countFrom(text);

        expect(count).toBe(expected);
    });

    it.each([
        ['1', 0],
        ['3', 2],
        ['0', undefined],
        ['one', undefined],
    ])('read a line number from "%s"', (text, expected) => {
        const index = lineIndexFrom(text);

        expect(index).toBe(expected);
    });
});

const UNNAMED = { ...FRIEND, customerId: toCustomerId('friend-2') };

/** A result's value, which the test expects. */
function valueOf<TValue>(result: Result<TValue, FailureCode>): TValue {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}

describe("the friends' lines of the open group order", () => {
    it("lists the lines friends added, named, leaving out the host's", () => {
        const anaName = PersonName.create({ firstName: 'Ana', lastName: 'Demo' });
        const ana = { ...FRIEND, name: anaName };
        const one = toCount(1);
        const two = toCount(2);
        const withAna = NEW_GROUP_ORDER.withMember(ana);
        const withBoth = valueOf(withAna).withMember(UNNAMED);
        const hostAdded = valueOf(withBoth).add(HOST.customerId, FIRST, SALAD, two);
        const anaAdded = valueOf(hostAdded).add(ana.customerId, FIRST, SALAD, two);
        const unnamedAdded = valueOf(anaAdded).add(UNNAMED.customerId, FIRST, SALAD, one);
        const groupOrder = valueOf(unnamedAdded);
        const keys = groupOrder.lines.map((line) => groupLineKey(line)).toArray();

        const rows = friendLineRows(groupOrder);
        const none = friendLineRows(undefined);

        expect(rows).toEqual([
            { key: keys[1], label: `Ana: ${SALAD.item.name} × 2`, quantity: 2 },
            { key: keys[2], label: `A friend: ${SALAD.item.name} × 1`, quantity: 1 },
        ]);
        expect(none).toEqual([]);
    });

    it.each([
        ['1', 1],
        [' 4 ', 4],
        ['0', undefined],
        ['two', undefined],
    ])('read a quantity from "%s"', (text, expected) => {
        const quantity = quantityFrom(text);

        expect(quantity).toBe(expected);
    });
});
