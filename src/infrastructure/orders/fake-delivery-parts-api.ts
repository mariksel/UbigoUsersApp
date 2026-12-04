import type {
    AddOnFailure,
    AddOnPaymentFailure,
    AddToDeliveryFailure,
    CancelPartFailure,
    FollowGroupOrderFailure,
    PlaceDeliveryFailure,
} from '../../application-core/orders/delivery-parts-api';
import { DeliveryPartsApi } from '../../application-core/orders/delivery-parts-api';
import type {
    IAddOnQuote,
    IDeliveryParts,
    IGroupOrderProgress,
} from '../../application-core/orders/delivery-parts';
import type { GroupOrderId } from '../../domain/group-orders/group-order-id';
import type {
    IAddOnRequest,
    IAddToDeliveryRequest,
    IPlaceDeliveryRequest,
} from '../../application-core/orders/delivery-request';
import type { ReadOrderFailure } from '../../application-core/orders/orders-api';
import { AccountFailure } from '../../application-core/account/account-failure';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import type { CustomerId } from '../../domain/account/customer-id';
import { CancelledBy } from '../../domain/orders/cancelled-by';
import { DeclineReason } from '../../domain/orders/decline-reason';
import type { HandoverChoiceFailure } from '../../domain/orders/handover-failure';
import type { OrderNumber } from '../../domain/orders/numbers';
import type { TimeSlot } from '../../domain/orders/time-slot';
import { OrderArrangements } from '../../domain/orders/order-arrangements';
import { toCount } from '../../domain/system/math/math';
import type { Money } from '../../domain/system/money/numbers';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { checkDeliveryStops } from '../../domain/orders/parts/delivery-limits';
import { PartFailure } from '../../domain/orders/parts/part-failure';
import { PartStatus } from '../../domain/orders/parts/part-status';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { earlierOf } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import { sampleRestaurant } from '../restaurants/sample-restaurants';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IAddedPart } from './delivery-add-on';
import { addOnOf, needsConfirming, partStopOf } from './delivery-add-on';
import { DELIVERY_PARTS_STORE } from './delivery-parts-store';
import type { IDeliveryPlan } from './delivery-plan';
import { timeStops } from './delivery-plan';
import type { INewDelivery } from './delivery-placing';
import { newDelivery, pricedParts, restaurantStopOf } from './delivery-placing';
import {
    deliveryOfOrder,
    deliveryPartsAt,
    isPlannedAhead,
    partFrom,
    partsAheadAt,
    partStatusAt,
    pricesOfParts,
    setOffAfter,
    stopsUnderWay,
    stopToTime,
} from './delivery-rules';
import { deliveryTimelineOf } from './delivery-timeline';
import type { FakeOrdersApi, IOrderToStore } from './fake-orders-api';
import type { OrderGroups } from './order-groups';
import { snapshotAt } from './order-snapshots';
import { statusAt } from './order-timeline';
import { ORDERS_STORE } from './orders-store';
import type { IStoredOrder } from './persisted-order';
import { storedOrderOf } from './persisted-order';
import type { IPersistedDelivery } from './persisted-delivery';
import { persistedDelivery, storedDeliveryOf } from './persisted-delivery';
import type { RoutePlanner } from './route-planner';
import type { SampleLookup } from './sample-lookup';
import type { WarehouseStopFailure } from './warehouse-stops';
import type { IStoredDelivery, IStoredPart } from './stored-delivery';
import { withPartCancelledFromPrompt, withSoldOutParts } from './sold-out-parts';
import { shortestVisitOrder } from './visit-order';
import { ageRestrictedLinesOf, checkHandoverChoices } from './handover-rules';
import { ORDER_EXTRAS_STORE } from './order-extras-store';
import type { IPersistedOrderExtras, IStoredOrderExtras } from './persisted-order-extras';
import { NO_EXTRAS, persistedOrderExtras } from './persisted-order-extras';
import type { IPricedOrder } from './quote-rules';
import { scheduleDelivery } from './scheduled-delivery';

/** The slot a delivery is placed for, or null for as soon as possible. */
const slotOf = (chosen: IChosenDelivery | undefined): TimeSlot | null =>
    chosen?.arrangements.slot ?? null;

/** The request a delivery is made from: one paid at checkout carries no cash to change. */
const requestToMake = (
    request: IPlaceDeliveryRequest,
    chosen: IChosenDelivery | undefined,
): IPlaceDeliveryRequest => (chosen === undefined ? request : { ...request, payWith: null });

