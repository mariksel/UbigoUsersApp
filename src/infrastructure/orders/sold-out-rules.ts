import type { List } from 'immutable';

import { CancelledBy } from '../../domain/orders/cancelled-by';
import { HandoverFailure } from '../../domain/orders/handover-failure';
import type { OrderArrangements } from '../../domain/orders/order-arrangements';
import { OrderFailure } from '../../domain/orders/order-failure';
import type { OrderLine } from '../../domain/orders/order-line';
import { isEndingStatus, OrderStatus } from '../../domain/orders/order-status';
import { SoldOutAnswer } from '../../domain/orders/sold-out-answer';
import { SoldOutFailure } from '../../domain/orders/sold-out-failure';
import { SoldOutPrompt } from '../../domain/orders/sold-out-prompt';
import type { SoldOutPromptId } from '../../domain/orders/sold-out-prompt-id';
import type { Menu } from '../../domain/restaurants/menu';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import type { Count } from '../../domain/system/math/math';
import { sumMoney } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { earlierOf, laterOf } from '../../domain/system/time/instant';
import type { IHandoverPlan } from './handover-plan';
import { withLineMark } from './handover-plan';
import type { IOrderTimeline } from './order-timeline';
import { statusAt } from './order-timeline';
import type { IStoredOrder } from './persisted-order';
import type { IStoredOrderExtras } from './persisted-order-extras';

/** What the restaurant finds sold out: one of the order's lines, and what it suggests instead. */
export interface ISoldOutFinding {
    /** The sold-out line's place in the order, from 0. */
    readonly lineIndex: Count;
    /** The menu item suggested instead, or undefined when the menu has no such item. */
    readonly substitute: MenuItem | undefined;
}

/** Why the restaurant's finding of a sold-out item is refused. */
export type RaiseSoldOutFailure =
    | typeof SoldOutFailure.TooLate
    | typeof SoldOutFailure.LineNotFound
    | typeof OrderFailure.ItemUnavailable
    | typeof HandoverFailure.AgeNotConfirmed;

/**
 * Whether a menu item can be suggested to a customer instead of a sold-out one (FND-77, U230): it
 * can be ordered, and an 18+ item only when the customer confirmed their age, as when ordering.
 */
export const isSuitableSubstitute = (item: MenuItem, arrangements: OrderArrangements): boolean =>
    item.isAvailable && (!item.isAgeRestricted() || arrangements.isAgeConfirmed);

/**
 * The item Demo has the restaurant suggest for a sold-out line (FND-77, U230): the first other
 * item of its menu suitable for the customer, or undefined when there is none.
 */
export function suggestedSubstitute(
    menu: Menu,
    line: OrderLine,
    arrangements: OrderArrangements,
): MenuItem | undefined {
    return menu
        .allItems()
        .find((item) => item.id !== line.menuItemId && isSuitableSubstitute(item, arrangements));
}

/** Why the customer's answer to a sold-out prompt is refused. */
export type AnswerSoldOutFailure =
    | typeof SoldOutFailure.PromptNotFound
    | typeof SoldOutFailure.AlreadyAnswered
    | typeof SoldOutFailure.TooLate;

/** An order after the customer answered a prompt: its extras, and its timeline. */
export interface IAnsweredSoldOut {
    /** Its extras, with the prompt answered. */
    readonly extras: IStoredOrderExtras;
    /** Its timeline, cancelled now when the customer cancels the order. */
    readonly timeline: IOrderTimeline;
}

/** The prompt about one of an order's lines, or undefined when there is none. */
const promptAbout = (extras: IStoredOrderExtras, lineIndex: number): SoldOutPrompt | undefined =>
    extras.soldOutPrompts.find((prompt) => prompt.lineIndex === lineIndex);

