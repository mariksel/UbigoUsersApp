import type { IOrderChange } from '../../application-core/orders/order-change';
import type { IOrderPage, IOrderPageRequest } from '../../application-core/orders/order-page';
import type {
    IPlaceOrderRequest,
    IQuoteRequest,
} from '../../application-core/orders/order-request';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type {
    CancelOrderFailure,
    PlaceOrderFailure,
    QuoteFailure,
    ReadOrderFailure,
} from '../../application-core/orders/orders-api';
import { OrdersApi } from '../../application-core/orders/orders-api';
import type { ISubscription } from '../../application-core/system/subscription';
import { AccountFailure } from '../../application-core/account/account-failure';
import type { SessionStore } from '../../application-core/account/session-store';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import type { Scheduler } from '../../application-core/system/time/scheduler';
import type { IWakeUp } from '../../application-core/system/time/wake-up';
import type { CustomerId } from '../../domain/account/customer-id';
import { DeclineReason } from '../../domain/orders/decline-reason';
import type { OrderArrangements } from '../../domain/orders/order-arrangements';
import { isActiveStatus, OrderStatus } from '../../domain/orders/order-status';
import { toOrderNumber } from '../../domain/orders/numbers';
import { Order } from '../../domain/orders/order';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderQuote } from '../../domain/orders/order-quote';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import type { Money } from '../../domain/system/money/numbers';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { OrderNumber } from '../../domain/orders/numbers';
import type { StoreChange } from '../system/fake-backend/store-change';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { earlierOf } from '../../domain/system/time/instant';
import type { IAccountDeletionHook } from '../account/account-deletion-hook';
import type { IPersistedAccount } from '../account/persisted-account';
import { ACCOUNTS_STORE } from '../account/persisted-account';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import { sampleRestaurant } from '../restaurants/sample-restaurants';
import { isUbigoStore } from '../restaurants/ubigo-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { FakeStore } from '../system/fake-backend/fake-store';
import { changesAfter, historyPage, snapshotAt } from './order-snapshots';
import type { IOrderTimeline } from './order-timeline';
import {
    advanceTimeline,
    ANSWER_DELAY,
    cancelByCustomer,
    cancelBySupport,
    nextMomentOf,
    planTimeline,
    statusAt,
} from './order-timeline';
import { hasRoomForAnotherOrder, isLimitedPlacing } from './order-limit';
import { arrangementsOf, placingExtras, priceArranged } from './arranged-placing';
import { ORDER_EXTRAS_STORE } from './order-extras-store';
import type { IPersistedOrderExtras, IStoredOrderExtras } from './persisted-order-extras';
import { orderExtrasOf, persistedOrderExtras } from './persisted-order-extras';
import { planPickupTimeline } from './pickup-rules';
import type { SampleLookup } from './sample-lookup';
import { arrangedTimeline } from './scheduled-timeline';
import { ORDERS_STORE } from './orders-store';
import type { IPersistedOrder, IStoredOrder } from './persisted-order';
import { persistedOrder, storedOrderOf } from './persisted-order';
import type { IPricedOrder } from './quote-rules';
import type { RidePlanner } from './ride-planner';

/** Why Demo could not advance an order. */
export type AdvanceOrderFailure =
    typeof OrderFailure.NotFound | typeof OrderFailure.NothingToAdvance;

/** Why Demo could not cancel an order as support. */
export type SupportCancelFailure = typeof OrderFailure.NotFound | typeof OrderFailure.CannotCancel;

/**
 * A new or changed order that another part of the Orders fake works out, such as a delivery from
 * several restaurants, with the records of its own stores that are written with it.
 */
export interface IOrderToStore {
    /** The order to store. */
    readonly stored: IStoredOrder;
    /** The records written in the same transaction, in the fake backend's database. */
    readonly alongside: readonly StoreChange[];
}

/** Why Demo could not make an order's delivery later. */
export type DelayDeliveryFailure = typeof OrderFailure.NotFound | typeof OrderFailure.CannotDelay;

