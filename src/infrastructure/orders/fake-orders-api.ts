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
import { isActiveStatus } from '../../domain/orders/order-status';
import { toOrderNumber } from '../../domain/orders/numbers';
import { Order } from '../../domain/orders/order';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderQuote } from '../../domain/orders/order-quote';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { earlierOf } from '../../domain/system/time/instant';
import type { IAccountDeletionHook } from '../account/account-deletion-hook';
import type { IPersistedAccount } from '../account/persisted-account';
import { ACCOUNTS_STORE } from '../account/persisted-account';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import { sampleRestaurant } from '../restaurants/sample-restaurants';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { FakeStore } from '../system/fake-backend/fake-store';
import { changesAfter, historyPage, snapshotAt } from './order-snapshots';
import type { IOrderTimeline } from './order-timeline';
import {
    advanceTimeline,
    cancelByCustomer,
    cancelBySupport,
    nextStepOf,
    planTimeline,
    statusAt,
} from './order-timeline';
import { ORDERS_STORE } from './orders-store';
import type { IPersistedOrder, IStoredOrder } from './persisted-order';
import { persistedOrder, storedOrderOf } from './persisted-order';
import type { IPricedOrder } from './quote-rules';
import { priceOrder } from './quote-rules';
import type { RidePlanner } from './ride-planner';

/** Why Demo could not advance an order. */
export type AdvanceOrderFailure =
    typeof OrderFailure.NotFound | typeof OrderFailure.NothingToAdvance;

/** Why Demo could not cancel an order as support. */
export type SupportCancelFailure = typeof OrderFailure.NotFound | typeof OrderFailure.CannotCancel;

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

    private priced(request: IQuoteRequest): Result<IPricedOrder, QuoteFailure> {
        const sample = sampleRestaurant(request.restaurantId);
        if (sample === undefined) {
            return fail(OrderFailure.RestaurantNotFound);
        }
        const { position, city } = request.deliveryAddress;
        const now = this.clock.now();
        return priceOrder(sample, request.items, { position, city }, now);
    }

    private async place(
        customerId: CustomerId,
        request: IPlaceOrderRequest,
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
        const priced = this.priced(request);
        if (!priced.isOk) {
            return priced;
        }
        const { payWith } = request;
        if (payWith !== null && !priced.value.prices.canBePaidWith(payWith)) {
            return fail(OrderFailure.PayWithTooLow);
        }
        const stored = await this.newOrder(customerId, request, priced.value, all.length + 1);
        await this.save(stored);
        this.queue(() => this.scheduleNext());
        const snapshot = snapshotAt(stored, now);
        return succeed(snapshot);
    }

    private async newOrder(
        customerId: CustomerId,
        request: IPlaceOrderRequest,
        priced: IPricedOrder,
        number: number,
    ): Promise<IStoredOrder> {
        const { sample, lines, prices } = priced;
        const { restaurant } = sample;
        const orderId: OrderId = this.random.newId('OrderId');
        const placedAt = this.clock.now();
        const address = request.deliveryAddress;
        const rides = await this.rides.plan(orderId, restaurant.position, address.position);
        const timeline = planTimeline({
            placedAt,
            preparationTime: sample.preparationTime,
            rideToRestaurant: rides.toRestaurant,
            rideToCustomer: rides.toCustomer,
            declineReason: this.declineReasonFor(sample),
        });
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

    /**
     * Why the restaurant will decline the order, or null when it will accept: Zgara e Agimit
     * declines every order, and Demo can have the next one declined.
     */
    private declineReasonFor(sample: ISampleRestaurant): DeclineReason | null {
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
            .map((stored) => nextStepOf(stored.timeline, now)?.at)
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