/** Whether a line has been removed by a moment: by the customer's answer, or no answer in time. */
function isRemovedAt(extras: IStoredOrderExtras, lineIndex: number, now: Instant): boolean {
    const prompt = promptAbout(extras, lineIndex);
    return prompt?.answerAt(now) === SoldOutAnswer.RemoveItem;
}

/** Checks the line a finding is about: it is in the order, and nothing has been asked about it. */
function checkFoundLine(
    stored: IStoredOrder,
    extras: IStoredOrderExtras,
    lineIndex: number,
): Result<OrderLine, RaiseSoldOutFailure> {
    const line = stored.order.lines.get(lineIndex);
    if (line === undefined || promptAbout(extras, lineIndex) !== undefined) {
        return fail(SoldOutFailure.LineNotFound);
    }
    return succeed(line);
}

/**
 * The restaurant finds one of an order's items sold out and suggests a substitute (FND-77): the
 * order gets a prompt, which the customer has 5 minutes to answer. The restaurant can find it only
 * while it prepares the order, before the driver or the customer collects it. An item already
 * asked about and a substitute not on the menu are refused. Its last item can be found sold out:
 * removing it then cancels the order as the restaurant's doing (U194).
 */
export function raiseSoldOut(
    stored: IStoredOrder,
    extras: IStoredOrderExtras,
    finding: ISoldOutFinding,
    id: SoldOutPromptId,
    now: Instant,
): Result<IStoredOrderExtras, RaiseSoldOutFailure> {
    const status = statusAt(stored.timeline, now);
    if (status !== OrderStatus.Preparing) {
        return fail(SoldOutFailure.TooLate);
    }
    const found = checkFoundLine(stored, extras, finding.lineIndex);
    if (!found.isOk) {
        return found;
    }
    const { substitute } = finding;
    if (substitute?.isAvailable !== true) {
        return fail(OrderFailure.ItemUnavailable);
    }
    if (!isSuitableSubstitute(substitute, extras.arrangements)) {
        return fail(HandoverFailure.AgeNotConfirmed);
    }
    const prompt = SoldOutPrompt.create({
        id,
        orderId: stored.order.id,
        lineIndex: finding.lineIndex,
        substituteItemId: substitute.id,
        substituteName: substitute.name,
        substitutePrice: substitute.price,
        isSubstituteAgeRestricted: substitute.isAgeRestricted(),
        raisedAt: now,
        answer: null,
        answeredAt: null,
    });
    const raised: IStoredOrderExtras = {
        ...extras,
        soldOutPrompts: extras.soldOutPrompts.push(prompt),
    };
    const frozen = Object.freeze(raised);
    return succeed(frozen);
}

/** The order's timeline cancelled now by the customer, from a sold-out prompt (FND-77). */
function cancelledFromPrompt(timeline: IOrderTimeline, now: Instant): IOrderTimeline {
    const cancelled: IOrderTimeline = {
        ...timeline,
        cancelledAt: now,
        cancelledBy: CancelledBy.Customer,
    };
    return Object.freeze(cancelled);
}

/**
 * When removing sold-out items empties some of an order's lines, by their places in the order,
 * as its prompts stand (FND-77, FND-100, U194): every one of them is removed, by the customer's
 * answer, or, for a prompt still open, when its 5 minutes are up, and the moment is when the last
 * of them goes; undefined while any of them stays, as asked about by no prompt, its substitute
 * approved, or cancelled from a prompt, and for no lines at all.
 */
export function linesEmptiedAt(
    extras: IStoredOrderExtras,
    lineIndexes: readonly number[],
): Instant | undefined {
    const removals = lineIndexes.map((index) => {
        const prompt = promptAbout(extras, index);
        if (prompt?.answer === null) {
            return prompt.deadline();
        }
        return prompt?.answer === SoldOutAnswer.RemoveItem ? prompt.answeredAt : null;
    });
    const times = removals.filter((at): at is Instant => at !== null);
    if (times.length === 0 || times.length !== removals.length) {
        return undefined;
    }
    return times.reduce((latest, at) => laterOf(latest, at));
}

