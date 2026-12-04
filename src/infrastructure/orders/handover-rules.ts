import { List } from 'immutable';

import type { HandoverChoiceFailure } from '../../domain/orders/handover-failure';
import { HandoverFailure } from '../../domain/orders/handover-failure';
import { IdCheck } from '../../domain/orders/id-check';
import type { OrderArrangements } from '../../domain/orders/order-arrangements';
import type { OrderLine } from '../../domain/orders/order-line';
import { isActiveStatus, OrderStatus } from '../../domain/orders/order-status';
import type { Menu } from '../../domain/restaurants/menu';
import type { Count } from '../../domain/system/math/math';
import { toCount } from '../../domain/system/math/math';
import type { Money } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import type { IHandoverPlan } from './handover-plan';
import { hasAgeRestrictedItems } from './handover-plan';
import type { IOrderTimeline } from './order-timeline';
import { statusAt } from './order-timeline';

/** The places, from 0, of an order's lines that are 18+ items on its menu (FND-87). */
export function ageRestrictedLinesOf(lines: List<OrderLine>, menu: Menu): readonly Count[] {
    const places = lines.flatMap((line, index) => {
        const item = menu.item(line.menuItemId);
        return item?.isAgeRestricted() === true ? [toCount(index)] : [];
    });
    const array = places.toArray();
    return Object.freeze(array);
}

/**
 * Checks the customer's handover choices when an order is placed: an order with 18+ items needs
 * the customer's confirmation of being 18 or over (FND-87), and "leave at the door" is refused
 * when it holds 18+ items or cash is to be collected (FND-89, FND-100).
 */
export function checkHandoverChoices(
    arrangements: OrderArrangements,
    cashDue: Money,
    hasAgeRestricted: boolean,
): Result<OrderArrangements, HandoverChoiceFailure> {
    if (hasAgeRestricted && !arrangements.isAgeConfirmed) {
        return fail(HandoverFailure.AgeNotConfirmed);
    }
    if (arrangements.isLeftAtDoor && hasAgeRestricted) {
        return fail(HandoverFailure.LeaveAtDoorAgeRestricted);
    }
    if (arrangements.isLeftAtDoor && cashDue > 0) {
        return fail(HandoverFailure.LeaveAtDoorWithCash);
    }
    return succeed(arrangements);
}

/** Whether an order has been handed over by a moment: delivered, or collected for pickup. */
const isHandedOver = (status: OrderStatus): boolean =>
    status === OrderStatus.Delivered || status === OrderStatus.Collected;

/**
 * Where an order's ID check is at a moment (FND-87): none for an order with no 18+ items, or one
 * that ended without a handover; to come while it is in progress; and at handover, passed, or
 * failed when Demo made it fail, so the 18+ items were not handed over.
 */
export function idCheckAt(plan: IHandoverPlan, timeline: IOrderTimeline, now: Instant): IdCheck {
    if (!hasAgeRestrictedItems(plan)) {
        return IdCheck.NotNeeded;
    }
    const status = statusAt(timeline, now);
    if (isHandedOver(status)) {
        return plan.isIdCheckFailing ? IdCheck.Failed : IdCheck.Passed;
    }
    return isActiveStatus(status) ? IdCheck.Pending : IdCheck.NotNeeded;
}

/**
 * Demo's "make the ID check fail": the customer will show no ID at handover, so the 18+ items are
 * not handed over (FND-87). Only an order with 18+ items, still in progress, has a check to fail.
 */
export function failIdCheck(
    plan: IHandoverPlan,
    timeline: IOrderTimeline,
    now: Instant,
): Result<IHandoverPlan, typeof HandoverFailure.NoIdCheck> {
    const status = statusAt(timeline, now);
    if (!hasAgeRestrictedItems(plan) || !isActiveStatus(status)) {
        return fail(HandoverFailure.NoIdCheck);
    }
    const failing: IHandoverPlan = { ...plan, isIdCheckFailing: true };
    const frozen = Object.freeze(failing);
    return succeed(frozen);
}

/**
 * The 18+ lines taken off an order at a moment because its ID check failed at handover (FND-87,
 * FND-100): refunded on a card order, not collected on a cash order, and taken back by the
 * driver. None before handover, or when the check passed. The lines are the order's own, each as
 * it stands, an approved substitute in its place (U230), and undefined once removed.
 */
export function withheldLinesAt(
    plan: IHandoverPlan,
    lines: List<OrderLine | undefined>,
    timeline: IOrderTimeline,
    now: Instant,
): List<OrderLine> {
    const check = idCheckAt(plan, timeline, now);
    if (check !== IdCheck.Failed) {
        return List<OrderLine>();
    }
    const withheld = lines.filter((line, index): line is OrderLine => {
        const place = toCount(index);
        return line !== undefined && plan.ageRestrictedLines.includes(place);
    });
    return withheld;
}