/** Why Demo could not answer for a part's restaurant. */
export type AnswerPartFailure =
    | typeof OrderFailure.NotFound
    | typeof PartFailure.PartNotFound
    | typeof PartFailure.PartNotWaiting;

/** A restaurant's answer to its part, as Demo gives it. */
interface IPartAnswer {
    readonly restaurantId: RestaurantId;
    readonly isAccepted: boolean;
}

/** Why a delivery placed with its arrangements could not be. */
export type PlaceArrangedDeliveryFailure = PlaceDeliveryFailure | HandoverChoiceFailure;

/** How the Checkout fake places a delivery: for a slot or not, and the cash due. */
export interface IDeliveryPlacing {
    /** Its arrangements. */
    readonly arrangements: OrderArrangements;
    /** What the driver collects, as the bill says: nothing on a card order. */
    readonly cashDue: Money;
    /**
     * How its restaurants and shops are found: Ubigo's store at the warehouse serving it
     * (U204); the sample data's when not given.
     */
    readonly samples?: SampleLookup;
}

/** A delivery the Checkout fake places, under the ID it paid for. */
interface IChosenDelivery extends IDeliveryPlacing {
    readonly orderId: OrderId;
}

/**
 * What the fake keeps with a delivery placed from checkout (FND-87, FND-89): its arrangements,
 * after its handover choices are checked, and which of its lines, counted across its parts in
 * order, are 18+.
 */
function deliveryExtras(
    chosen: IChosenDelivery,
    priced: readonly IPricedOrder[],
): Result<IStoredOrderExtras, HandoverChoiceFailure> {
    const offsets = priced.map((_, index) =>
        priced.slice(0, index).reduce((sum, part) => sum + part.lines.size, 0),
    );
    const ageRestrictedLines = priced.flatMap((part, index) =>
        ageRestrictedLinesOf(part.lines, part.sample.menu).map((line) =>
            toCount(line + (offsets[index] ?? 0)),
        ),
    );
    const checked = checkHandoverChoices(
        chosen.arrangements,
        chosen.cashDue,
        ageRestrictedLines.length > 0,
    );
    if (!checked.isOk) {
        return checked;
    }
    const extras: IStoredOrderExtras = {
        ...NO_EXTRAS,
        arrangements: chosen.arrangements,
        handover: Object.freeze({ ageRestrictedLines, isIdCheckFailing: false }),
    };
    const frozen = Object.freeze(extras);
    return succeed(frozen);
}

/**
 * How additions to a placed order are paid, as the order is (FND-100, U158, U163): the Checkout
 * fake, which keeps each order's bill.
 */
export interface IAddOnPayments {
    /**
     * Pays for an addition to an order, as the delivery with it added is priced, then has `add`
     * make it; if it cannot be made, the payment is given back. A refused payment makes nothing.
     * Ubigo products it brings are reserved first, and go back if it is not made (U161).
     */
    payAndAdd<TCode extends FailureCode>(
        order: IStoredOrder,
        added: IStoredDelivery,
        request: IAddToDeliveryRequest,
        add: () => Promise<Result<IStoredOrder, TCode>>,
    ): Promise<Result<IStoredOrder, TCode | AddOnPaymentFailure | WarehouseStopFailure>>;
}

/** A change that, once worked out, is written with the order, or why it is refused. */
type Revision<TCode extends AddToDeliveryFailure | CancelPartFailure | AnswerPartFailure> = Result<
    IOrderToStore | null,
    TCode
>;

/**
 * The fake of deliveries from several restaurants (docs/design/modules/orders.md,
 * docs/design/integrations/fake-backend.md#combined-deliveries). A delivery is an order in the
 * Orders fake's `orders` store, whose own timeline its status and notifications follow, and its
 * parts and route are kept beside it in the `delivery-parts` store. Each part's status is worked
 * out from those stored times and the clock, as an order's is. A single-restaurant order has no
 * record of its own until something is added to it: its one part is read from the order.
 */
export class FakeDeliveryPartsApi extends DeliveryPartsApi {
    private readonly store: FakeStore<IPersistedDelivery>;
    private readonly extras: FakeStore<IPersistedOrderExtras>;
    private addOnPayments: IAddOnPayments | undefined;