/**
 * When removing sold-out items leaves an order empty, as its prompts stand (FND-77, FND-100,
 * U194): every line placed with it is removed, as {@link linesEmptiedAt} says; undefined while
 * any line stays, and for an order with items added since it was placed.
 */
export function soldOutEmptiedAt(
    stored: IStoredOrder,
    extras: IStoredOrderExtras,
    hasAddedItems: boolean,
): Instant | undefined {
    const indexes = stored.order.lines.toArray().map((_, index) => index);
    return hasAddedItems ? undefined : linesEmptiedAt(extras, indexes);
}

/**
 * An order's timeline with its sold-out outcome (FND-100, U194): cancelled as the restaurant's
 * doing, "Cancelled, sold out", at the moment removing sold-out items leaves it empty, which may
 * still be to come while a prompt is open; such a cancellation taken back once a substitute is
 * approved after all. A cancellation by the customer or support stays as it is.
 */
export function withSoldOutOutcome(
    timeline: IOrderTimeline,
    emptiedAt: Instant | undefined,
): IOrderTimeline {
    const { cancelledBy } = timeline;
    if (cancelledBy !== null && cancelledBy !== CancelledBy.SoldOut) {
        return timeline;
    }
    const outcome: IOrderTimeline =
        emptiedAt === undefined
            ? { ...timeline, cancelledAt: null, cancelledBy: null }
            : { ...timeline, cancelledAt: emptiedAt, cancelledBy: CancelledBy.SoldOut };
    return Object.freeze(outcome);
}

/**
 * The customer answers a sold-out prompt within its 5 minutes (FND-77): approve the substitute,
 * remove the item, or cancel the order, which the prompt allows even after the restaurant
 * accepted it. A prompt answered already, or whose time is up, is refused, as is one on an order
 * that has ended.
 */
export function answerSoldOut(
    stored: IStoredOrder,
    extras: IStoredOrderExtras,
    promptId: SoldOutPromptId,
    answer: SoldOutAnswer,
    now: Instant,
): Result<IAnsweredSoldOut, AnswerSoldOutFailure> {
    const index = extras.soldOutPrompts.findIndex((prompt) => prompt.id === promptId);
    const prompt = index < 0 ? undefined : extras.soldOutPrompts.get(index);
    if (prompt === undefined) {
        return fail(SoldOutFailure.PromptNotFound);
    }
    if (!prompt.isOpenAt(now)) {
        return fail(SoldOutFailure.AlreadyAnswered);
    }
    const status = statusAt(stored.timeline, now);
    if (isEndingStatus(status)) {
        return fail(SoldOutFailure.TooLate);
    }
    const answered = prompt.answered(answer, now);
    const soldOutPrompts = extras.soldOutPrompts.set(index, answered);
    const isCancelled = answer === SoldOutAnswer.CancelOrder;
    const isApproved = answer === SoldOutAnswer.ApproveSubstitute;
    const handover = isApproved
        ? withLineMark(extras.handover, prompt.lineIndex, prompt.isSubstituteAgeRestricted)
        : extras.handover;
    const result: IAnsweredSoldOut = {
        extras: Object.freeze({ ...extras, soldOutPrompts, handover }),
        timeline: isCancelled ? cancelledFromPrompt(stored.timeline, now) : stored.timeline,
    };
    const frozen = Object.freeze(result);
    return succeed(frozen);
}

/** A line as it stands at a moment: replaced by its substitute once the customer approved it. */
function lineAt(
    extras: IStoredOrderExtras,
    line: OrderLine,
    index: number,
    now: Instant,
): OrderLine {
    const prompt = promptAbout(extras, index);
    const isSubstituted = prompt?.answerAt(now) === SoldOutAnswer.ApproveSubstitute;
    return prompt !== undefined && isSubstituted ? prompt.substituteLineFor(line) : line;
}

