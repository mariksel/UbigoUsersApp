import type { FieldsOf } from '../system/classes/fields-of';
import { addMoney, sumMoney } from '../system/money/money';
import type { Money } from '../system/money/numbers';
import { toMoney } from '../system/money/numbers';

/**
 * What an order costs, in ALL: the items' subtotal, the delivery fee, and their total, which the
 * customer pays in cash. There are no service fees, tips or discounts (REQ-CHK-3, REQ-CHK-4).
 */
export class PriceBreakdown {
    /** A breakdown from its amounts. A total other than the subtotal and fee is a bug. */
    static create({
        itemsSubtotal,
        deliveryFee,
        total,
    }: FieldsOf<PriceBreakdown>): PriceBreakdown {
        const sum = addMoney(itemsSubtotal, deliveryFee);
        if (sum !== total) {
            throw new RangeError(
                `A total of ${total} is not the subtotal ${itemsSubtotal} and fee ${deliveryFee}.`,
            );
        }
        return new PriceBreakdown(itemsSubtotal, deliveryFee, total);
    }

    /** The breakdown of lines that cost these amounts, with a delivery fee. */
    static of(lineTotals: Iterable<Money>, deliveryFee: Money): PriceBreakdown {
        const itemsSubtotal = sumMoney(lineTotals);
        const total = addMoney(itemsSubtotal, deliveryFee);
        return new PriceBreakdown(itemsSubtotal, deliveryFee, total);
    }

    declare private readonly brand: never;

    private constructor(
        /** The items at their prices, options included, times their quantities. */
        readonly itemsSubtotal: Money,
        /** The restaurant's fee for delivering to the address. */
        readonly deliveryFee: Money,
        /** The subtotal and fee together: the amount to pay in cash. */
        readonly total: Money,
    ) {
        Object.freeze(this);
    }

    /**
     * Whether the customer can pay with this amount: no less than the total, so the driver can
     * bring change (REQ-CHK-6).
     */
    canBePaidWith(payWith: Money): boolean {
        return payWith >= this.total;
    }

    /** The change the driver brings for this amount, which must cover the total. */
    changeFrom(payWith: Money): Money {
        return toMoney(payWith - this.total);
    }

    /** Whether another breakdown has the same amounts. */
    equals(other: PriceBreakdown): boolean {
        return (
            this.itemsSubtotal === other.itemsSubtotal &&
            this.deliveryFee === other.deliveryFee &&
            this.total === other.total
        );
    }
}