/** How long Ubigo's warehouse takes to answer an order of its products alone: none (U204). */
const CONFIRMED_AT_ONCE = Duration.ofSeconds(0);

/** Whether the cash the customer will pay with does not cover the order. */
function isPayWithTooLow(request: IPlaceOrderRequest, priced: IPricedOrder): boolean {
    const { payWith } = request;
    return payWith !== null && !priced.prices.canBePaidWith(payWith);
}

/** The ID, cash due and restaurant lookup the Checkout fake places an order with. */
interface IChosenPlacing {
    readonly orderId: OrderId;
    readonly cashDue: Money;
    readonly samples: SampleLookup;
}

/** An order's status changes not yet told to those watching. */
interface IToTell {
    readonly stored: IStoredOrder;
    readonly changes: readonly IOrderChange[];
}

/** A change to the timeline of a stored order, or why it is refused. */
type TimelineChange<TCode extends OrderFailure> = (
    timeline: IOrderTimeline,
    now: Instant,
) => Result<IOrderTimeline, TCode>;

/**
 * The Orders fake (docs/design/modules/orders.md, docs/design/integrations/fake-backend.md): the
 * backend's orders, kept in the fake backend's `orders` store. Placing fixes an order's whole
 * timeline at once, and its status at any moment is worked out from that timeline and the clock,
 * so orders go on progressing while the app is closed. The Scheduler wakes it at each order's next
 * step only to tell those watching.
 *
 * Besides the port, it offers what Demo and the Tracking fake need: advancing an order, cancelling
 * one as support, declining the next order, and reading a stored order's timeline.
 */
