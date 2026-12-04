import type { Count } from '../../domain/system/math/math';

/**
 * What the fake keeps about an order's handover (FND-87): which of its lines are 18+ items, so
 * the ID check comes, and whether Demo made the check fail.
 */
export interface IHandoverPlan {
    /** The places, from 0, of the order's 18+ lines, whose handover needs the customer's ID. */
    readonly ageRestrictedLines: readonly Count[];
    /** Whether the ID check at handover fails, as Demo can make it, so the 18+ items stay. */
    readonly isIdCheckFailing: boolean;
}

/** The handover of an order with no 18+ items. */
export const NO_ID_CHECK: IHandoverPlan = Object.freeze({
    ageRestrictedLines: Object.freeze([]),
    isIdCheckFailing: false,
});

/**
 * The plan with one line's 18+ mark set as it now stands, as when a substitute the customer
 * accepted takes its place (FND-87, U230): its place added when the line is 18+, taken out
 * when it is not.
 */
export function withLineMark(
    plan: IHandoverPlan,
    place: Count,
    isAgeRestricted: boolean,
): IHandoverPlan {
    const others = plan.ageRestrictedLines.filter((line) => line !== place);
    const marked = isAgeRestricted ? [...others, place] : others;
    const sorted = marked.toSorted((first, second) => first - second);
    const ageRestrictedLines = Object.freeze(sorted);
    return Object.freeze({ ...plan, ageRestrictedLines });
}

/** Whether an order holds 18+ items, so its handover needs the customer's ID. */
export const hasAgeRestrictedItems = (plan: IHandoverPlan): boolean =>
    plan.ageRestrictedLines.length > 0;
