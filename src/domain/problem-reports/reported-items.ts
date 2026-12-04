import { List } from 'immutable';

import type { OrderLine } from '../orders/order-line';
import type { Count } from '../system/math/math';
import type { Money } from '../system/money/numbers';
import { toMoney } from '../system/money/numbers';
import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import { required } from '../system/validation/required';
import { ProblemReportFailure } from './problem-report-failure';
import type { IItemToReport, IReportedItem } from './reported-item';

/** Why the items a report names cannot be taken. */
export type ReportedItemsFailure =
    | typeof ProblemReportFailure.NoItems
    | typeof ProblemReportFailure.UnknownItem
    | typeof ProblemReportFailure.UnitsNotOrdered;

/** What some of a line's units were paid, of what the whole line was, rounded down to the lek. */
function paidForUnits(linePaid: Money, quantity: Count, lineQuantity: Count): Money {
    const share = Math.floor((linePaid * quantity) / lineQuantity);
    return toMoney(share);
}

/** Why the units a report names of an order's lines break its rules, or undefined. */
function unitsFailure(
    lines: List<OrderLine>,
    toReport: readonly IItemToReport[],
): ReportedItemsFailure | undefined {
    if (toReport.length === 0) {
        return ProblemReportFailure.NoItems;
    }
    if (toReport.some((item) => item.lineIndex >= lines.size)) {
        return ProblemReportFailure.UnknownItem;
    }
    const lineIndexes = toReport.map((item) => item.lineIndex);
    const indexes = new Set(lineIndexes);
    const isAnyOutOfRange = toReport.some((item) => {
        const quantity = lines.get(item.lineIndex)?.quantity ?? 0;
        return item.quantity < 1 || item.quantity > quantity;
    });
    return indexes.size !== toReport.length || isAnyOutOfRange
        ? ProblemReportFailure.UnitsNotOrdered
        : undefined;
}

/**
 * The items of an order's lines that a report names, by their lines' places from 0 and how many
 * of each line's units, in the order's order (FND-82, U201). Each is priced at what its units
 * were paid: the line's price after any promotions on it, as given for each line, per unit,
 * rounded down to the lek, so one of several units can be reported. Refused when it names none,
 * a line the order does not have, a line twice, or no units or more than the line has.
 */
export function reportedItems(
    lines: List<OrderLine>,
    linesPaid: List<Money>,
    toReport: readonly IItemToReport[],
): Result<List<IReportedItem>, ReportedItemsFailure> {
    const failure = unitsFailure(lines, toReport);
    if (failure !== undefined) {
        return fail(failure);
    }
    const items = toReport
        .toSorted((first, second) => first.lineIndex - second.lineIndex)
        .map((item): IReportedItem => {
            const found = lines.get(item.lineIndex);
            const line = required(found, `the order's line ${item.lineIndex}`);
            const linePaid = linesPaid.get(item.lineIndex) ?? line.linePrice();
            const price = paidForUnits(linePaid, item.quantity, line.quantity);
            return { lineIndex: item.lineIndex, name: line.name, quantity: item.quantity, price };
        });
    const reported = List(items);
    return succeed(reported);
}
