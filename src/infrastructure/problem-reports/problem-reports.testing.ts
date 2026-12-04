import { List } from 'immutable';

import { NO_MONEY } from '../../domain/system/money/money';
import type { IOrderReceipt } from '../../application-core/orders/order-receipt';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { ReadOrderFailure } from '../../application-core/orders/orders-api';
import type { IRefundRequest } from '../../application-core/payments/refund-request';
import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import type { CustomerId } from '../../domain/account/customer-id';
import { CreditGrant } from '../../domain/credits/credit-grant';
import { toCreditGrantId } from '../../domain/credits/credit-grant-id';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { OrderVersion } from '../../domain/orders/order-version';
import { OrderBill } from '../../domain/orders/pricing/order-bill';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import type { IStatusChange } from '../../domain/orders/status-change';
import { CardRefund } from '../../domain/payments/card-refund';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import type { PaymentId } from '../../domain/payments/payment-id';
import { toRefundId } from '../../domain/payments/refund-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type {
    GrantCreditsFailure,
    ICreditGrants,
    IOrderCreditReturns,
    IReturnOrderCreditsRequest,
    IGrantCreditsRequest,
} from '../credits/credit-grants';
import { cashOrderBill } from '../orders/cash-order-bill';
import { snapshotAt } from '../orders/order-snapshots';
import { storedOrderOf } from '../orders/persisted-order';
import { sampleOrders } from '../orders/sample-orders';
import type { IOrderPaid } from '../orders/order-paid';
import type { ICardRefunds } from './card-refunds';
import type { IReportedOrders } from './fake-problem-reports-api';
import type { ILatestEstimates } from './latest-estimates';

/** The demo customer's order of a burger and fries, as the Orders fake seeds it. */
function demoSnapshot(): IOrderSnapshot {
    const [record] = sampleOrders({ now: MANUAL_CLOCK_START });
    const stored = storedOrderOf(record!);
    return snapshotAt(stored, MANUAL_CLOCK_START);
}

/** The demo customer's order, as placed. */
export const DEMO_ORDER = demoSnapshot().order;

/**
 * The demo order with a status from a moment: placed, then changed to the status given; a
 * delivered order was delivered then.
 */
function snapshotWith(status: OrderStatus, at: Instant): IOrderSnapshot {
    const placed: IStatusChange = {
        status: OrderStatus.AwaitingAcceptance,
        at: DEMO_ORDER.placedAt,
    };
    const changed: IStatusChange = { status, at };
    const version = OrderVersion.create({
        orderId: DEMO_ORDER.id,
        statusChanges: List.of(placed, changed),
        preparationTime: null,
        declineReason: null,
        cancelledBy: null,
        estimatedDeliveryAt: null,
    });
    return { order: DEMO_ORDER, version };
}

/** The demo order's bill: in cash, or by the card payment given. */
function billOf(cardPaymentId: PaymentId | null): OrderBill {
    const cash = cashOrderBill(DEMO_ORDER);
    return cardPaymentId === null
        ? cash
        : OrderBill.create({
              orderId: cash.orderId,
              priceParts: cash.priceParts,
              paymentMethod: PaymentMethod.Card,
              cardPaymentId,
              payWith: null,
              creditSpendId: null,
              tipAfterDelivery: null,
          });
}

/**
 * The checkout backend for tests: it gives the receipts it is given, and no other, and what was
 * paid for each: every line at its price, or the prices set, and at most its food total plus its
 * delivery fee as placed, or the most set.
 */
export class StubCheckout implements IReportedOrders {
    private readonly receipts = new Map<OrderId, IOrderReceipt>();
    /** What each line was paid, when set; else each line's price. */
    linesPaid: List<Money> | undefined = undefined;
    /** The most a review may approve, when set; else the food total plus the delivery fee. */
    mostRefund: Money | undefined = undefined;

    /** It with the demo order under an ID, changed to a status at a moment, paid as given. */
    has(
        orderId: OrderId,
        status: OrderStatus,
        at: Instant,
        cardPaymentId: PaymentId | null,
    ): this {
        const snapshot = snapshotWith(status, at);
        const bill = billOf(cardPaymentId);
        const receipt: IOrderReceipt = {
            snapshot,
            bill,
            priceParts: bill.priceParts,
            cardRefunded: NO_MONEY,
            creditsReturned: NO_MONEY,
        };
        this.receipts.set(orderId, receipt);
        return this;
    }

