import type { List } from 'immutable';

import type {
    AddTipFailure,
    CheckoutQuoteFailure,
    GroupPlacingFailure,
    PlaceCheckoutFailure,
} from '../../application-core/orders/checkout-api';
import { CheckoutApi } from '../../application-core/orders/checkout-api';
import type {
    ICheckoutQuoteRequest,
    IPlaceCheckoutRequest,
} from '../../application-core/orders/checkout-request';
import type { IOrderReceipt } from '../../application-core/orders/order-receipt';
import type { AddOnPaymentFailure } from '../../application-core/orders/delivery-parts-api';
import type {
    IAddToDeliveryRequest,
    IPlaceDeliveryRequest,
} from '../../application-core/orders/delivery-request';
import type { IOrderItemRequest } from '../../application-core/orders/order-item-request';
import type { IPlaceOrderRequest } from '../../application-core/orders/order-request';
import type { ReadOrderFailure } from '../../application-core/orders/orders-api';
import type { IAddTipRequest } from '../../application-core/orders/tip-request';
import { AccountFailure } from '../../application-core/account/account-failure';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import type { Scheduler } from '../../application-core/system/time/scheduler';
import type { IWakeUp } from '../../application-core/system/time/wake-up';
import type { CustomerId } from '../../domain/account/customer-id';
import type { CheckoutQuote } from '../../domain/orders/pricing/checkout-quote';
import { OrderArrangements } from '../../domain/orders/order-arrangements';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { OrderBill } from '../../domain/orders/pricing/order-bill';
import type { FreeDishClaimFailure } from '../../domain/promotions/free-dish-reward';
import type { PriceParts } from '../../domain/orders/pricing/price-parts';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import { NO_MONEY } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import { required } from '../../domain/system/validation/required';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { earlierOf } from '../../domain/system/time/instant';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { FakeStore } from '../system/fake-backend/fake-store';
import { cardPaymentsLeft, creditSpendsLeft, currentPartsOf, totalOf } from './bill-changes';
import type { ISettling } from './bill-settling';
import {
    giveBackAddition,
    giveBackAll,
    payAddition,
    recordDelivered,
    repriceBill,
} from './bill-settling';
import { cashOrderBill } from './cash-order-bill';
import type { ICheckoutCustomer, ICheckoutServices, IPricedCheckout } from './checkout-pricing';
import { checkoutQuoteOf, fulfilmentOf, priceCheckout } from './checkout-pricing';
import type { IOrderPayments } from './checkout-payments';
import { payForOrder, payTip } from './checkout-payments';
import type { FakeDeliveryPartsApi, IAddOnPayments } from './fake-delivery-parts-api';
import type { IStoredDelivery } from './stored-delivery';
import type { FakeOrdersApi } from './fake-orders-api';
import { ORDER_EXTRAS_STORE } from './order-extras-store';
import type { IOrderPaid, IPaidOrders } from './order-paid';
import type { IOrderPromotionsRequest } from './order-promotions';
import { UBIGO_STORE_ID } from '../restaurants/ubigo-store';
import type { OrderGroups } from './order-groups';
import { orderPartsAt } from './order-now';
import type { IPersistedOrderExtras, IStoredOrderExtras } from './persisted-order-extras';
import { orderExtrasOf, persistedOrderExtras } from './persisted-order-extras';
import { ORDER_BILLS_STORE } from './order-bills-store';
import { hasRoomForAnotherOrder, isLimitedPlacing } from './order-limit';
import { snapshotAt } from './order-snapshots';
import type { IWarehouseStop, WarehouseStopFailure, WarehouseStops } from './warehouse-stops';
import { refusedSubstitutesRemoved } from './sold-out-rules';
import type { IOrderTimeline } from './order-timeline';
import { nextMomentOf, statusAt } from './order-timeline';
import { ORDERS_STORE } from './orders-store';
import type { IPersistedOrder, IStoredOrder } from './persisted-order';
import { storedOrderOf } from './persisted-order';
import type { IPersistedOrderBill, IStoredBill } from './persisted-order-bill';
import { persistedOrderBill, storedBillOf } from './persisted-order-bill';

/** Whether an order ended without being delivered, so its money comes back (FND-69, FND-100). */
const hasDropped = (status: OrderStatus): boolean =>
    status === OrderStatus.Declined || status === OrderStatus.Cancelled;

