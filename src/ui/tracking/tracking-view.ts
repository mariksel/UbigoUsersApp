import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import { Route } from '../../domain/maps/route';
import type { Order } from '../../domain/orders/order';
import { OrderStatus } from '../../domain/orders/order-status';
import type { OrderVersion } from '../../domain/orders/order-version';
import type { TrackedOrder } from '../../domain/tracking/tracked-order';
import { toMetres } from '../../domain/system/places/numbers';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { formatTimeOfDay } from '../../domain/system/time/tirane-time';
import type { IMapContent } from '../maps/map-content';
import { orderNumberText, orderSummaryText } from '../orders/order-format';
import type { IStatusStep } from '../system/components/status-stepper/status-steps-view';
import { StepState } from '../system/components/status-stepper/status-steps-view';
import { TEXT } from '../system/text/text';

const WORDS = TEXT.orderScreens.tracking;
const MILLISECONDS_PER_MINUTE = 60_000;

/** The tracking screen as shown (the tracking and tracking-waiting mockups). */
export interface ITrackingView {
    /** `Order UB-4821 · Pizzeria Vesa`. */
    readonly caption: string;
    /** `Waiting for the restaurant`, or `Arriving at 19:52`. */
    readonly title: string;
    /** `In about 12 min · your driver is on the way`. */
    readonly subtitle: string;
    readonly steps: readonly IStatusStep[];
    /** Whether the cancel button shows: while the order waits for the restaurant (FND-16). */
    readonly isCancelShown: boolean;
    /** Whether the notice that it can no longer be cancelled shows: once accepted. */
    readonly isNoticeShown: boolean;
    /** `3 items · 3,400 ALL · cash on delivery`. */
    readonly details: string;
    /** What the map shows; null until the order's tracking is first read. */
    readonly map: IMapContent | null;
    readonly mapLabel: string;
}

/** Where each status puts the order among the five steps; past the last once delivered. */
const STEP_OF: Readonly<Record<OrderStatus, number>> = {
    [OrderStatus.AwaitingAcceptance]: 1,
    [OrderStatus.Preparing]: 2,
    [OrderStatus.OnTheWay]: 3,
    [OrderStatus.Delivered]: 5,
    [OrderStatus.Declined]: 1,
    [OrderStatus.Cancelled]: 1,
    [OrderStatus.ReadyForPickup]: 3,
    [OrderStatus.Collected]: 5,
};

function stateOf(index: number, current: number): StepState {
    if (index < current) {
        return StepState.Done;
    }
    return index === current ? StepState.Current : StepState.Upcoming;
}

/** A moment's time of day, `19:12`; empty when it has not happened. */
function timeOf(instant: Instant | undefined): string {
    return instant === undefined ? '' : formatTimeOfDay(instant);
}

/** The text of a step's time, such as `Picked up 19:38`; empty when it has not happened. */
function detailOf(instant: Instant | undefined, words: (time: string) => string): string {
    const time = timeOf(instant);
    return time === '' ? '' : words(time);
}

function acceptedDetail(version: OrderVersion): string {
    const acceptedAt = version.changedTo(OrderStatus.Preparing);
    const preparation = version.preparationTime;
    const time = timeOf(acceptedAt);
    if (preparation === null) {
        return time;
    }
    const minutes = Math.round(preparation.milliseconds / MILLISECONDS_PER_MINUTE);
    return WORDS.acceptedDetail(time, minutes);
}

/** The second step: waiting for the restaurant to answer, or accepted by it. */
function restaurantStep(order: Order, version: OrderVersion): IStepText {
    const restaurant = order.restaurantName;
    if (version.status() === OrderStatus.AwaitingAcceptance) {
        const sentAt = timeOf(order.placedAt);
        return {
            id: 'restaurant',
            label: WORDS.waitingStep(restaurant),
            detail: WORDS.sent(sentAt),
        };
    }
    const detail = acceptedDetail(version);
    return { id: 'restaurant', label: WORDS.acceptedStep(restaurant), detail };
}

/** The last step: when it was delivered, or when it is expected. */
function deliveredDetail(version: OrderVersion, arrival: Instant | null): string {
    const deliveredAt = version.changedTo(OrderStatus.Delivered);
    if (deliveredAt !== undefined) {
        return timeOf(deliveredAt);
    }
    return arrival === null ? '' : detailOf(arrival, WORDS.expected);
}

