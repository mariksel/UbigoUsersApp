import type { Count } from '../system/math/math';
import type { Money } from '../system/money/numbers';

/**
 * An item of the order that a problem report names (FND-82, FND-100): some or all of one line's
 * units, so one of several can be reported (U201).
 */
export interface IReportedItem {
    /** Which of the order's lines it is, from 0. */
    readonly lineIndex: Count;
    /** Its name, as the order has it. */
    readonly name: string;
    /** How many of the line's units it names, at least 1 and at most the line's quantity. */
    readonly quantity: Count;
    /**
     * What those units were paid: the line's price after any promotions on it, per unit, which
     * a missing item is refunded at (FND-100, U201).
     */
    readonly price: Money;
}

/** An item a customer reports: one of the order's lines, and how many of its units (U201). */
export interface IItemToReport {
    /** Which of the order's lines it is, from 0. */
    readonly lineIndex: Count;
    /** How many of its units, from 1 to the line's quantity. */
    readonly quantity: Count;
}