/** The plan with a line's 18+ mark as it was placed, its substitute taken back (U230). */
function withPlacedMark(plan: IHandoverPlan, stored: IStoredOrder, place: Count): IHandoverPlan {
    const line = stored.order.lines.get(place);
    return withLineMark(plan, place, line?.isAgeRestricted === true);
}

/** Whether a prompt's approved substitute costs more than the line it replaces. */
function isDearerApproval(stored: IStoredOrder, prompt: SoldOutPrompt): boolean {
    const line = stored.order.lines.get(prompt.lineIndex);
    if (line === undefined || prompt.answer !== SoldOutAnswer.ApproveSubstitute) {
        return false;
    }
    const substitute = prompt.substituteLineFor(line);
    return substitute.linePrice() > line.linePrice();
}

/**
 * An order's extras with each dearer substitute approved since a moment taken back, its item
 * removed instead, as when the card refuses the extra it costs (FND-100, U211); undefined when
 * there is none to take back.
 */
export function refusedSubstitutesRemoved(
    stored: IStoredOrder,
    extras: IStoredOrderExtras,
    since: Instant,
): IStoredOrderExtras | undefined {
    const isRefused = (prompt: SoldOutPrompt): boolean =>
        isDearerApproval(stored, prompt) && prompt.answeredAt?.isAtOrAfter(since) === true;
    if (!extras.soldOutPrompts.some(isRefused)) {
        return undefined;
    }
    const soldOutPrompts = extras.soldOutPrompts.map((prompt) =>
        isRefused(prompt) && prompt.answeredAt !== null
            ? prompt.answered(SoldOutAnswer.RemoveItem, prompt.answeredAt)
            : prompt,
    );
    const handover = extras.soldOutPrompts
        .filter(isRefused)
        .reduce((plan, prompt) => withPlacedMark(plan, stored, prompt.lineIndex), extras.handover);
    return Object.freeze({ ...extras, soldOutPrompts, handover });
}

/**
 * One of the order's lines as it stands at a moment (FND-77, FND-100): its approved substitute,
 * or undefined once removed, by the customer's answer or no answer in 5 minutes.
 */
export const lineNowAt = (
    extras: IStoredOrderExtras,
    line: OrderLine,
    index: number,
    now: Instant,
): OrderLine | undefined =>
    isRemovedAt(extras, index, now) ? undefined : lineAt(extras, line, index, now);

/**
 * The order's lines at a moment, in its own order (FND-77, FND-100): an approved substitute
 * replaces its line at its own menu price, and a line removed, by the customer's answer or no
 * answer in 5 minutes, is left out.
 */
export function remainingLinesAt(
    stored: IStoredOrder,
    extras: IStoredOrderExtras,
    now: Instant,
): List<OrderLine> {
    const lines = stored.order.lines.map((line, index) =>
        isRemovedAt(extras, index, now) ? undefined : lineAt(extras, line, index, now),
    );
    return lines.filter((line): line is OrderLine => line !== undefined);
}

/**
 * The items' subtotal at a moment, with approved substitutes at their prices and without the
 * lines removed as sold out (FND-77, FND-100).
 */
export function remainingSubtotalAt(
    stored: IStoredOrder,
    extras: IStoredOrderExtras,
    now: Instant,
): Money {
    const lines = remainingLinesAt(stored, extras, now);
    const prices = lines.map((line) => line.linePrice());
    return sumMoney(prices);
}

/** When the soonest open prompt's 5 minutes are up, or undefined when none is open. */
export function nextSoldOutDeadline(
    extras: IStoredOrderExtras,
    now: Instant,
): Instant | undefined {
    return extras.soldOutPrompts
        .filter((prompt) => prompt.isOpenAt(now))
        .map((prompt) => prompt.deadline())
        .reduce<Instant | undefined>(
            (soonest, deadline) =>
                soonest === undefined ? deadline : earlierOf(soonest, deadline),
            undefined,
        );
}
