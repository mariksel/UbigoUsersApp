import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toMenuItemId } from '../restaurants/menu-item-id';
import { MenuOption } from '../restaurants/menu-option';
import { toOptionId } from '../restaurants/option-id';
import { toOrderId } from '../system/ids/order-id';
import { toCount } from '../system/math/math';
import { toMoney } from '../system/money/numbers';
import { Duration } from '../system/time/duration';
import { Instant } from '../system/time/instant';
import { toIdempotencyKey } from '../system/ids/idempotency-key';
import { toOrderNumber } from './numbers';
import { OrderLine } from './order-line';
import { isActiveStatus, isEndingStatus, ORDER_STATUSES, OrderStatus } from './order-status';
import { OrderVersion } from './order-version';
import { PriceBreakdown } from './price-breakdown';
import type { IStatusChange } from './status-change';

const lek = toMoney;
const at = (minutes: number): Instant =>
    Instant.ofEpochMilliseconds(1_796_299_200_000 + minutes * 60_000);

describe("an order's status", () => {
    it.each<[OrderStatus, boolean]>([
        [OrderStatus.AwaitingAcceptance, true],
        [OrderStatus.Preparing, true],
        [OrderStatus.OnTheWay, true],
        [OrderStatus.Delivered, false],
        [OrderStatus.Declined, false],
        [OrderStatus.Cancelled, false],
        [OrderStatus.ReadyForPickup, true],
        [OrderStatus.Collected, false],
    ])('%s is active: %s', (status, isExpected) => {
        const isActive = isActiveStatus(status);

        const isEnding = isEndingStatus(status);
        expect(isActive).toBe(isExpected);
        expect(isEnding).toBe(!isExpected);
    });

    it('has the six codes the requirements label, then the two of pickup', () => {
        const codes = ORDER_STATUSES;

        expect(codes).toEqual([
            'awaitingAcceptance',
            'preparing',
            'onTheWay',
            'delivered',
            'declined',
            'cancelled',
            'readyForPickup',
            'collected',
        ]);
    });

    it('refuses a code it does not know', () => {
        const unknown = 'lost' as OrderStatus;

        const checking = (): boolean => isEndingStatus(unknown);

        expect(checking).toThrow(Error);
    });
});

describe("an order's number and key", () => {
    it.each([0, 1.5, -3])('refuses %s as a number', (value) => {
        const making = (): number => toOrderNumber(value);

        expect(making).toThrow(RangeError);
    });

    it('takes a whole number from 1', () => {
        const number = toOrderNumber(1042);

        expect(number).toBe(1042);
    });

    it('takes a GUID as an idempotency key', () => {
        const key = toIdempotencyKey('00000000-0000-4000-8000-000000000003');

        expect(key).toBe('00000000-0000-4000-8000-000000000003');
    });
});

const FEE = lek(150);
const ITEMS = [lek(1250)];
const ONE_MINUTE_IN = at(1);

describe('a price breakdown', () => {
    it('adds the delivery fee to the items', () => {
        const lines = [lek(950), lek(300)];

        const prices = PriceBreakdown.of(lines, FEE);

        expect([prices.itemsSubtotal, prices.deliveryFee, prices.total]).toEqual([
            1250, 150, 1400,
        ]);
    });

    it('is made from amounts that add up', () => {
        const prices = PriceBreakdown.create({
            itemsSubtotal: lek(1000),
            deliveryFee: lek(100),
            total: lek(1100),
        });

        const isFrozen = Object.isFrozen(prices);
        expect(isFrozen).toBe(true);
    });

    it('refuses amounts that do not add up', () => {
        const fields = { itemsSubtotal: lek(1000), deliveryFee: lek(100), total: lek(1200) };

        const making = (): PriceBreakdown => PriceBreakdown.create(fields);

        expect(making).toThrow(RangeError);
    });

    it.each<[number, boolean]>([
        [1399, false],
        [1400, true],
        [2000, true],
    ])('can be paid with %s: %s', (amount, isExpected) => {
        const prices = PriceBreakdown.of(ITEMS, FEE);
        const payWith = lek(amount);

        const canPay = prices.canBePaidWith(payWith);

        expect(canPay).toBe(isExpected);
    });

    it('gives the change from what the customer pays with', () => {
        const prices = PriceBreakdown.of(ITEMS, FEE);
        const payWith = lek(2000);

        const change = prices.changeFrom(payWith);

        expect(change).toBe(600);
    });

    it.each<[number, boolean]>([
        [150, true],
        [200, false],
    ])('equals another with a fee of %s: %s', (fee, isExpected) => {
        const prices = PriceBreakdown.of(ITEMS, FEE);
        const otherFee = lek(fee);
        const other = PriceBreakdown.of(ITEMS, otherFee);

        const isEqual = prices.equals(other);

        expect(isEqual).toBe(isExpected);
    });
});