export class FakeOrdersApi extends OrdersApi implements IAccountDeletionHook {
    private readonly store: FakeStore<IPersistedOrder>;
    private readonly accounts: FakeStore<IPersistedAccount>;
    private readonly extras: FakeStore<IPersistedOrderExtras>;
    private listeners: readonly ((change: IOrderChange) => void)[] = [];
    private timelineListeners: readonly ((orderId: OrderId) => void)[] = [];
    private wakeUp: IWakeUp | undefined;
    private work: Promise<void> = Promise.resolve();
    private isNextDeclined = false;
    private hasAnnounced = false;

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly clock: Clock,
        private readonly scheduler: Scheduler,
        private readonly random: RandomSource,
        private readonly sessions: SessionStore,
        private readonly rides: RidePlanner,
    ) {
        super();
        this.store = backend.store(ORDERS_STORE);
        this.accounts = backend.store(ACCOUNTS_STORE);
        this.extras = backend.store(ORDER_EXTRAS_STORE);
        backend.afterReset(() => {
            this.isNextDeclined = false;
            this.hasAnnounced = false;
            this.queue(() => this.scheduleNext());
        });
    }

    quote(request: IQuoteRequest): Promise<Result<OrderQuote, QuoteFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return Promise.resolve(failure);
        }
        const priced = this.priced(request);
        if (!priced.isOk) {
            return Promise.resolve(priced);
        }
        const { sample, lines, prices, delivery } = priced.value;
        const quote = OrderQuote.create({
            restaurantId: sample.restaurant.id,
            restaurantName: sample.restaurant.name,
            lines,
            prices,
            earliestDelivery: delivery.earliest,
            latestDelivery: delivery.latest,
        });
        const quoted = succeed(quote);
        return Promise.resolve(quoted);
    }

    async placeOrder(
        request: IPlaceOrderRequest,
    ): Promise<Result<IOrderSnapshot, PlaceOrderFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        return this.placeOrderWithoutFailure(request);
    }

    async cancelOrder(orderId: OrderId): Promise<Result<IOrderSnapshot, CancelOrderFailure>> {
        const found = await this.customerOrder(orderId);
        if (!found.isOk) {
            return found;
        }
        return this.changeTimeline(orderId, cancelByCustomer);
    }

    async getOrder(orderId: OrderId): Promise<Result<IOrderSnapshot, ReadOrderFailure>> {
        const found = await this.customerOrder(orderId);
        if (!found.isOk) {
            return found;
        }
        const now = this.clock.now();
        const snapshot = snapshotAt(found.value, now);
        return succeed(snapshot);
    }

    async listOrders(request: IOrderPageRequest): Promise<Result<IOrderPage, ReadOrderFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const customerId = await this.signedInCustomer();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const all = await this.allOrders();
        const now = this.clock.now();
        const snapshots = all
            .filter((stored) => stored.order.customerId === customerId)
            .map((stored) => snapshotAt(stored, now));
        const page = historyPage(snapshots, request);
        return succeed(page);
    }

    watchOrders(listener: (change: IOrderChange) => void): ISubscription {
        this.listeners = [...this.listeners, listener];
        this.queue(() => this.announce());
        return {
            stop: (): void => {
                this.listeners = this.listeners.filter((watching) => watching !== listener);
            },
        };
    }

    /**
     * The signed-in customer's order, as the fake keeps it, with its timeline: what the Tracking
     * fake works the driver out from. It answers as a backend call does.
     */
    async customerOrder(orderId: OrderId): Promise<Result<IStoredOrder, ReadOrderFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const customerId = await this.signedInCustomer();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const stored = await this.storedOrder(orderId);
        if (stored?.order.customerId !== customerId) {
            return fail(OrderFailure.NotFound);
        }
        return succeed(stored);
    }

    /** Any order as the fake keeps it, whoever placed it, or undefined when there is none. */
    async storedOrder(orderId: OrderId): Promise<IStoredOrder | undefined> {
        const persisted = await this.store.get(orderId);
        return persisted === undefined ? undefined : storedOrderOf(persisted);
    }

    /**
     * Whether a customer may place an order with its arrangements now (FND-64, FND-100, U152,
     * U210): as soon as possible only with fewer than five in progress; for a slot, always.
     */
    async hasRoomFor(customerId: CustomerId, arrangements: OrderArrangements): Promise<boolean> {
        if (!isLimitedPlacing(arrangements)) {
            return true;
        }
        const all = await this.allOrders();
        const scheduled = await this.scheduledOrderIds();
        const now = this.clock.now();
        return hasRoomForAnotherOrder(all, customerId, now, scheduled);
    }

    /** Whether a customer has an order in progress, which stops their account being deleted. */
    async hasActiveOrder(customerId: CustomerId): Promise<boolean> {
        const all = await this.allOrders();
        const now = this.clock.now();
        return all.some((stored) => {
            const status = statusAt(stored.timeline, now);
            return stored.order.customerId === customerId && isActiveStatus(status);
        });
    }

    /** Keeps a deleted customer's orders: past orders stay as the restaurant's records. */
    eraseCustomer(): Promise<void> {
        return Promise.resolve();
    }

    /**
     * Demo's "advance an order": moves the order to its next status now, bringing any step
     * before it, such as the driver's assignment, along, and every later step by the same amount
     * (FND-47).
     */
    advanceOrder(orderId: OrderId): Promise<Result<IOrderSnapshot, AdvanceOrderFailure>> {
        return this.changeTimeline(orderId, advanceTimeline);
    }

    /**
     * Demo's "place a sample order": places an order for the signed-in customer as `placeOrder`
     * does, but without asking the "fail the next call" switch, so the control never uses up a
     * failure meant for the screens. An armed "decline the next order" applies to it (FND-46).
     */
    async placeOrderWithoutFailure(
        request: IPlaceOrderRequest,
    ): Promise<Result<IOrderSnapshot, PlaceOrderFailure>> {
        const customerId = await this.signedInCustomer();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        return this.serially(() => this.place(customerId, request));
    }

    /**
     * Places an order for a customer under an ID chosen beforehand, as `placeOrder` does but
     * without the "fail the next call" switch: for the Checkout fake, which spends the credits
     * and charges the card for the order before it is made. The cash due is what the driver or
     * the counter collects as the bill says, for the handover checks: nothing on a card order.
     * The lookup finds its restaurant: Ubigo's store at the warehouse serving it (U204), whose
     * order is confirmed at once, with no acceptance step.
     */
    placeOrderAs(
        orderId: OrderId,
        customerId: CustomerId,
        request: IPlaceOrderRequest,
        cashDue: Money,
        samples: SampleLookup = sampleRestaurant,
    ): Promise<Result<IOrderSnapshot, PlaceOrderFailure>> {
        const chosen: IChosenPlacing = { orderId, cashDue, samples };
        return this.serially(() => this.place(customerId, request, chosen));
    }

    /**
     * Demo's "make the delivery very late" (FND-100): moves an order in progress's arrival later
     * by a duration, while its latest estimate stays where it was, so a very late delivery can
     * be reported. It needs no session and leaves "fail the next call" alone; it is refused when
     * the order is not found, or is delivered or has ended.
     */
    async delayDelivery(
        orderId: OrderId,
        by: Duration,
    ): Promise<Result<IOrderSnapshot, DelayDeliveryFailure>> {
        const revised = await this.reviseOrder(orderId, (stored, now) =>
            this.delaying(stored, by, now),
        );
        if (!revised.isOk) {
            return revised;
        }
        const now = this.clock.now();
        const snapshot = snapshotAt(revised.value, now);
        return succeed(snapshot);
    }

    /**
     * An order's latest delivery estimate (FND-100): its planned arrival, revised as its plan
     * changes, but not by a delay Demo made; undefined for no such order.
     */
    async latestEstimateOf(orderId: OrderId): Promise<Instant | undefined> {
        const stored = await this.storedOrder(orderId);
        if (stored === undefined) {
            return undefined;
        }
        const record = await this.extras.get(orderId);
        const extras = orderExtrasOf(record);
        return stored.timeline.deliveredAt.minus(extras.deliveryDelay);
    }

    /**
     * The orders placed for a slot, which count toward the limit of five only once their
     * restaurant accepts them (FND-100, U152).
     */
    async scheduledOrderIds(): Promise<ReadonlySet<OrderId>> {
        const all = await this.extras.getAll();
        const ids = all
            .filter((record) => orderExtrasOf(record).arrangements.slot !== null)
            .map((record) => toOrderId(record.orderId));
        return new Set(ids);
    }

    /** The customer the backend would answer for now, or undefined when no one is signed in. */
    currentCustomer(): Promise<CustomerId | undefined> {
        return this.signedInCustomer();
    }

    /**
     * Cancels on the backend's side an order whose placing could not be finished, as the
     * customer could while it awaits acceptance (FND-100): no session, and "fail the next call"
     * is left alone. An order already accepted is refused.
     */
    withdrawUnaccepted(orderId: OrderId): Promise<Result<IOrderSnapshot, CancelOrderFailure>> {
        return this.changeTimeline(orderId, cancelByCustomer);
    }

    /** Demo's "cancel as support": cancels an accepted order, "Cancelled by support". */
    cancelAsSupport(orderId: OrderId): Promise<Result<IOrderSnapshot, SupportCancelFailure>> {
        return this.changeTimeline(orderId, cancelBySupport);
    }

    /**
     * Demo's "decline the next order": the next order placed is declined with "An item you
     * ordered is no longer available". It is forgotten at a reset or when the app restarts.
     */
    declineNextOrder(): void {
        this.isNextDeclined = true;
    }

    /**
     * Calls back with an order's ID whenever its timeline changes other than by time passing:
     * cancelled or advanced, so the Tracking fake can move its driver at once.
     */
    onTimelineChange(listener: (orderId: OrderId) => void): ISubscription {
        this.timelineListeners = [...this.timelineListeners, listener];
        return {
            stop: (): void => {
                this.timelineListeners = this.timelineListeners.filter(
                    (watching) => watching !== listener,
                );
            },
        };
    }

    /** Whether the next order placed will be declined, as Demo shows it. */
    isNextOrderDeclined(): boolean {
        return this.isNextDeclined;
    }

    /**
     * Stores a new order that another part of the Orders fake builds, such as a delivery from
     * several restaurants (docs/design/modules/orders.md): after every step queued before it,
     * numbered next, and written with its own records in one transaction. A build that gives
     * null stores nothing, as for a retried placing.
     */
    async addOrder<TCode extends FailureCode>(
        build: (number: OrderNumber) => Promise<Result<IOrderToStore | null, TCode>>,
    ): Promise<Result<IStoredOrder | null, TCode>> {
        const result = await this.serially(async () => {
            const all = await this.allOrders();
            const number = toOrderNumber(all.length + 1);
            const built = await build(number);
            if (!built.isOk) {
                return built;
            }
            if (built.value === null) {
                return succeed(null);
            }
            await this.writeOrder(built.value);
            return succeed(built.value.stored);
        });
        this.queue(() => this.scheduleNext());
        return result;
    }

    /**
     * Changes an order as another part of the Orders fake works it out, such as cancelling one
     * restaurant's part, after every step queued before it, writing its own records in the same
     * transaction; those tracking it hear at once. A change that gives null changes nothing.
     */
    async reviseOrder<TCode extends FailureCode>(
        orderId: OrderId,
        revise: (
            stored: IStoredOrder,
            now: Instant,
        ) => Promise<Result<IOrderToStore | null, TCode>>,
    ): Promise<Result<IStoredOrder, TCode | typeof OrderFailure.NotFound>> {
        const result = await this.serially(async () => {
            const stored = await this.storedOrder(orderId);
            if (stored === undefined) {
                return fail(OrderFailure.NotFound);
            }
            const now = this.clock.now();
            const revised = await revise(stored, now);
            if (!revised.isOk || revised.value === null) {
                return revised.isOk ? succeed(stored) : revised;
            }
            await this.writeOrder(revised.value);
            this.timelineListeners.forEach((listener) => {
                listener(orderId);
            });
            return succeed(revised.value.stored);
        });
        this.queue(() => this.announce());
        return result;
    }

    private priced(
        request: IQuoteRequest,
        chosen?: IChosenPlacing,
    ): Result<IPricedOrder, QuoteFailure> {
        const lookup = chosen?.samples ?? sampleRestaurant;
        const sample = lookup(request.restaurantId);
        if (sample === undefined) {
            return fail(OrderFailure.RestaurantNotFound);
        }
        const now = this.clock.now();
        return priceArranged(sample, request, now);
    }

    private async place(
        customerId: CustomerId,
        request: IPlaceOrderRequest,
        chosen?: IChosenPlacing,
    ): Promise<Result<IOrderSnapshot, PlaceOrderFailure>> {
        const all = await this.allOrders();
        const now = this.clock.now();
        const placed = all.find(
            (stored) =>
                stored.idempotencyKey === request.idempotencyKey &&
                stored.order.customerId === customerId,
        );
        if (placed !== undefined) {
            const snapshot = snapshotAt(placed, now);
            return succeed(snapshot);
        }
        const scheduled = await this.scheduledOrderIds();
        const arrangements = arrangementsOf(request);
        const isLimited = isLimitedPlacing(arrangements);
        if (isLimited && !hasRoomForAnotherOrder(all, customerId, now, scheduled)) {
            return fail(OrderFailure.TooManyInProgress);
        }
        const priced = this.priced(request, chosen);
        if (!priced.isOk) {
            return priced;
        }
        if (isPayWithTooLow(request, priced.value)) {
            return fail(OrderFailure.PayWithTooLow);
        }
        const cashDue = chosen?.cashDue ?? priced.value.prices.total;
        const extras = placingExtras(request, priced.value, cashDue);
        if (!extras.isOk) {
            return extras;
        }
        const number = all.length + 1;
        const orderId = chosen?.orderId;
        const stored = await this.newOrder(orderId, customerId, request, priced.value, number);
        await this.saveWithExtras(stored, extras.value);
        this.queue(() => this.scheduleNext());
        const snapshot = snapshotAt(stored, now);
        return succeed(snapshot);
    }

    private async newOrder(
        chosenId: OrderId | undefined,
        customerId: CustomerId,
        request: IPlaceOrderRequest,
        priced: IPricedOrder,
        number: number,
    ): Promise<IStoredOrder> {
        const { sample, lines, prices } = priced;
        const { restaurant } = sample;
        const orderId = chosenId ?? this.random.newId('OrderId');
        const placedAt = this.clock.now();
        const address = request.deliveryAddress;
        const arrangements = arrangementsOf(request);
        const declineReason = this.declineReasonFor(sample);
        const { preparationTime } = sample;
        const asSoonAsPossible = arrangements.isPickup()
            ? planPickupTimeline({ placedAt, preparationTime, declineReason })
            : await this.deliveryTimeline(orderId, priced, address, placedAt, declineReason);
        const timeline = arrangedTimeline(asSoonAsPossible, arrangements.slot);
        const order = Order.create({
            id: orderId,
            number: toOrderNumber(number),
            customerId,
            restaurantId: restaurant.id,
            restaurantName: restaurant.name,
            lines,
            prices,
            payWith: request.payWith,
            noteForRestaurant: request.noteForRestaurant,
            deliveryAddress: address,
            placedAt,
        });
        return {
            order,
            timeline,
            idempotencyKey: request.idempotencyKey,
            restaurantPosition: restaurant.position,
            toldCount: 1,
        };
    }

    /** A delivery's timeline as soon as possible, with the driver's rides on the map. */
    private async deliveryTimeline(
        orderId: OrderId,
        priced: IPricedOrder,
        address: IPlaceOrderRequest['deliveryAddress'],
        placedAt: Instant,
        declineReason: DeclineReason | null,
    ): Promise<IOrderTimeline> {
        const { sample } = priced;
        const { position } = sample.restaurant;
        const rides = await this.rides.plan(orderId, position, address.position);
        return planTimeline({
            placedAt,
            preparationTime: sample.preparationTime,
            rideToRestaurant: rides.toRestaurant,
            rideToCustomer: rides.toCustomer,
            declineReason,
            answerDelay: isUbigoStore(sample) ? CONFIRMED_AT_ONCE : ANSWER_DELAY,
        });
    }

    /**
     * Why the restaurant will decline the order, or null when it will accept: Zgara e Agimit
     * declines every order, and Demo can have the next one declined.
     */
    private declineReasonFor(sample: ISampleRestaurant): DeclineReason | null {
        if (isUbigoStore(sample)) {
            return null;
        }
        if (sample.isAlwaysDeclining) {
            return DeclineReason.KitchenBusy;
        }
        if (this.isNextDeclined) {
            this.isNextDeclined = false;
            return DeclineReason.ItemUnavailable;
        }
        return null;
    }

    private async changeTimeline<TCode extends OrderFailure>(
        orderId: OrderId,
        change: TimelineChange<TCode>,
    ): Promise<Result<IOrderSnapshot, TCode | typeof OrderFailure.NotFound>> {
        const result = await this.serially(async () => {
            const stored = await this.storedOrder(orderId);
            if (stored === undefined) {
                return fail(OrderFailure.NotFound);
            }
            const now = this.clock.now();
            const changed = change(stored.timeline, now);
            if (!changed.isOk) {
                return changed;
            }
            const updated: IStoredOrder = { ...stored, timeline: changed.value };
            await this.save(updated);
            this.timelineListeners.forEach((listener) => {
                listener(orderId);
            });
            const snapshot = snapshotAt(updated, now);
            return succeed(snapshot);
        });
        this.queue(() => this.announce());
        return result;
    }

    /**
     * The customer the backend would answer for: the device's session, while the account still
     * has it, so a session Demo ended is refused as an expired one would be.
     */
    private async signedInCustomer(): Promise<CustomerId | undefined> {
        const session = await this.sessions.readSession();
        if (session === null) {
            return undefined;
        }
        const account = await this.accounts.get(session.customerId);
        const isCurrent = account?.sessionIds.includes(session.sessionId) === true;
        return isCurrent ? session.customerId : undefined;
    }

    private async allOrders(): Promise<readonly IStoredOrder[]> {
        const persisted = await this.store.getAll();
        return persisted.map(storedOrderOf);
    }

    private async writeOrder({ stored, alongside }: IOrderToStore): Promise<void> {
        const record = persistedOrder(stored);
        const put = this.store.putting(record);
        await this.backend.write([put, ...alongside]);
    }

    /** An order in progress with its arrival later by a duration, and the delay kept. */
    private async delaying(
        stored: IStoredOrder,
        by: Duration,
        now: Instant,
    ): Promise<Result<IOrderToStore, typeof OrderFailure.CannotDelay>> {
        const status = statusAt(stored.timeline, now);
        if (!isActiveStatus(status) || status === OrderStatus.Delivered) {
            return fail(OrderFailure.CannotDelay);
        }
        const record = await this.extras.get(stored.order.id);
        const extras = orderExtrasOf(record);
        const deliveryDelay = extras.deliveryDelay.plus(by);
        const deliveredAt = stored.timeline.deliveredAt.plus(by);
        const timeline = { ...stored.timeline, deliveredAt };
        const delayed = persistedOrderExtras(stored.order.id, { ...extras, deliveryDelay });
        const alongside = [this.extras.putting(delayed)];
        return succeed({ stored: { ...stored, timeline }, alongside });
    }

    /** Writes a new order with its extras, in one transaction. */
    private async saveWithExtras(stored: IStoredOrder, extras: IStoredOrderExtras): Promise<void> {
        const record = persistedOrderExtras(stored.order.id, extras);
        const alongside = this.extras.putting(record);
        await this.writeOrder({ stored, alongside: [alongside] });
    }

    private async save(stored: IStoredOrder): Promise<void> {
        const record = persistedOrder(stored);
        await this.store.put(record);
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

    private queue(step: () => Promise<void>): void {
        void this.serially(step);
    }

    /**
     * Tells those watching of every change since each order's changes were last told, then waits
     * for the next step. The first time after the app starts, or after a reset, the changes are
     * catch-ups: they happened while no one watched.
     */
    private async announce(): Promise<void> {
        if (this.listeners.length === 0) {
            return;
        }
        const isCatchUp = !this.hasAnnounced;
        this.hasAnnounced = true;
        const now = this.clock.now();
        const customerId = await this.signedInCustomer();
        const all = await this.allOrders();
        const toTell = all.map((stored) => this.changesToTell(stored, now, isCatchUp));
        const updates = toTell
            .filter(({ changes }) => changes.length > 0)
            .map(({ stored, changes }) => {
                const toldCount = stored.toldCount + changes.length;
                const record = persistedOrder({ ...stored, toldCount });
                return this.store.putting(record);
            });
        const changes = toTell.flatMap((told) => told.changes);
        await this.backend.write(updates);
        changes
            .filter((change) => change.snapshot.order.customerId === customerId)
            .toSorted((first, second) => first.at.epochMilliseconds - second.at.epochMilliseconds)
            .forEach((change) => {
                this.listeners.forEach((listener) => {
                    listener(change);
                });
            });
        await this.scheduleNext();
    }

    private changesToTell(stored: IStoredOrder, now: Instant, isCatchUp: boolean): IToTell {
        const snapshot = snapshotAt(stored, now);
        const news = changesAfter(stored.timeline, stored.toldCount, now);
        const changes = news.map((change): IOrderChange => ({
            status: change.status,
            at: change.at,
            isCatchUp,
            snapshot,
        }));
        return { stored, changes };
    }

    /** Asks the Scheduler to wake the fake at the next step of any order, if anyone watches. */
    private async scheduleNext(): Promise<void> {
        this.wakeUp?.cancel();
        this.wakeUp = undefined;
        if (this.listeners.length === 0) {
            return;
        }
        const now = this.clock.now();
        const all = await this.allOrders();
        const next = all
            .map((stored) => nextMomentOf(stored.timeline, now))
            .filter((at): at is Instant => at !== undefined)
            .reduce<Instant | undefined>(
                (soonest, at) => (soonest === undefined ? at : earlierOf(soonest, at)),
                undefined,
            );
        if (next !== undefined) {
            this.wakeUp = this.scheduler.wakeAt(next, () => {
                this.queue(() => this.announce());
            });
        }
    }
}
