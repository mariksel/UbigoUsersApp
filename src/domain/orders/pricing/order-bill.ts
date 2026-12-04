import type { CreditSpendId } from '../../credits/credit-spend-id';
import type { PaymentId } from '../../payments/payment-id';
import type { FieldsOf } from '../../system/classes/fields-of';
import type { OrderId } from '../../system/ids/order-id';
import { addMoney, NO_MONEY } from '../../system/money/money';
import type { Money } from '../../system/money/numbers';
import { toMoney } from '../../system/money/numbers';
import type { AfterDeliveryTip } from './after-delivery-tip';
import { PaymentMethod } from './payment-choice';
import type { PriceParts } from './price-parts';

/**
 * How an order is paid, which its receipt summary shows (FND-92): its price parts, the payment
 * method, the card payment or the cash to collect, the credits spent, and any tip added after
 * delivery (FND-67, FND-79, FND-80, FND-100). The app shows no fiscal invoice; the restaurant's
 * paper receipt comes with the order.
 */
export class OrderBill {
    /**
     * A bill from its fields. A card payment is there exactly when a card pays something; an
     * amount to pay with only for cash, covering the cash due; and a credit spend exactly when
     * credits were used.
     */
    static create(fields: FieldsOf<OrderBill>): OrderBill {
        const bill = new OrderBill(
            fields.orderId,
            fields.priceParts,
            fields.paymentMethod,
            fields.cardPaymentId,
            fields.payWith,
            fields.creditSpendId,
            fields.tipAfterDelivery,
        );
        const toPay = fields.priceParts.toPay();
        const isCard = fields.paymentMethod === PaymentMethod.Card;
        const isValid =
            (fields.cardPaymentId !== null) === (isCard && toPay > NO_MONEY) &&
            (fields.payWith === null || (!isCard && fields.payWith >= toPay)) &&
            (fields.creditSpendId !== null) === fields.priceParts.creditsUsed > NO_MONEY;
        if (!isValid) {
            throw new RangeError(`The bill of order ${fields.orderId} is not paid as it says.`);
        }
        return bill;
    }

    declare private readonly brand: never;

    private constructor(
        /** The order it is for. */
        readonly orderId: OrderId,
        /** The price parts charged when it was placed. */
        readonly priceParts: PriceParts,
        /** How what the credits leave is paid. */
        readonly paymentMethod: PaymentMethod,
        /** The card payment taken when it was placed; null for cash, or when nothing was due. */
        readonly cardPaymentId: PaymentId | null,
        /** What a cash customer will pay with, so the driver brings change; null if not said. */
        readonly payWith: Money | null,
        /** The credits spent on it; null when none were used. */
        readonly creditSpendId: CreditSpendId | null,
        /** The tip added after delivery, with the rating; null for none yet. */
        readonly tipAfterDelivery: AfterDeliveryTip | null,
    ) {
        Object.freeze(this);
    }

    /**
     * The cash the driver collects: what the credits leave, for a cash order; nothing for a card
     * order, or when credits cover it all (FND-67).
     */
    cashDue(): Money {
        return this.paymentMethod === PaymentMethod.Cash ? this.priceParts.toPay() : NO_MONEY;
    }

    /** What the card was charged when the order was placed. */
    cardCharged(): Money {
        return this.paymentMethod === PaymentMethod.Card ? this.priceParts.toPay() : NO_MONEY;
    }

    /** The change the driver brings, or null when the customer did not say what they pay with. */
    changeDue(): Money | null {
        return this.payWith === null ? null : toMoney(this.payWith - this.cashDue());
    }

    /** Every tip for the driver: the one at checkout and any after delivery (FND-80). */
    tips(): Money {
        const after = this.tipAfterDelivery?.amount ?? NO_MONEY;
        return addMoney(this.priceParts.tip, after);
    }

    /** The bill with a tip added after delivery, which it must not have yet. */
    withTipAfterDelivery(tip: AfterDeliveryTip): OrderBill {
        if (this.tipAfterDelivery !== null) {
            throw new RangeError(`Order ${this.orderId} already has a tip after delivery.`);
        }
        return OrderBill.create({ ...this.fields(), tipAfterDelivery: tip });
    }

    private fields(): FieldsOf<OrderBill> {
        return {
            orderId: this.orderId,
            priceParts: this.priceParts,
            paymentMethod: this.paymentMethod,
            cardPaymentId: this.cardPaymentId,
            payWith: this.payWith,
            creditSpendId: this.creditSpendId,
            tipAfterDelivery: this.tipAfterDelivery,
        };
    }
}