/** A step's words, before its state. */
interface IStepText {
    readonly id: string;
    readonly label: string;
    readonly detail: string;
}

/**
 * The five steps of the mockups: placed, the restaurant's answer, preparing, on the way and
 * delivered, each with its time, and the expected arrival on the last.
 */
export function stepsOf(
    order: Order,
    version: OrderVersion,
    arrival: Instant | null,
): readonly IStatusStep[] {
    const current = STEP_OF[version.status()];
    const acceptedAt = version.changedTo(OrderStatus.Preparing);
    const pickedUpAt = version.changedTo(OrderStatus.OnTheWay);
    const steps: readonly IStepText[] = [
        { id: 'placed', label: WORDS.placed, detail: timeOf(order.placedAt) },
        restaurantStep(order, version),
        { id: 'preparing', label: TEXT.orders.status.preparing, detail: timeOf(acceptedAt) },
        {
            id: 'onTheWay',
            label: TEXT.orders.status.onTheWay,
            detail: detailOf(pickedUpAt, WORDS.pickedUp),
        },
        {
            id: 'delivered',
            label: TEXT.orders.status.delivered,
            detail: deliveredDetail(version, arrival),
        },
    ];
    return steps.map((step, index): IStatusStep => ({ ...step, state: stateOf(index, current) }));
}

/** `In about 12 min`, or `Any minute now` once the time has come. */
function inAbout(arrival: Instant, now: Instant): string {
    const remaining = arrival.since(now);
    const minutes = Math.ceil(remaining.milliseconds / MILLISECONDS_PER_MINUTE);
    return minutes > 0 ? WORDS.inAbout(minutes) : WORDS.anyMinute;
}

function subtitleOf(
    snapshot: IOrderSnapshot,
    arrival: Instant | null,
    now: Instant | null,
): string {
    const status = snapshot.version.status();
    const restaurant = snapshot.order.restaurantName;
    if (status === OrderStatus.AwaitingAcceptance) {
        return WORDS.waitingText(restaurant);
    }
    const text =
        status === OrderStatus.OnTheWay ? WORDS.onTheWayText : WORDS.preparingText(restaurant);
    if (arrival === null || now === null) {
        return text;
    }
    const lead = inAbout(arrival, now);
    return WORDS.withTime(lead, text);
}

/** `Waiting for the restaurant` until accepted, then `Arriving at 19:52`. */
function titleOf(version: OrderVersion, arrival: Instant | null): string {
    const status = version.status();
    if (status === OrderStatus.AwaitingAcceptance) {
        return WORDS.waitingTitle;
    }
    const time = arrival === null ? '' : formatTimeOfDay(arrival);
    return time === '' ? TEXT.orders.status[status] : WORDS.arrivingTitle(time);
}

const NOWHERE = toMetres(0);

/** The map's content: the restaurant, the address, and the driver with the way ahead. */
export function mapOf(tracked: TrackedOrder): IMapContent {
    const route = tracked.routeAhead.isEmpty()
        ? null
        : Route.create({ points: tracked.routeAhead, rideTime: Duration.none });
    return {
        focus: tracked.deliveryPosition,
        restaurant: tracked.restaurantPosition,
        home: tracked.deliveryPosition,
        driver: tracked.driverPosition,
        route,
        travelled: NOWHERE,
    };
}

/**
 * The tracking screen of an order in progress (docs/design/modules/tracking.md): its steps from
 * the order, and the driver, the map and the arrival time of day from its tracking, once read.
 */
export function trackingView(
    snapshot: IOrderSnapshot,
    tracked: TrackedOrder | undefined,
): ITrackingView {
    const { order, version } = snapshot;
    const arrival = tracked?.estimatedArrivalAt ?? version.estimatedDeliveryAt;
    const driver = tracked?.driver ?? null;
    const now = tracked?.asOf ?? null;
    const number = orderNumberText(order);
    const summary = orderSummaryText(order);
    const isWaiting = version.canBeCancelled();
    return {
        caption: WORDS.caption(number, order.restaurantName),
        title: titleOf(version, arrival),
        subtitle: subtitleOf(snapshot, arrival, now),
        steps: stepsOf(order, version, arrival),
        isCancelShown: isWaiting,
        isNoticeShown: version.isActive() && !isWaiting,
        details: WORDS.detailsText(summary),
        map: tracked === undefined ? null : mapOf(tracked),
        mapLabel: driver === null ? WORDS.mapLabel : WORDS.mapWithDriver(driver.firstName),
    };
}
