import { CancelledBy } from '../../domain/orders/cancelled-by';
import type { DeclineReason } from '../../domain/orders/decline-reason';
import { OrderStatus } from '../../domain/orders/order-status';
import type { IStatusChange } from '../../domain/orders/status-change';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { earlierOf, laterOf } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import { unreachable } from '../../domain/system/validation/unreachable';
import { OrderFailure } from '../../domain/orders/order-failure';
import type { IPickupTimes } from './pickup-times';

/** The seconds the fake restaurant takes to accept or decline an order. */
export const ANSWER_DELAY_SECONDS = 45;
/** How long the fake restaurant takes to accept or decline an order. */
export const ANSWER_DELAY = Duration.ofSeconds(ANSWER_DELAY_SECONDS);
/** How long after acceptance a driver is assigned. */
export const DRIVER_ASSIGNMENT_DELAY = Duration.ofMinutes(1);

/**
 * The steps of an order's timeline, each at a stored time
 * (docs/design/integrations/fake-backend.md, "Order progression").
 */
export const TimelineStep = {
    /** The restaurant accepts or declines. */
    Answer: 'answer',
    /** A driver is assigned and rides to the restaurant. */
    DriverAssigned: 'driverAssigned',
    /** The driver picks the order up and rides to the address. */
    PickedUp: 'pickedUp',
    /** The ride ends and the order is handed over. */
    Delivered: 'delivered',
    /** A pickup order is ready at the restaurant's counter (FND-74). */
    ReadyForPickup: 'readyForPickup',
    /** The restaurant marks a pickup order collected on handover (FND-100). */
    Collected: 'collected',
} as const;

/** One of the values of {@link TimelineStep}. */
export type TimelineStep = (typeof TimelineStep)[keyof typeof TimelineStep];

/** A step of the timeline and its time. */
export interface ITimelineStep {
    /** Which step it is. */
    readonly step: TimelineStep;
    /** When it comes, or came. */
    readonly at: Instant;
}

/**
 * An order's whole timeline, fixed when it is placed and stored with it. Its status at any moment
 * is worked out from these times and the clock, so nothing runs a timer, and an order goes on
 * progressing while the app is closed.
 */
export interface IOrderTimeline {
    /** When it was placed: it waits for the restaurant from then. */
    readonly placedAt: Instant;
    /** When the restaurant answers. */
    readonly answerAt: Instant;
    /** Why the restaurant declines it, or null when it accepts. */
    readonly declineReason: DeclineReason | null;
    /** How long the restaurant takes to prepare it, from acceptance. */
    readonly preparationTime: Duration;
    /** When a driver is assigned, who starts riding to the restaurant. */
    readonly driverAssignedAt: Instant;
    /** When the driver reaches the restaurant, and waits there if the order is not ready. */
    readonly driverAtRestaurantAt: Instant;
    /** When the driver picks it up: it is ready and the driver is there. */
    readonly pickedUpAt: Instant;
    /** When the driver hands it over at the address. */
    readonly deliveredAt: Instant;
    /** When it was cancelled, or null. */
    readonly cancelledAt: Instant | null;
    /** Who cancelled it, or null. */
    readonly cancelledBy: CancelledBy | null;
    /**
     * A pickup order's own times, or null for a delivery. A pickup order has no driver: its
     * driver's times are all its ready time, so its expected time is when it is ready.
     */
    readonly pickup: IPickupTimes | null;
}

/** What fixes an order's timeline when it is placed. */
export interface ITimelinePlan {
    /** When it is placed. */
    readonly placedAt: Instant;
    /** The restaurant's preparation time. */
    readonly preparationTime: Duration;
    /** The driver's ride from where the driver starts to the restaurant. */
    readonly rideToRestaurant: Duration;
    /** The driver's ride from the restaurant to the address. */
    readonly rideToCustomer: Duration;
    /** Why the restaurant will decline it, or null when it will accept. */
    readonly declineReason: DeclineReason | null;
    /**
     * How long the restaurant takes to answer: 45 seconds when not given; none for Ubigo's
     * products alone, confirmed at once (U204).
     */
    readonly answerDelay?: Duration;
}

/** Fixes an order's timeline from the moment it is placed, the restaurant and the route. */
export function planTimeline(plan: ITimelinePlan): IOrderTimeline {
    const answerAt = plan.placedAt.plus(plan.answerDelay ?? ANSWER_DELAY);
    const readyAt = answerAt.plus(plan.preparationTime);
    const driverAssignedAt = answerAt.plus(DRIVER_ASSIGNMENT_DELAY);
    const driverAtRestaurantAt = driverAssignedAt.plus(plan.rideToRestaurant);
    const pickedUpAt = laterOf(readyAt, driverAtRestaurantAt);
    const deliveredAt = pickedUpAt.plus(plan.rideToCustomer);
    const timeline: IOrderTimeline = {
        placedAt: plan.placedAt,
        answerAt,
        declineReason: plan.declineReason,
        preparationTime: plan.preparationTime,
        driverAssignedAt,
        driverAtRestaurantAt,
        pickedUpAt,
        deliveredAt,
        cancelledAt: null,
        cancelledBy: null,
        pickup: null,
    };
    return Object.freeze(timeline);
}