/**
 * Whether a dropped order's restaurant had accepted it: not declined, and cancelled no earlier
 * than its answer, as support cancels or sold-out items empty an accepted order (U189).
 */
const wasAccepted = (timeline: IOrderTimeline): boolean =>
    timeline.declineReason === null &&
    timeline.cancelledAt !== null &&
    timeline.cancelledAt.isAtOrAfter(timeline.answerAt);

/** Whether an order reached its customer, so what it earns is recorded (FND-66, U168). */
const wasHandedOver = (status: OrderStatus): boolean =>
    status === OrderStatus.Delivered || status === OrderStatus.Collected;

/** The order request the Orders fake places for one restaurant, without the payment details. */
function orderRequestOf(request: IPlaceCheckoutRequest): IPlaceOrderRequest | undefined {
    const [part, ...others] = request.parts;
    if (part === undefined || others.length > 0) {
        return undefined;
    }
    return {
        restaurantId: part.restaurantId,
        items: part.items,
        deliveryAddress: request.deliveryAddress,
        arrangements: request.arrangements ?? OrderArrangements.standard,
        noteForRestaurant: request.noteForRestaurant,
        payWith: null,
        idempotencyKey: request.idempotencyKey,
    };
}

/** The delivery request the Delivery Parts fake places for several restaurants. */
const deliveryRequestOf = (request: IPlaceCheckoutRequest): IPlaceDeliveryRequest => ({
    parts: request.parts,
    deliveryAddress: request.deliveryAddress,
    noteForRestaurant: request.noteForRestaurant,
    payWith: null,
    idempotencyKey: request.idempotencyKey,
});

/** What a bill's order is due in cash at the door or the counter: nothing on a card order. */
const cashDueOf = (stored: IStoredBill): Money =>
    stored.bill.paymentMethod === PaymentMethod.Cash
        ? currentPartsOf(stored.bill, stored.changes).toPay()
        : NO_MONEY;

/**
 * The fakes the Checkout fake places orders through: the Orders fake for one restaurant, the
 * Delivery Parts fake for several, and the Group Orders fake for a host's group order.
 */
export interface ICheckoutPlaces {
    /** The Orders fake. */
    readonly orders: FakeOrdersApi;
    /** The Delivery Parts fake. */
    readonly deliveries: FakeDeliveryPartsApi;
    /** The group orders, told when a host's is placed. */
    readonly groups: OrderGroups;
    /** Ubigo's warehouses, which serve and reserve an order's Ubigo products (FND-97). */
    readonly warehouses: WarehouseStops;
}

/**
 * The Checkout fake (docs/design/modules/orders.md, docs/design/integrations/fake-backend.md):
 * checkout's quote with every price part, placing an order with its payment, the receipt
 * summary, and a tip after delivery. Placing reserves the order's Ubigo products in the
 * warehouse nearest its route that holds them, refused as out of stock when none in range does
 * (FND-97, FND-100, U204), spends the credits chosen, charges a card in full and counts the promo
 * code's use, then has the Orders fake make the order under the ID they were paid for; if any
 * step is refused, what was done is given back and nothing is made. How each order is paid is
 * kept in the `order-bills` store beside the `orders` store.
 *
 * When an order is declined or cancelled, its card payment is refunded, its credits come back
 * and its Ubigo products go back to their warehouse (FND-69, FND-100, U197). It works this out
 * from the orders' timelines and the clock: at each call, when an order's timeline changes,
 * and, after `start`, when the Scheduler wakes it at the next
 * decline.
 */