const MEDIUM = MenuOption.create({
    id: toOptionId('medium'),
    name: 'Medium · 30 cm',
    extraPrice: lek(200),
});
const OLIVES = MenuOption.create({
    id: toOptionId('olives'),
    name: 'Olives',
    extraPrice: lek(100),
});

describe('an order line', () => {
    it('prices one item with its options, times its quantity', () => {
        const line = OrderLine.create({
            menuItemId: toMenuItemId('pepperoni'),
            name: 'Pepperoni pizza',
            price: lek(950),
            options: List([MEDIUM, OLIVES]),
            quantity: toCount(2),
            isAgeRestricted: false,
        });

        const prices = [line.unitPrice(), line.linePrice()];

        expect(prices).toEqual([1250, 2500]);
    });

    it.each<[string, string, number, readonly MenuOption[]]>([
        ['no name', ' ', 1, []],
        ['no quantity', 'Pizza', 0, []],
        ['an option twice', 'Pizza', 1, [OLIVES, OLIVES]],
    ])('refuses %s', (_name, name, quantity, options) => {
        const fields = {
            menuItemId: toMenuItemId('pepperoni'),
            name,
            price: lek(950),
            options: List(options),
            quantity: toCount(quantity),
            isAgeRestricted: false,
        };

        const making = (): OrderLine => OrderLine.create(fields);

        expect(making).toThrow(RangeError);
    });
});

function versionOf(changes: readonly IStatusChange[]): OrderVersion {
    return OrderVersion.create({
        orderId: toOrderId('order-1'),
        statusChanges: List(changes),
        preparationTime: Duration.ofMinutes(20),
        declineReason: null,
        cancelledBy: null,
        estimatedDeliveryAt: at(30),
    });
}

describe("an order's version", () => {
    it('has the status of its last change', () => {
        const version = versionOf([
            { status: OrderStatus.AwaitingAcceptance, at: at(0) },
            { status: OrderStatus.Preparing, at: at(1) },
        ]);

        const status = version.status();

        const isActive = version.isActive();
        expect(status).toBe(OrderStatus.Preparing);
        expect(isActive).toBe(true);
    });

    it.each<[OrderStatus, boolean]>([
        [OrderStatus.AwaitingAcceptance, true],
        [OrderStatus.Cancelled, false],
    ])('offers cancel when %s: %s', (last, isExpected) => {
        const changes = [
            { status: OrderStatus.AwaitingAcceptance, at: at(0) },
            { status: last, at: at(0) },
        ];
        const version = versionOf(changes);

        const canCancel = version.canBeCancelled();

        expect(canCancel).toBe(isExpected);
    });

    it('says when it changed to a status', () => {
        const version = versionOf([
            { status: OrderStatus.AwaitingAcceptance, at: at(0) },
            { status: OrderStatus.Declined, at: at(1) },
        ]);

        const declinedAt = version.changedTo(OrderStatus.Declined);
        const deliveredAt = version.changedTo(OrderStatus.Delivered);

        const isActive = version.isActive();
        expect(declinedAt).toEqual(ONE_MINUTE_IN);
        expect(deliveredAt).toBeUndefined();
        expect(isActive).toBe(false);
    });

    it.each<[string, readonly IStatusChange[]]>([
        ['no changes', []],
        ['a first change that is not placing', [{ status: OrderStatus.Preparing, at: at(0) }]],
        [
            'changes back in time',
            [
                { status: OrderStatus.AwaitingAcceptance, at: at(5) },
                { status: OrderStatus.Preparing, at: at(1) },
            ],
        ],
    ])('refuses %s', (_name, changes) => {
        const making = (): OrderVersion => versionOf(changes);

        expect(making).toThrow(RangeError);
    });
});