const isAccepted = (timeline: IOrderTimeline): boolean => timeline.declineReason === null;

/** The steps after an accepting answer: the driver's for a delivery, the counter's for pickup. */
function stepsAfterAcceptance(timeline: IOrderTimeline): readonly ITimelineStep[] {
    const { pickup } = timeline;
    if (pickup === null) {
        return [
            { step: TimelineStep.DriverAssigned, at: timeline.driverAssignedAt },
            { step: TimelineStep.PickedUp, at: timeline.pickedUpAt },
            { step: TimelineStep.Delivered, at: timeline.deliveredAt },
        ];
    }
    const ready: ITimelineStep = { step: TimelineStep.ReadyForPickup, at: pickup.readyAt };
    const { collectedAt } = pickup;
    return collectedAt === null
        ? [ready]
        : [ready, { step: TimelineStep.Collected, at: collectedAt }];
}

/**
 * The timeline's steps that happen, in order: only the answer for a declined order, and none at or
 * after a cancellation.
 */
export function stepsOf(timeline: IOrderTimeline): readonly ITimelineStep[] {
    const answer: ITimelineStep = { step: TimelineStep.Answer, at: timeline.answerAt };
    const all: readonly ITimelineStep[] = isAccepted(timeline)
        ? [answer, ...stepsAfterAcceptance(timeline)]
        : [answer];
    const { cancelledAt } = timeline;
    return cancelledAt === null ? all : all.filter((step) => step.at.isBefore(cancelledAt));
}

/** The status a step changes the order to, or undefined for a step that keeps it. */
function statusAfter(timeline: IOrderTimeline, step: TimelineStep): OrderStatus | undefined {
    switch (step) {
        case TimelineStep.Answer:
            return isAccepted(timeline) ? OrderStatus.Preparing : OrderStatus.Declined;
        case TimelineStep.DriverAssigned:
            return undefined;
        case TimelineStep.PickedUp:
            return OrderStatus.OnTheWay;
        case TimelineStep.Delivered:
            return OrderStatus.Delivered;
        case TimelineStep.ReadyForPickup:
            return OrderStatus.ReadyForPickup;
        case TimelineStep.Collected:
            return OrderStatus.Collected;
        default:
            return unreachable(step);
    }
}

/** Every change of the order's status that has come by a moment, each with its time. */
export function statusChangesAt(timeline: IOrderTimeline, now: Instant): readonly IStatusChange[] {
    const placed: IStatusChange = {
        status: OrderStatus.AwaitingAcceptance,
        at: timeline.placedAt,
    };
    const stepped = stepsOf(timeline)
        .filter((step) => now.isAtOrAfter(step.at))
        .flatMap((step): readonly IStatusChange[] => {
            const status = statusAfter(timeline, step.step);
            return status === undefined ? [] : [{ status, at: step.at }];
        });
    const { cancelledAt } = timeline;
    const cancelled: readonly IStatusChange[] =
        cancelledAt !== null && now.isAtOrAfter(cancelledAt)
            ? [{ status: OrderStatus.Cancelled, at: cancelledAt }]
            : [];
    const changes = [placed, ...stepped, ...cancelled].map((change) => Object.freeze(change));
    return Object.freeze(changes);
}

/** The order's status at a moment: that of the last change that has come. */
export function statusAt(timeline: IOrderTimeline, now: Instant): OrderStatus {
    const changes = statusChangesAt(timeline, now);
    const latest = changes.at(-1);
    const last = required(latest, "an order's first status");
    return last.status;
}

/** The first step still to come after a moment, or undefined when the order has no more. */
export function nextStepOf(timeline: IOrderTimeline, now: Instant): ITimelineStep | undefined {
    return stepsOf(timeline).find((step) => step.at.isAfter(now));
}

/**
 * The next moment after a moment at which the order changes: its next step, or a cancellation
 * still to come, as when removing sold-out items is to leave it empty (U194); undefined for none.
 */
export function nextMomentOf(timeline: IOrderTimeline, now: Instant): Instant | undefined {
    const step = nextStepOf(timeline, now)?.at;
    const { cancelledAt } = timeline;
    const cancelling = cancelledAt?.isAfter(now) === true ? cancelledAt : undefined;
    if (step === undefined || cancelling === undefined) {
        return step ?? cancelling;
    }
    return earlierOf(step, cancelling);
}