export class FakeCheckoutApi extends CheckoutApi implements IAddOnPayments, IPaidOrders {
    private readonly bills: FakeStore<IPersistedOrderBill>;
    private readonly orderRecords: FakeStore<IPersistedOrder>;
    private readonly extras: FakeStore<IPersistedOrderExtras>;
    private readonly orders: FakeOrdersApi;
    private readonly settling: ISettling;
    private work: Promise<void> = Promise.resolve();
    private wakeUp: IWakeUp | undefined;

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly clock: Clock,
        private readonly scheduler: Scheduler,
        private readonly random: RandomSource,
        private readonly places: ICheckoutPlaces,
        private readonly services: ICheckoutServices,
    ) {
        super();
        this.bills = backend.store(ORDER_BILLS_STORE);
        this.orderRecords = backend.store(ORDERS_STORE);
        this.extras = backend.store(ORDER_EXTRAS_STORE);
        this.orders = places.orders;
        this.settling = { services, random };
        this.orders.onTimelineChange(() => {
            void this.serially(() => this.settle());
        });
        places.deliveries.payAddOnsWith(this);
        backend.afterReset(() => {
            this.wakeUp?.cancel();
            this.wakeUp = undefined;
        });
    }

    async quote(
        request: ICheckoutQuoteRequest,
    ): Promise<Result<CheckoutQuote, CheckoutQuoteFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const customerId = await this.orders.currentCustomer();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const claimed = await this.withFreeDish(customerId, request, null);
        if (!claimed.isOk) {
            return claimed;
        }
        const withDish = claimed.value;
        const placing = await this.places.warehouses.placingFor(
            withDish.parts,
            withDish.deliveryAddress,
        );
        if (!placing.isOk) {
            return placing;
        }
        const all = await this.allOrders();
        const customer = this.checkoutCustomer(customerId, all);
        const { samples } = placing.value;
        const priced = await priceCheckout(this.services, customer, withDish, samples);
        if (!priced.isOk) {
            return priced;
        }
        const quote = checkoutQuoteOf(priced.value);
        return succeed(quote);
    }

    async placeOrder(
        request: IPlaceCheckoutRequest,
    ): Promise<Result<IOrderReceipt, PlaceCheckoutFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const customerId = await this.orders.currentCustomer();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        return this.serially(async () => {
            await this.settle();
            return this.place(customerId, request);
        });
    }

    /**
     * Demo's "place a sample order": places an order from checkout for the signed-in customer as
     * `placeOrder` does, of one restaurant or several, for delivery or pickup, now or in a slot,
     * but without asking the "fail the next call" switch, so the control never uses up a failure
     * meant for the screens. It is paid and settled as any other.
     */
    async placeOrderWithoutFailure(
        request: IPlaceCheckoutRequest,
    ): Promise<Result<IOrderReceipt, PlaceCheckoutFailure>> {
        const customerId = await this.orders.currentCustomer();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        return this.serially(async () => {
            await this.settle();
            return this.place(customerId, request);
        });
    }

    async receipt(orderId: OrderId): Promise<Result<IOrderReceipt, ReadOrderFailure>> {
        const found = await this.orders.customerOrder(orderId);
        if (!found.isOk) {
            return found;
        }
        await this.serially(() => this.settle());
        const stored = await this.storedBillFor(found.value);
        const receipt = this.receiptOf(found.value, stored);
        return succeed(receipt);
    }

    async addTip(request: IAddTipRequest): Promise<Result<IOrderReceipt, AddTipFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const customerId = await this.orders.currentCustomer();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        return this.serially(() => this.addTipFor(customerId, request));
    }

    /**
     * What was paid for an order, for a problem refund on the backend's side (FND-100, U201):
     * each line placed with it at its price after the item-level promotions on it, by the terms
     * valid when it was placed, and the most a review may approve, its food total plus its
     * delivery fee as now paid, after promotions. Undefined for no such order; it needs no
     * session.
     */
    async paidFor(orderId: OrderId): Promise<IOrderPaid | undefined> {
        const order = await this.orders.storedOrder(orderId);
        if (order === undefined) {
            return undefined;
        }
        const stored = await this.storedBillFor(order);
        const current = currentPartsOf(stored.bill, stored.changes);
        const food = current.foodAfterPromotions();
        const delivery = current.deliveryAfterPromotions();
        const linesPaid = await this.linesPaidFor(order, stored, current);
        return Object.freeze({ linesPaid, mostRefund: toMoney(food + delivery) });
    }

    /**
     * Pays for items added to a placed order as the order is paid (FND-100, U158, U163), then
     * has them added, as one step among the bills' others: the credits chosen and the order's
     * card, or the cash due; a refused payment adds nothing, and an addition that cannot be made
     * gets its payment back. An order with no bill to price, placed without checkout, is added to
     * unpaid, as before.
     */
    payAndAdd<TCode extends FailureCode>(
        order: IStoredOrder,
        added: IStoredDelivery,
        request: IAddToDeliveryRequest,
        add: () => Promise<Result<IStoredOrder, TCode>>,
    ): Promise<Result<IStoredOrder, TCode | AddOnPaymentFailure | WarehouseStopFailure>> {
        return this.serially(async () => {
            const stored = await this.storedBillFor(order);
            const now = this.clock.now();
            const reserved = await this.reserveAddition(order, request);
            if (!reserved.isOk) {
                return reserved;
            }
            const extras = await this.extrasOf(order.order.id);
            const parts = orderPartsAt(order, added, extras, now);
            const paid = await payAddition(this.settling, stored, order, parts, request, now);
            if (!paid.isOk) {
                await this.releaseAddition(order, request);
                return paid;
            }
            const made = await add();
            const change = paid.value;
            if (!made.isOk) {
                await this.releaseAddition(order, request);
            }
            if (change === null) {
                return made;
            }
            if (!made.isOk) {
                await giveBackAddition(this.settling, stored.customerId, change);
                return made;
            }
            const changes = [...stored.changes, change];
            const record = persistedOrderBill({ ...stored, changes });
            await this.bills.put(record);
            return made;
        });
    }

    /**
     * Settles every order's money as the app starts (FND-69, FND-100): gives back what paid for
     * each order that ended declined or cancelled, prices again each order whose parts or items
     * changed, records what each delivered order earns, and asks the Scheduler to wake the fake
     * at the next step of an order still in progress.
     */
    start(): Promise<void> {
        return this.serially(() => this.settle());
    }

    private async place(
        customerId: CustomerId,
        asSent: IPlaceCheckoutRequest,
    ): Promise<Result<IOrderReceipt, PlaceCheckoutFailure>> {
        const placed = await this.billPlacedWith(customerId, asSent.idempotencyKey);
        const placedId = placed?.bill.orderId ?? null;
        const claimed = await this.withFreeDish(customerId, asSent, placedId);
        if (!claimed.isOk) {
            return claimed;
        }
        const request = claimed.value;
        if (placed !== undefined) {
            return this.finishPlacing(placed, request);
        }
        return this.placeNew(customerId, request);
    }

    /**
     * Places an order not placed before: refused when the customer has too many in progress,
     * the order cannot be priced, or the cash to pay with is too little.
     */
    private async placeNew(
        customerId: CustomerId,
        request: IPlaceCheckoutRequest,
    ): Promise<Result<IOrderReceipt, PlaceCheckoutFailure>> {
        const all = await this.allOrders();
        const customer = this.checkoutCustomer(customerId, all);
        const scheduled = await this.orders.scheduledOrderIds();
        const arrangements = request.arrangements ?? OrderArrangements.standard;
        const isLimited = isLimitedPlacing(arrangements);
        if (isLimited && !hasRoomForAnotherOrder(all, customerId, customer.now, scheduled)) {
            return fail(OrderFailure.TooManyInProgress);
        }
        const placing = await this.places.warehouses.placingFor(
            request.parts,
            request.deliveryAddress,
        );
        if (!placing.isOk) {
            return placing;
        }
        const { samples, stop } = placing.value;
        const priced = await priceCheckout(this.services, customer, request, samples);
        if (!priced.isOk) {
            return priced;
        }
        const toPay = priced.value.priceParts.toPay();
        const { payment } = request;
        if (payment.method === PaymentMethod.Cash && payment.payWith !== null) {
            if (payment.payWith < toPay) {
                return fail(OrderFailure.PayWithTooLow);
            }
        }
        return this.payAndPlace(customer, request, priced.value, stop);
    }

    /**
     * Reserves the order's Ubigo products in the warehouse serving it (FND-100), then pays for
     * the order and keeps its bill; a refused payment puts the products back (U197).
     */
    private async payAndPlace(
        customer: ICheckoutCustomer,
        request: IPlaceCheckoutRequest,
        priced: IPricedCheckout,
        stop: IWarehouseStop | null,
    ): Promise<Result<IOrderReceipt, PlaceCheckoutFailure>> {
        const { customerId } = customer;
        const orderId: OrderId = this.random.newId('OrderId');
        const grouped = await this.checkGroupPlacing(customerId, request, orderId);
        if (!grouped.isOk) {
            return grouped;
        }
        const { warehouses } = this.places;
        const reserved = stop === null ? succeed(null) : await warehouses.reserve(orderId, stop);
        if (!reserved.isOk) {
            return reserved;
        }
        const order = { customerId, orderId, request, priced };
        const paid = await payForOrder(this.services, this.random, order);
        if (!paid.isOk) {
            await warehouses.release(orderId, customer.now);
            return paid;
        }
        const bill = this.billOf(orderId, request, priced, paid.value);
        const { payment } = request;
        const stored: IStoredBill = {
            bill,
            customerId,
            idempotencyKey: request.idempotencyKey,
            tipKey: null,
            settledAt: null,
            pricing: {
                fulfilment: fulfilmentOf(priced.arrangements),
                promoCode: request.promoCode,
                isMember: priced.isMember,
                earlierOrderCount: customer.earlierOrderCount,
                cardId: payment.method === PaymentMethod.Card ? payment.cardId : null,
            },
            changes: [],
            deliveredAt: null,
        };
        const record = persistedOrderBill(stored);
        await this.bills.put(record);
        return this.finishPlacing(stored, request);
    }

    /**
     * Checks, before anything is charged, that a host's group order can be placed as this order
     * (FND-75, FND-100): it is theirs, and open or placed as this order already. An order of the
     * customer's own cart needs no check.
     */
    private async checkGroupPlacing(
        customerId: CustomerId,
        request: IPlaceCheckoutRequest,
        orderId: OrderId,
    ): Promise<Result<null, GroupPlacingFailure>> {
        const { groupOrderId } = request;
        if (groupOrderId === undefined || groupOrderId === null) {
            return succeed(null);
        }
        return this.places.groups.checkPlacing(customerId, groupOrderId, orderId);
    }

    /** Marks a host's group order placed as its order (FND-75); none to mark is done. */
    private async markGroupPlaced(
        stored: IStoredBill,
        request: IPlaceCheckoutRequest,
    ): Promise<Result<null, GroupPlacingFailure>> {
        const { groupOrderId } = request;
        if (groupOrderId === undefined || groupOrderId === null) {
            return succeed(null);
        }
        const { customerId, bill } = stored;
        return this.places.groups.markPlaced(customerId, groupOrderId, bill.orderId);
    }

    /**
     * Has the Orders fake make the order a bill was paid for, or the Delivery Parts fake the
     * delivery of several restaurants, or finds it made; if it cannot be made, gives the money
     * back and forgets the bill, so nothing is left half done. A host's group order is then
     * marked placed (FND-75); if it closed after it was checked, the order is cancelled while it
     * awaits acceptance and its money given back, and placing is refused as the group order is.
     */
    private async finishPlacing(
        stored: IStoredBill,
        request: IPlaceCheckoutRequest,
    ): Promise<Result<IOrderReceipt, PlaceCheckoutFailure>> {
        const placed = await this.makeOrder(stored, request);
        if (!placed.isOk) {
            await this.giveBackAndForget(stored);
            return placed;
        }
        const marked = await this.markGroupPlaced(stored, request);
        if (!marked.isOk) {
            await this.orders.withdrawUnaccepted(stored.bill.orderId);
            const now = this.clock.now();
            await this.settleOne(stored, now);
            return marked;
        }
        await this.scheduleSettle();
        const receipt = this.receiptOf(placed.value, stored);
        return succeed(receipt);
    }

    /** Makes the order a bill was paid for, with its arrangements and the cash it is due. */
    private async makeOrder(
        stored: IStoredBill,
        request: IPlaceCheckoutRequest,
    ): Promise<Result<IStoredOrder, PlaceCheckoutFailure>> {
        const { bill, customerId } = stored;
        const cashDue = cashDueOf(stored);
        const samples = await this.places.warehouses.samplesOf(bill.orderId);
        const single = orderRequestOf(request);
        if (single !== undefined) {
            const placed = await this.orders.placeOrderAs(
                bill.orderId,
                customerId,
                single,
                cashDue,
                samples,
            );
            return placed.isOk ? this.madeOrder(bill.orderId) : placed;
        }
        const arrangements = request.arrangements ?? OrderArrangements.standard;
        const placing = { arrangements, cashDue, samples };
        const delivery = deliveryRequestOf(request);
        const deliveries = this.places.deliveries;
        const placed = await deliveries.placeDeliveryAs(
            bill.orderId,
            customerId,
            delivery,
            placing,
        );
        return placed.isOk ? this.madeOrder(bill.orderId) : placed;
    }

    private async madeOrder(orderId: OrderId): Promise<Result<IStoredOrder, never>> {
        const order = await this.orders.storedOrder(orderId);
        const made = required(order, 'the order placed');
        return succeed(made);
    }

    private billOf(
        orderId: OrderId,
        request: IPlaceCheckoutRequest,
        priced: IPricedCheckout,
        paid: IOrderPayments,
    ): OrderBill {
        const { payment } = request;
        return OrderBill.create({
            orderId,
            priceParts: priced.priceParts,
            paymentMethod: payment.method,
            cardPaymentId: paid.cardPaymentId,
            payWith: payment.method === PaymentMethod.Cash ? payment.payWith : null,
            creditSpendId: paid.creditSpendId,
            tipAfterDelivery: null,
        });
    }

    private async addTipFor(
        customerId: CustomerId,
        request: IAddTipRequest,
    ): Promise<Result<IOrderReceipt, AddTipFailure>> {
        const order = await this.orders.storedOrder(request.orderId);
        if (order?.order.customerId !== customerId) {
            return fail(OrderFailure.NotFound);
        }
        const stored = await this.storedBillFor(order);
        if (stored.tipKey === request.idempotencyKey) {
            const receipt = this.receiptOf(order, stored);
            return succeed(receipt);
        }
        const refusal = this.tipRefusal(order, stored, request);
        if (refusal !== undefined) {
            return fail(refusal);
        }
        const now = this.clock.now();
        const tip = await payTip(this.services, { customerId, request, now });
        if (!tip.isOk) {
            return tip;
        }
        const bill = stored.bill.withTipAfterDelivery(tip.value);
        const updated: IStoredBill = { ...stored, bill, tipKey: request.idempotencyKey };
        const record = persistedOrderBill(updated);
        await this.bills.put(record);
        const receipt = this.receiptOf(order, updated);
        return succeed(receipt);
    }

    /** Why a tip after delivery is refused, or undefined when it can be added (FND-80). */
    private tipRefusal(
        order: IStoredOrder,
        stored: IStoredBill,
        request: IAddTipRequest,
    ): AddTipFailure | undefined {
        const now = this.clock.now();
        if (statusAt(order.timeline, now) !== OrderStatus.Delivered) {
            return OrderFailure.NotDelivered;
        }
        if (stored.bill.tipAfterDelivery !== null) {
            return OrderFailure.TipAlreadyAdded;
        }
        return request.amount > 0 ? undefined : OrderFailure.TipEmpty;
    }

    /**
     * Settles the money of each order still open: gives it back once its order dropped, forgets
     * a bill whose order was never made, prices it again as its parts change, and records what it
     * earns once delivered; then waits for the next step of an order in progress.
     */
    private async settle(): Promise<void> {
        const now = this.clock.now();
        const persisted = await this.bills.getAll();
        const open = persisted
            .map(storedBillOf)
            .filter((stored) => stored.settledAt === null && stored.deliveredAt === null);
        for (const stored of open) {
            await this.settleOne(stored, now);
        }
        await this.scheduleSettle();
    }

    /** Settles one bill: given back if its order dropped or was never made, else kept in step. */
    private async settleOne(stored: IStoredBill, now: Instant): Promise<void> {
        const order = await this.orders.storedOrder(stored.bill.orderId);
        if (order === undefined) {
            await this.giveBackAndForget(stored);
            return;
        }
        const status = statusAt(order.timeline, now);
        if (hasDropped(status)) {
            const isRewardReturned = !wasAccepted(order.timeline);
            await giveBackAll(this.settling, stored, isRewardReturned);
            await this.places.warehouses.release(stored.bill.orderId, now);
            const settled = persistedOrderBill({ ...stored, settledAt: now });
            await this.bills.put(settled);
            return;
        }
        await this.keepInStep(stored, order, status, now);
    }

    /**
     * Prices an order in progress again as its parts and items stand, settling the difference
     * (U147, U148, U175, U176), and once it is handed over records what it earns (U168).
     */
    private async keepInStep(
        stored: IStoredBill,
        order: IStoredOrder,
        status: OrderStatus,
        now: Instant,
    ): Promise<void> {
        const delivery = await this.places.deliveries.deliveryOf(order);
        const extras = await this.extrasOf(order.order.id);
        const parts = orderPartsAt(order, delivery, extras, now);
        const repriced = await repriceBill(this.settling, stored, order, parts, now);
        if (repriced.isChargeRefused) {
            const isTakenBack = await this.takeBackSubstitutes(stored, order, extras);
            if (isTakenBack) {
                await this.keepInStep(stored, order, status, now);
                return;
            }
        }
        const changed = repriced.stored ?? stored;
        const done = wasHandedOver(status)
            ? await recordDelivered(this.settling, changed, order, parts, now)
            : changed;
        if (done !== stored) {
            const record = persistedOrderBill(done);
            await this.bills.put(record);
        }
    }

    /**
     * Takes back each dearer substitute approved since the bill last changed, its item removed
     * instead, as the card refused the extra it costs (FND-100, U211); whether there was one.
     */
    private async takeBackSubstitutes(
        stored: IStoredBill,
        order: IStoredOrder,
        extras: IStoredOrderExtras,
    ): Promise<boolean> {
        const since = stored.changes.at(-1)?.at ?? order.order.placedAt;
        const removed = refusedSubstitutesRemoved(order, extras, since);
        if (removed === undefined) {
            return false;
        }
        const record = persistedOrderExtras(order.order.id, removed);
        await this.extras.put(record);
        return true;
    }

    /**
     * Reserves the Ubigo products an addition to a placed order brings, as placing does (U161);
     * an addition from any other restaurant or shop reserves nothing.
     */
    private async reserveAddition(
        order: IStoredOrder,
        request: IAddToDeliveryRequest,
    ): Promise<Result<null, WarehouseStopFailure>> {
        if (request.restaurantId !== UBIGO_STORE_ID) {
            return succeed(null);
        }
        const delivery = await this.places.deliveries.deliveryOf(order);
        const others = delivery.parts.map((part) => ({
            restaurantId: part.part.restaurantId,
            items: [],
        }));
        const { id, deliveryAddress } = order.order;
        return this.places.warehouses.reserveAddition(id, request, others, deliveryAddress);
    }

    /** Puts back what an addition that did not go ahead reserved, if it was Ubigo's (U161). */
    private async releaseAddition(
        order: IStoredOrder,
        request: IAddToDeliveryRequest,
    ): Promise<void> {
        if (request.restaurantId === UBIGO_STORE_ID) {
            await this.places.warehouses.releaseAddition(order.order.id);
        }
    }

    /** What each line placed with an order was paid: its price less its item-level deals. */
    private async linesPaidFor(
        order: IStoredOrder,
        stored: IStoredBill,
        current: PriceParts,
    ): Promise<List<Money>> {
        const prices = order.order.lines.map((line) => line.linePrice());
        const { pricing } = stored;
        const delivery = await this.places.deliveries.deliveryOf(order);
        const placed = delivery.parts.filter((part) => !part.part.wasAddedOn());
        const samples = await this.places.warehouses.samplesOf(order.order.id);
        const parts = placed.flatMap((part) => {
            const sample = samples(part.part.restaurantId);
            return sample === undefined
                ? []
                : [{ restaurant: sample.restaurant, lines: part.part.lines }];
        });
        if (pricing === null || parts.length !== placed.length) {
            return prices;
        }
        const request: IOrderPromotionsRequest = {
            customerId: stored.customerId,
            parts,
            deliveryFee: current.deliveryFee,
            deliveryAddress: order.order.deliveryAddress,
            promoCode: null,
            freeDishReward: null,
            isMember: pricing.isMember,
            earlierOrderCount: pricing.earlierOrderCount,
            at: order.order.placedAt,
        };
        const deals = await this.services.promotions.itemDealsOnLines(request, order.order.id);
        const off = deals.flat();
        return prices.map((price, index) => toMoney(price - (off[index] ?? 0)));
    }

    /**
     * A checkout request with the dish of the free-dish reward it claims added to its
     * restaurant's part with the options chosen, its price before options free once priced and
     * its options checked and paid as any line's (U189, U214); the request as sent when it
     * claims none. The reward is checked as a claim: the order placed with it already may claim
     * it again.
     */
    private async withFreeDish<TRequest extends ICheckoutQuoteRequest>(
        customerId: CustomerId,
        request: TRequest,
        placedOrderId: OrderId | null,
    ): Promise<Result<TRequest, FreeDishClaimFailure>> {
        const claim = request.freeDishReward ?? null;
        if (claim === null) {
            return succeed(request);
        }
        const { rewardId, optionIds } = claim;
        const restaurantIds = request.parts.map((part) => part.restaurantId);
        const promotions = this.services.promotions;
        const claimed = await promotions.freeDishToClaim(
            customerId,
            rewardId,
            restaurantIds,
            placedOrderId,
        );
        if (!claimed.isOk) {
            return claimed;
        }
        const { restaurantId, menuItemId } = claimed.value;
        const dish: IOrderItemRequest = { menuItemId, optionIds, quantity: toCount(1) };
        const parts = request.parts.map((part) =>
            part.restaurantId === restaurantId ? { ...part, items: [...part.items, dish] } : part,
        );
        return succeed({ ...request, parts });
    }

    private async extrasOf(orderId: OrderId): Promise<IStoredOrderExtras> {
        const record = await this.extras.get(orderId);
        return orderExtrasOf(record);
    }

    private async giveBackAndForget(stored: IStoredBill): Promise<void> {
        await giveBackAll(this.settling, stored, true);
        const now = this.clock.now();
        await this.places.warehouses.release(stored.bill.orderId, now);
        await this.bills.delete(stored.bill.orderId);
    }

    /** Asks the Scheduler to wake the fake at the next step of an order with an open bill. */
    private async scheduleSettle(): Promise<void> {
        this.wakeUp?.cancel();
        this.wakeUp = undefined;
        const now = this.clock.now();
        const persisted = await this.bills.getAll();
        const open = persisted.filter(
            (record) => record.settledAt === null && record.deliveredAt === null,
        );
        const reads = open.map((record) => {
            const orderId = toOrderId(record.orderId);
            return this.orders.storedOrder(orderId);
        });
        const orders = await Promise.all(reads);
        const next = orders
            .filter((order): order is IStoredOrder => order !== undefined)
            .map((order) => nextMomentOf(order.timeline, now))
            .filter((at): at is Instant => at !== undefined)
            .reduce<Instant | undefined>(
                (soonest, at) => (soonest === undefined ? at : earlierOf(soonest, at)),
                undefined,
            );
        if (next !== undefined) {
            this.wakeUp = this.scheduler.wakeAt(next, () => {
                void this.serially(() => this.settle());
            });
        }
    }

    private async billPlacedWith(
        customerId: CustomerId,
        key: IdempotencyKey,
    ): Promise<IStoredBill | undefined> {
        const persisted = await this.bills.getAll();
        const record = persisted.find(
            (bill) => bill.customerId === customerId && bill.idempotencyKey === key,
        );
        return record === undefined ? undefined : storedBillOf(record);
    }

    /** An order's bill, or, for an order placed without one, its cash bill as it was placed. */
    private async storedBillFor(order: IStoredOrder): Promise<IStoredBill> {
        const record = await this.bills.get(order.order.id);
        if (record !== undefined) {
            return storedBillOf(record);
        }
        return {
            bill: cashOrderBill(order.order),
            customerId: order.order.customerId,
            idempotencyKey: order.idempotencyKey,
            tipKey: null,
            settledAt: null,
            pricing: null,
            changes: [],
            deliveredAt: null,
        };
    }

    /**
     * An order's receipt summary (FND-92, FND-100): its price parts now, and what went back to
     * the card and the credits since it was placed; all of it, once it dropped.
     */
    private receiptOf(order: IStoredOrder, stored: IStoredBill): IOrderReceipt {
        const now = this.clock.now();
        const snapshot = snapshotAt(order, now);
        const { bill, changes } = stored;
        const refunds = changes.flatMap((change) => change.cardRefunds);
        const returns = changes.flatMap((change) => change.creditReturns);
        const isGivenBack = stored.settledAt !== null;
        const cardLeft = isGivenBack ? cardPaymentsLeft(bill, changes) : [];
        const creditsLeft = isGivenBack ? creditSpendsLeft(bill, changes) : [];
        const cardRefunded = totalOf(refunds) + totalOf(cardLeft);
        const creditsReturned = totalOf(returns) + totalOf(creditsLeft);
        return {
            snapshot,
            bill,
            priceParts: currentPartsOf(bill, changes),
            cardRefunded: toMoney(cardRefunded),
            creditsReturned: toMoney(creditsReturned),
        };
    }

    private checkoutCustomer(
        customerId: CustomerId,
        all: readonly IStoredOrder[],
    ): ICheckoutCustomer {
        const earlier = all.filter((stored) => stored.order.customerId === customerId);
        const now = this.clock.now();
        return { customerId, earlierOrderCount: toCount(earlier.length), now };
    }

    private async allOrders(): Promise<readonly IStoredOrder[]> {
        const persisted = await this.orderRecords.getAll();
        return persisted.map(storedOrderOf);
    }

    /** Runs a step after every step queued before it, so two never interleave. */
    private serially<T>(step: () => Promise<T>): Promise<T> {
        const result = this.work.then(step);
        this.work = result.then(
            () => undefined,
            () => undefined,
        );
        return result;
    }
}