    constructor(
        private readonly orders: FakeOrdersApi,
        private readonly backend: IndexedDbFakeBackendData,
        private readonly clock: Clock,
        private readonly random: RandomSource,
        private readonly routes: RoutePlanner,
        private readonly groups: OrderGroups,
    ) {
        super();
        this.store = backend.store(DELIVERY_PARTS_STORE);
        this.extras = backend.store(ORDER_EXTRAS_STORE);
    }

    /**
     * Has additions to placed orders paid as the orders are (FND-100, U158): the Checkout fake
     * calls it as it starts, keeping every order's bill. Without it, additions are not paid.
     */
    payAddOnsWith(payments: IAddOnPayments): void {
        this.addOnPayments = payments;
    }

    async placeDelivery(
        request: IPlaceDeliveryRequest,
    ): Promise<Result<IDeliveryParts, PlaceDeliveryFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const customerId = await this.orders.currentCustomer();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const placed = await this.orders.addOrder((number) =>
            this.buildingWithRoom(customerId, request, number),
        );
        if (!placed.isOk) {
            return placed;
        }
        const stored = placed.value ?? (await this.placedWith(customerId, request.idempotencyKey));
        const order = required(stored, 'the delivery placed');
        const parts = await this.partsOf(order);
        return succeed(parts);
    }

    /**
     * Places a delivery for a customer under an ID chosen beforehand, as `placeDelivery` does but
     * without the "fail the next call" switch: for the Checkout fake, which pays for the delivery
     * before it is made. Its arrangements say whether it is for a slot and how it is handed over,
     * and the cash due is what the driver collects as the bill says (FND-73, FND-87, FND-89).
     */
    async placeDeliveryAs(
        orderId: OrderId,
        customerId: CustomerId,
        request: IPlaceDeliveryRequest,
        placing: IDeliveryPlacing,
    ): Promise<Result<IDeliveryParts, PlaceArrangedDeliveryFailure>> {
        const chosen: IChosenDelivery = { orderId, ...placing };
        const placed = await this.orders.addOrder((number) =>
            this.buildingWithRoom(customerId, request, number, chosen),
        );
        if (!placed.isOk) {
            return placed;
        }
        const stored = placed.value ?? (await this.placedWith(customerId, request.idempotencyKey));
        const order = required(stored, 'the delivery placed');
        const parts = await this.partsOf(order);
        return succeed(parts);
    }

    async getDeliveryParts(orderId: OrderId): Promise<Result<IDeliveryParts, ReadOrderFailure>> {
        const found = await this.orders.customerOrder(orderId);
        if (!found.isOk) {
            return found;
        }
        const parts = await this.partsOf(found.value);
        return succeed(parts);
    }

    async getGroupOrderProgress(
        groupOrderId: GroupOrderId,
    ): Promise<Result<IGroupOrderProgress, FollowGroupOrderFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const customerId = await this.orders.currentCustomer();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const placed = await this.groups.placedOrderFor(customerId, groupOrderId);
        if (!placed.isOk) {
            return placed;
        }
        const stored = await this.orders.storedOrder(placed.value);
        if (stored === undefined) {
            return fail(OrderFailure.NotFound);
        }
        const delivery = await this.partsOf(stored);
        const snapshot = snapshotAt(stored, delivery.asOf);
        const progress: IGroupOrderProgress = {
            groupOrderId,
            orderId: delivery.orderId,
            status: snapshot.version.status(),
            estimatedDeliveryAt: delivery.estimatedDeliveryAt,
            parts: delivery.parts,
            asOf: delivery.asOf,
        };
        const frozen = Object.freeze(progress);
        return succeed(frozen);
    }

    async cancelPart(
        orderId: OrderId,
        restaurantId: RestaurantId,
    ): Promise<Result<IDeliveryParts, CancelPartFailure>> {
        const found = await this.orders.customerOrder(orderId);
        if (!found.isOk) {
            return found;
        }
        const revised = await this.orders.reviseOrder(orderId, (stored, now) =>
            this.cancelling(stored, restaurantId, now),
        );
        if (!revised.isOk) {
            return revised;
        }
        const parts = await this.partsOf(revised.value);
        return succeed(parts);
    }

    /**
     * Demo's hook, standing for a restaurant answering at once: accepts or declines a part still
     * waiting for its answer, as "the kitchen is too busy" when declined, and plans the route
     * again. It needs no session and leaves "fail the next call" alone; it is refused when the
     * order or the part is not found, or the part has answered already.
     */
    async answerPartNow(
        orderId: OrderId,
        restaurantId: RestaurantId,
        isAccepted: boolean,
    ): Promise<Result<IDeliveryParts, AnswerPartFailure>> {
        const revised = await this.orders.reviseOrder(orderId, (stored, now) =>
            this.answering(stored, { restaurantId, isAccepted }, now),
        );
        if (!revised.isOk) {
            return revised;
        }
        const parts = await this.partsOf(revised.value);
        return succeed(parts);
    }

    async quoteAddOn(
        orderId: OrderId,
        request: IAddOnRequest,
    ): Promise<Result<IAddOnQuote, AddOnFailure>> {
        const found = await this.orders.customerOrder(orderId);
        if (!found.isOk) {
            return found;
        }
        const now = this.clock.now();
        const adding = await this.addingOn(found.value, request, now);
        return adding.isOk ? succeed(adding.value.quote) : adding;
    }

    /**
     * Adds another restaurant's items as the port says, paid as the order is when the Checkout
     * fake pays for additions (FND-100, U158, U163): the addition is worked out, paid, then made,
     * and the payment is given back if it cannot be made; a refused payment adds nothing.
     */
    async addToDelivery(
        orderId: OrderId,
        request: IAddToDeliveryRequest,
    ): Promise<Result<IDeliveryParts, AddToDeliveryFailure>> {
        const found = await this.orders.customerOrder(orderId);
        if (!found.isOk) {
            return found;
        }
        const now = this.clock.now();
        const preview = await this.addedDelivery(found.value, request, now);
        if (!preview.isOk) {
            return preview;
        }
        const add = (): Promise<Result<IStoredOrder, AddToDeliveryFailure>> =>
            this.orders.reviseOrder(orderId, (stored, at) => this.adding(stored, request, at));
        const payments = this.addOnPayments;
        const revised =
            preview.value === null || payments === undefined
                ? await add()
                : await payments.payAndAdd(found.value, preview.value, request, add);
        if (!revised.isOk) {
            return revised;
        }
        const parts = await this.partsOf(revised.value);
        return succeed(parts);
    }

    /**
     * An order's parts and route as the fake keeps them: its own record for a delivery of several
     * parts, or its one part read from the order. What the Tracking fake follows the driver by.
     */
    async deliveryOf(stored: IStoredOrder): Promise<IStoredDelivery> {
        const { order } = stored;
        const persisted = await this.store.get(order.id);
        if (persisted !== undefined) {
            return storedDeliveryOf(persisted);
        }
        const driverStart = this.routes.driverStart(order.id, stored.restaurantPosition);
        return deliveryOfOrder(stored, driverStart);
    }

    /**
     * An order of parts of its own with its sold-out outcome, for the sold-out fake (FND-77,
     * U175, U194): the part holding a line the customer cancelled from its prompt, if any,
     * cancelled on its own as theirs; each part emptied by sold-out items cancelled as the
     * restaurant's doing, or no longer once a substitute is approved after all; the route
     * planned again through the parts still going ahead, and the order's timeline worked out from
     * them. Undefined for an order with no parts of its own, whose one part is the order.
     */
    async soldOutRevision(
        stored: IStoredOrder,
        extras: IStoredOrderExtras,
        cancelledLine: number | null,
        now: Instant,
    ): Promise<IOrderToStore | undefined> {
        const persisted = await this.store.get(stored.order.id);
        if (persisted === undefined) {
            return undefined;
        }
        const delivery = storedDeliveryOf(persisted);
        const fromPrompt =
            cancelledLine === null
                ? undefined
                : withPartCancelledFromPrompt(delivery, cancelledLine, now);
        const cancelled = fromPrompt ?? delivery;
        const outcome = withSoldOutParts(cancelled, extras) ?? cancelled;
        if (outcome === delivery) {
            return { stored, alongside: [] };
        }
        return this.replanned(stored, outcome, now);
    }

    /** Whether an order has parts and a route of its own, rather than its one restaurant's. */
    async hasOwnRoute(orderId: OrderId): Promise<boolean> {
        const persisted = await this.store.get(orderId);
        return persisted !== undefined;
    }

    private async partsOf(stored: IStoredOrder): Promise<IDeliveryParts> {
        const delivery = await this.deliveryOf(stored);
        const now = this.clock.now();
        return deliveryPartsAt(delivery, stored.timeline, now);
    }

    /** The customer's order placed with an idempotency key, or undefined for none. */
    private async placedWith(
        customerId: CustomerId,
        key: IdempotencyKey,
    ): Promise<IStoredOrder | undefined> {
        const orders = this.backend.store(ORDERS_STORE);
        const all = await orders.getAll();
        const found = all.find(
            (persisted) => persisted.idempotencyKey === key && persisted.customerId === customerId,
        );
        return found === undefined ? undefined : storedOrderOf(found);
    }

    /**
     * A new delivery built as `building` does, once the customer has room for it: as soon as
     * possible only with fewer than five orders in progress, for a slot always (FND-64, U152,
     * U210). A delivery placed already under its key is found whatever the count.
     */
    private async buildingWithRoom(
        customerId: CustomerId,
        request: IPlaceDeliveryRequest,
        number: OrderNumber,
        chosen?: IChosenDelivery,
    ): Promise<Result<IOrderToStore | null, PlaceArrangedDeliveryFailure>> {
        const placed = await this.placedWith(customerId, request.idempotencyKey);
        const arrangements = chosen?.arrangements ?? OrderArrangements.standard;
        const hasRoom = await this.orders.hasRoomFor(customerId, arrangements);
        if (placed === undefined && !hasRoom) {
            return fail(OrderFailure.TooManyInProgress);
        }
        return this.building(customerId, request, number, chosen);
    }

    private async building(
        customerId: CustomerId,
        request: IPlaceDeliveryRequest,
        number: OrderNumber,
        chosen?: IChosenDelivery,
    ): Promise<Result<IOrderToStore | null, PlaceArrangedDeliveryFailure>> {
        const placed = await this.placedWith(customerId, request.idempotencyKey);
        if (placed !== undefined) {
            return succeed(null);
        }
        const now = this.clock.now();
        const slot = slotOf(chosen);
        const priced = pricedParts(request, slot?.start ?? now, chosen?.samples);
        if (!priced.isOk) {
            return priced;
        }
        const orderId: OrderId = chosen?.orderId ?? this.random.newId('OrderId');
        const first = required(priced.value[0], "a delivery's first part");
        const driverStart = this.routes.driverStart(orderId, first.sample.restaurant.position);
        const made = newDelivery({
            orderId,
            number,
            customerId,
            request: requestToMake(request, chosen),
            priced: priced.value,
            driverStart,
            now,
        });
        if (!made.isOk) {
            return made;
        }
        const toStore = await this.plannedToStore(made.value, request, slot, now);
        return chosen === undefined
            ? succeed(toStore)
            : this.withExtras(toStore, chosen, priced.value);
    }

    /**
     * A new delivery with its route planned, as soon as possible or, for a slot, moved so it
     * arrives as the slot starts (U195), ready to write.
     */
    private async plannedToStore(
        made: INewDelivery,
        request: IPlaceDeliveryRequest,
        slot: TimeSlot | null,
        now: Instant,
    ): Promise<IOrderToStore> {
        const { delivery, order } = made;
        const address = request.deliveryAddress.position;
        const plan = await this.planRoute(delivery, address, now);
        const asSoonAsPossible: IStoredDelivery = { ...delivery, plan };
        const scheduled =
            slot === null ? undefined : scheduleDelivery(asSoonAsPossible, slot, now);
        const planned = scheduled?.delivery ?? asSoonAsPossible;
        const answerAt = scheduled?.answerAt ?? order.timeline.answerAt;
        const base = { ...order.timeline, answerAt };
        const timeline = deliveryTimelineOf(planned, base);
        return this.toStore({ ...order, timeline }, planned);
    }

    /** A delivery placed from checkout, written with its arrangements and 18+ lines. */
    private withExtras(
        toStore: IOrderToStore,
        chosen: IChosenDelivery,
        priced: readonly IPricedOrder[],
    ): Result<IOrderToStore, PlaceArrangedDeliveryFailure> {
        const extras = deliveryExtras(chosen, priced);
        if (!extras.isOk) {
            return extras;
        }
        const record = persistedOrderExtras(chosen.orderId, extras.value);
        const alongside = [...toStore.alongside, this.extras.putting(record)];
        return succeed({ ...toStore, alongside });
    }

    private async cancelling(
        stored: IStoredOrder,
        restaurantId: RestaurantId,
        now: Instant,
    ): Promise<Revision<CancelPartFailure>> {
        const delivery = await this.deliveryOf(stored);
        const part = partFrom(delivery, restaurantId);
        if (part === undefined) {
            return fail(PartFailure.PartNotFound);
        }
        const status = partStatusAt(part, delivery, stored.timeline, now);
        if (status !== PartStatus.Waiting) {
            return fail(PartFailure.CannotCancelPart);
        }
        const cancelled = { ...part, cancelledAt: now, cancelledBy: CancelledBy.Customer };
        const parts = delivery.parts.map((each) => (each === part ? cancelled : each));
        const changed: IStoredDelivery = { ...delivery, parts };
        const replanned = await this.replanned(stored, changed, now);
        return succeed(replanned);
    }

    private async answering(
        stored: IStoredOrder,
        answer: IPartAnswer,
        now: Instant,
    ): Promise<Revision<AnswerPartFailure>> {
        const delivery = await this.deliveryOf(stored);
        const part = partFrom(delivery, answer.restaurantId);
        if (part === undefined) {
            return fail(PartFailure.PartNotFound);
        }
        const status = partStatusAt(part, delivery, stored.timeline, now);
        if (status !== PartStatus.Waiting) {
            return fail(PartFailure.PartNotWaiting);
        }
        const declineReason = answer.isAccepted ? null : DeclineReason.KitchenBusy;
        const parts = delivery.parts.map((each) =>
            each === part ? { ...each, answerAt: now, declineReason } : each,
        );
        const answerAt = earlierOf(stored.timeline.answerAt, now);
        const timeline = { ...stored.timeline, answerAt };
        const changed: IStoredDelivery = { ...delivery, parts };
        const replanned = await this.replanned({ ...stored, timeline }, changed, now);
        return succeed(replanned);
    }

    private async adding(
        stored: IStoredOrder,
        request: IAddToDeliveryRequest,
        now: Instant,
    ): Promise<Revision<AddToDeliveryFailure>> {
        const added = await this.addedDelivery(stored, request, now);
        if (!added.isOk || added.value === null) {
            return added.isOk ? succeed(null) : added;
        }
        const updated = added.value;
        const timeline = deliveryTimelineOf(updated, stored.timeline);
        const toStore = this.toStore({ ...stored, timeline }, updated);
        return succeed(toStore);
    }

    /**
     * A delivery with another restaurant's part added at a moment, as `addToDelivery` would make
     * it, or null when the addition was made already under its idempotency key.
     */
    private async addedDelivery(
        stored: IStoredOrder,
        request: IAddToDeliveryRequest,
        now: Instant,
    ): Promise<Result<IStoredDelivery | null, AddToDeliveryFailure>> {
        const delivery = await this.deliveryOf(stored);
        if (delivery.addOnKeys.includes(request.idempotencyKey)) {
            return succeed(null);
        }
        const adding = await this.addingOn(stored, request, now);
        if (!adding.isOk) {
            return adding;
        }
        const { quote, added } = adding.value;
        const confirmed = request.confirmedArrivalAt;
        const isConfirmed = confirmed !== null && !quote.estimatedDeliveryAt.isAfter(confirmed);
        if (quote.shouldConfirm && !isConfirmed) {
            return fail(PartFailure.LaterArrivalNotConfirmed);
        }
        const keys = [...added.addOnKeys, request.idempotencyKey];
        const updated: IStoredDelivery = Object.freeze({ ...added, addOnKeys: keys });
        return succeed(updated);
    }

    /**
     * Another restaurant's part added to a delivery being prepared, before the driver picks up
     * the first restaurant's food (FND-55, FND-60): the limits of FND-57 from the placed order's
     * restaurant, the restaurant's own checks, and the route planned again. The customer is
     * quoted the arrival with the part on the route, as its restaurant has not answered yet.
     */
    private async addingOn(
        stored: IStoredOrder,
        request: IAddOnRequest,
        now: Instant,
    ): Promise<Result<IAddedPart, AddOnFailure>> {
        const delivery = await this.deliveryOf(stored);
        const firstStop = delivery.plan.stops[0];
        const isOpenToAdd =
            statusAt(stored.timeline, now) === OrderStatus.Preparing &&
            firstStop !== undefined &&
            now.isBefore(firstStop.pickUpAt);
        if (!isOpenToAdd) {
            return fail(PartFailure.CannotAddOn);
        }
        const sample = sampleRestaurant(request.restaurantId);
        if (sample === undefined) {
            return fail(OrderFailure.RestaurantNotFound);
        }
        const isRepeated = partFrom(delivery, request.restaurantId) !== undefined;
        const ahead = partsAheadAt(delivery, stored.timeline, now);
        const added = restaurantStopOf(sample);
        const stops = [...ahead.map(partStopOf), added];
        const limits = checkDeliveryStops(stored.restaurantPosition, stops);
        if (isRepeated || !limits.isOk) {
            return limits.isOk ? fail(PartFailure.RestaurantRepeated) : limits;
        }
        const addOn = addOnOf(sample, request, stored.order.deliveryAddress, now);
        if (!addOn.isOk) {
            return addOn;
        }
        const address = stored.order.deliveryAddress.position;
        const plan = (parts: readonly IStoredPart[]): Promise<IDeliveryPlan> =>
            this.planRoute({ ...delivery, parts }, address, now);
        const { part, asQuoted } = addOn.value;
        const quotedPlan = await plan([...delivery.parts, asQuoted]);
        const actualPlan = part === asQuoted ? quotedPlan : await plan([...delivery.parts, part]);
        const parts = [...delivery.parts, part];
        const withPart: IStoredDelivery = { ...delivery, parts, plan: actualPlan };
        const currentDeliveryAt = stored.timeline.deliveredAt;
        const prices = pricesOfParts([...ahead, asQuoted]);
        const quote: IAddOnQuote = Object.freeze({
            part: part.part,
            prices,
            estimatedDeliveryAt: quotedPlan.deliveredAt,
            currentDeliveryAt,
            shouldConfirm: needsConfirming(currentDeliveryAt, quotedPlan.deliveredAt),
        });
        return succeed({ quote, added: withPart });
    }

    private async replanned(
        stored: IStoredOrder,
        changed: IStoredDelivery,
        now: Instant,
    ): Promise<IOrderToStore> {
        const address = stored.order.deliveryAddress.position;
        const plan = await this.planRoute(changed, address, now);
        const updated: IStoredDelivery = { ...changed, plan };
        const timeline = deliveryTimelineOf(updated, stored.timeline);
        return this.toStore({ ...stored, timeline }, updated);
    }

    private toStore(stored: IStoredOrder, delivery: IStoredDelivery): IOrderToStore {
        const record = persistedDelivery(delivery);
        const put = this.store.putting(record);
        return { stored, alongside: [put] };
    }

    /**
     * The route planned again at a moment through the parts going ahead: the stops under way
     * stay as they are, and the rest are visited in the order that makes the route shortest to
     * the address (FND-56, FND-100), each restaurant timed so its food is ready as the driver
     * arrives.
     */
    private async planRoute(
        delivery: IStoredDelivery,
        address: GeoPoint,
        now: Instant,
    ): Promise<IDeliveryPlan> {
        const ahead = delivery.parts.filter(isPlannedAhead);
        const aheadIds = ahead.map((stored) => stored.part.restaurantId);
        const underWay = stopsUnderWay(delivery.plan, now).filter((stop) =>
            aheadIds.includes(stop.restaurantId),
        );
        const underWayIds = underWay.map((stop) => stop.restaurantId);
        const rest = ahead.filter((stored) => !underWayIds.includes(stored.part.restaurantId));
        const setOff = setOffAfter(delivery, underWay);
        const positions = rest.map((stored) => stored.part.position);
        const rides = await this.rideTimes([setOff.position, ...positions, address]);
        const ride = (from: number, to: number): Duration => required(rides[from]?.[to], 'a ride');
        const visits = shortestVisitOrder(rest.length, ride);
        const toTime = visits.map((index) => {
            const stored = required(rest[index - 1], 'a stop to visit');
            return stopToTime(stored, delivery.plan, now);
        });
        const path = [0, ...visits, rest.length + 1];
        const legs = path.slice(1).map((to, index) => ride(path[index] ?? 0, to));
        const timed = timeStops(setOff.at, toTime, legs);
        return Object.freeze({
            driverAssignedAt: delivery.plan.driverAssignedAt,
            stops: Object.freeze([...underWay, ...timed.stops]),
            deliveredAt: timed.deliveredAt,
        });
    }

    /** The ride times between every two of some positions, by their indexes. */
    private async rideTimes(
        positions: readonly GeoPoint[],
    ): Promise<readonly (readonly Duration[])[]> {
        const rows = positions.map((from) => {
            const rides = positions.map((to) => this.routes.rideTime(from, to));
            return Promise.all(rides);
        });
        return Promise.all(rows);
    }
}