/**
 * The order's next step after a moment that changes its status: the next step, passing over a
 * driver's assignment, which has no status of its own. Undefined when no status is to come.
 */
export function nextStatusStepOf(
    timeline: IOrderTimeline,
    now: Instant,
): ITimelineStep | undefined {
    return stepsOf(timeline).find(
        (step) => step.at.isAfter(now) && step.step !== TimelineStep.DriverAssigned,
    );
}

/** Whether a driver has been assigned to the order by a moment, and not taken off it. */
export function hasDriverAt(timeline: IOrderTimeline, now: Instant): boolean {
    return stepsOf(timeline).some(
        (step) => step.step === TimelineStep.DriverAssigned && now.isAtOrAfter(step.at),
    );
}

/** A moment moved for an advance: later steps by the same amount, and none past the new now. */
function shifted(moment: Instant, now: Instant, next: Instant, by: Duration): Instant {
    if (moment.isAtOrAfter(next)) {
        return moment.minus(by);
    }
    return moment.isAfter(now) ? now : moment;
}

/** A pickup order's times moved for an advance; a delivery's stay null. */
function movedPickup(
    pickup: IPickupTimes | null,
    move: (moment: Instant) => Instant,
): IPickupTimes | null {
    if (pickup === null) {
        return null;
    }
    const { collectedAt } = pickup;
    return Object.freeze({
        readyAt: move(pickup.readyAt),
        collectedAt: collectedAt === null ? null : move(collectedAt),
    });
}

/**
 * Moves the order to its next status now, as the Demo control does (FND-47): the next step that
 * changes the status comes now, with every step before it, such as a driver's assignment, and
 * every later step moves by the same amount. A driver still riding to the restaurant when the
 * order is picked up is there at once. An order with no status to come, such as a cancelled one,
 * is refused.
 */
export function advanceTimeline(
    timeline: IOrderTimeline,
    now: Instant,
): Result<IOrderTimeline, typeof OrderFailure.NothingToAdvance> {
    const next = nextStatusStepOf(timeline, now);
    if (next === undefined) {
        return fail(OrderFailure.NothingToAdvance);
    }
    const by = next.at.since(now);
    const move = (moment: Instant): Instant => shifted(moment, now, next.at, by);
    const advanced: IOrderTimeline = {
        ...timeline,
        answerAt: move(timeline.answerAt),
        driverAssignedAt: move(timeline.driverAssignedAt),
        driverAtRestaurantAt: move(timeline.driverAtRestaurantAt),
        pickedUpAt: move(timeline.pickedUpAt),
        deliveredAt: move(timeline.deliveredAt),
        pickup: movedPickup(timeline.pickup, move),
    };
    const frozen = Object.freeze(advanced);
    return succeed(frozen);
}

function cancelledTimeline(
    timeline: IOrderTimeline,
    now: Instant,
    cancelledBy: CancelledBy,
): IOrderTimeline {
    const cancelled: IOrderTimeline = { ...timeline, cancelledAt: now, cancelledBy };
    return Object.freeze(cancelled);
}

/**
 * Cancels the order for the customer, which is allowed only while it waits for the restaurant:
 * before the stored answer time. At or after it, the restaurant has answered first, and the
 * cancel is refused (FND-16).
 */
export function cancelByCustomer(
    timeline: IOrderTimeline,
    now: Instant,
): Result<IOrderTimeline, typeof OrderFailure.CannotCancel> {
    const status = statusAt(timeline, now);
    if (status !== OrderStatus.AwaitingAcceptance) {
        return fail(OrderFailure.CannotCancel);
    }
    const cancelled = cancelledTimeline(timeline, now, CancelledBy.Customer);
    return succeed(cancelled);
}

/** Whether an order is accepted and not yet handed over: prepared, on its way, or ready. */
const isAcceptedAndOpen = (status: OrderStatus): boolean =>
    status === OrderStatus.Preparing ||
    status === OrderStatus.OnTheWay ||
    status === OrderStatus.ReadyForPickup;

/**
 * Cancels an accepted order as support would, while it is prepared, on the way, or ready for
 * pickup: "Cancelled by support". Any other order is refused.
 */
export function cancelBySupport(
    timeline: IOrderTimeline,
    now: Instant,
): Result<IOrderTimeline, typeof OrderFailure.CannotCancel> {
    const status = statusAt(timeline, now);
    if (!isAcceptedAndOpen(status)) {
        return fail(OrderFailure.CannotCancel);
    }
    const cancelled = cancelledTimeline(timeline, now, CancelledBy.Support);
    return succeed(cancelled);
}
