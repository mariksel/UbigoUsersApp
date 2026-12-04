import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { OrderLine } from '../../domain/orders/order-line';
import { ProblemReportFailure } from '../../domain/problem-reports/problem-report-failure';
import type { IItemToReport } from '../../domain/problem-reports/reported-item';
import { reportedItems } from '../../domain/problem-reports/reported-items';
import { toCount } from '../../domain/system/math/math';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import { DEMO_ORDER } from './problem-reports.testing';

const LINES = DEMO_ORDER.lines;
const FOUR_HUNDRED = toMoney(400);
const PRICES: List<Money> = LINES.map((line) => line.linePrice());
const BURGER = LINES.first()!;
const THREE_BURGERS = OrderLine.create({
    menuItemId: BURGER.menuItemId,
    name: BURGER.name,
    price: toMoney(150),
    options: List(),
    quantity: toCount(3),
    isAgeRestricted: false,
});

const units = (lineIndex: number, quantity = 1): IItemToReport => ({
    lineIndex: toCount(lineIndex),
    quantity: toCount(quantity),
});

describe('the items a report names', () => {
    it("are the order's lines, in the order's order, at what they were paid", () => {
        const items = reportedItems(LINES, PRICES, [units(1), units(0)]);

        const expected = LINES.map((line, index) => ({
            lineIndex: index,
            name: line.name,
            quantity: 1,
            price: line.linePrice(),
        }));
        expect(items).toEqual({ isOk: true, value: expected });
    });

    it('can be one of several units, at its share of what the line was paid (U201)', () => {
        const lines = List.of(THREE_BURGERS);
        const paid = List.of(FOUR_HUNDRED);

        const items = reportedItems(lines, paid, [units(0, 2)]);

        const price = items.isOk ? items.value.first()?.price : undefined;
        expect(price).toBe(266);
    });

    it("take a line's own price when what it was paid is not known", () => {
        const lines = List.of(THREE_BURGERS);

        const unknown = List<Money>();

        const items = reportedItems(lines, unknown, [units(0, 3)]);

        const price = items.isOk ? items.value.first()?.price : undefined;
        expect(price).toBe(450);
    });

    it('cannot be none', () => {
        const items = reportedItems(LINES, PRICES, []);

        expect(items).toEqual({ isOk: false, code: ProblemReportFailure.NoItems });
    });

    it('cannot be a line the order does not have', () => {
        const items = reportedItems(LINES, PRICES, [units(LINES.size)]);

        expect(items).toEqual({ isOk: false, code: ProblemReportFailure.UnknownItem });
    });

    it.each<[string, readonly IItemToReport[]]>([
        ['a line twice', [units(0), units(0)]],
        ['no units', [units(0, 0)]],
        ['more units than the line has', [units(1, 2)]],
    ])('cannot be %s', (_case, toReport) => {
        const items = reportedItems(LINES, PRICES, toReport);

        expect(items).toEqual({ isOk: false, code: ProblemReportFailure.UnitsNotOrdered });
    });
});