    receipt(orderId: OrderId): Promise<Result<IOrderReceipt, ReadOrderFailure>> {
        const receipt = this.receipts.get(orderId);
        const result = receipt === undefined ? fail(OrderFailure.NotFound) : succeed(receipt);
        return Promise.resolve(result);
    }

    paidFor(orderId: OrderId): Promise<IOrderPaid | undefined> {
        const receipt = this.receipts.get(orderId);
        if (receipt === undefined) {
            return Promise.resolve(undefined);
        }
        const prices = receipt.snapshot.order.lines.map((line) => line.linePrice());
        const { foodTotal, deliveryFee } = receipt.priceParts;
        const most = this.mostRefund ?? toMoney(foodTotal + deliveryFee.charged());
        const paid: IOrderPaid = { linesPaid: this.linesPaid ?? prices, mostRefund: most };
        return Promise.resolve(paid);
    }
}

/** Credits for tests: it keeps each grant asked for, and grants it. */
export class GrantsRecorder implements ICreditGrants, IOrderCreditReturns {
    /** The grants asked for, oldest first. */
    readonly asked: IGrantCreditsRequest[] = [];
    /** The order credit returns asked for, oldest first. */
    readonly returnsAsked: IReturnOrderCreditsRequest[] = [];
    /** How much of the order's credits is still spent, to come back. */
    spentOnOrder: Money = NO_MONEY;

    returnOrderCredits(request: IReturnOrderCreditsRequest): Promise<Money> {
        this.returnsAsked.push(request);
        const most = Math.min(request.amount, this.spentOnOrder);
        const back = toMoney(most);
        this.spentOnOrder = toMoney(this.spentOnOrder - back);
        return Promise.resolve(back);
    }

    grant(request: IGrantCreditsRequest): Promise<Result<CreditGrant, GrantCreditsFailure>> {
        this.asked.push(request);
        const grant = CreditGrant.createNew({
            id: toCreditGrantId('grant-1'),
            idempotencyKey: request.idempotencyKey,
            source: request.source,
            amount: request.amount,
            earnedAt: MANUAL_CLOCK_START,
        });
        const granted = succeed(grant);
        return Promise.resolve(granted);
    }
}

/** A card refund asked for, and for whom. */
export interface IAskedRefund {
    /** Whose card payment it refunds. */
    readonly customerId: CustomerId;
    /** The refund. */
    readonly request: IRefundRequest;
}

/** What every card payment for tests paid, in lek. */
const PAID_BY_CARD_LEK = 10_000;

/** Card refunds for tests: it keeps each refund asked for, or refuses the next when told. */
export class RefundsRecorder implements ICardRefunds {
    /** The refunds given, oldest first. */
    readonly asked: IAskedRefund[] = [];
    /** Whether it refuses the next refund as too large. */
    isRefusingNext = false;
    /** What is left of any card payment to refund. */
    refundable: Money = toMoney(PAID_BY_CARD_LEK);

    refundableOf(): Promise<Money> {
        return Promise.resolve(this.refundable);
    }

    refundCustomer(
        customerId: CustomerId,
        request: IRefundRequest,
    ): Promise<Result<CardRefund, typeof PaymentFailure.RefundTooLarge>> {
        if (this.isRefusingNext) {
            this.isRefusingNext = false;
            const refused = fail(PaymentFailure.RefundTooLarge);
            return Promise.resolve(refused);
        }
        this.asked.push({ customerId, request });
        const refund = CardRefund.createNew({
            id: toRefundId('refund-1'),
            paymentId: request.paymentId,
            amount: request.amount,
            refundedAt: MANUAL_CLOCK_START,
        });
        const refunded = succeed(refund);
        return Promise.resolve(refunded);
    }
}

/** Latest estimates for tests: the one the test gives, for any order, or none. */
export class StubEstimates implements ILatestEstimates {
    /** The latest estimate of every order; undefined for none. */
    latest: Instant | undefined = MANUAL_CLOCK_START;

    latestEstimateOf(): Promise<Instant | undefined> {
        return Promise.resolve(this.latest);
    }
}

/** The signed-in customer for tests: whoever the test says, or no one. */
export class StubSignedIn implements Pick<FakeSignedInCustomer, 'customerId'> {
    /** Who is signed in; undefined for no one. */
    current: CustomerId | undefined = DEMO_ORDER.customerId;

    customerId(): Promise<CustomerId | undefined> {
        return Promise.resolve(this.current);
    }
}
