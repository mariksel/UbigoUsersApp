import type { CustomerId } from '../account/customer-id';
import type { Count } from '../system/math/math';
import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import type { Instant } from '../system/time/instant';
import { CodeAudience } from './promo-code-terms';
import type { IPromoCodeTerms } from './promo-code-terms';
import type { Promotion } from './promotion';
import { PromotionFailure } from './promotion-failure';
import type { IPromotionOrder } from './promotion-order';

/** Why a known promo code does not apply to an order: the condition that stops it (FND-71). */
export type CodeConditionFailure =
    | typeof PromotionFailure.NotStarted
    | typeof PromotionFailure.Ended
    | typeof PromotionFailure.UsedUp
    | typeof PromotionFailure.CustomerLimitReached
    | typeof PromotionFailure.BelowMinimum
    | typeof PromotionFailure.WrongRestaurant
    | typeof PromotionFailure.WrongCategory
    | typeof PromotionFailure.WrongCity
    | typeof PromotionFailure.NewCustomersOnly
    | typeof PromotionFailure.NotForCustomer
    | typeof PromotionFailure.MembersOnly;

/** How often a code has been used so far. */
export interface ICodeUseCounts {
    /** By every customer together. */
    readonly total: Count;
    /** By the customer who wants to use it now. */
    readonly byCustomer: Count;
}

/** What a promo code is checked against. */
export interface ICodeCheck {
    /** The order it would apply to. */
    readonly order: IPromotionOrder;
    /** The customer who would use it. */
    readonly customerId: CustomerId;
    /** How often it has been used. */
    readonly uses: ICodeUseCounts;
    /** The moment it would be used. */
    readonly at: Instant;
}

/** One condition: why it stops the code, or undefined when it does not. */
type CodeCondition = (
    promotion: Promotion,
    terms: IPromoCodeTerms,
    check: ICodeCheck,
) => CodeConditionFailure | undefined;

/** Why a code's limits on uses stop it: used up in total, or by this customer; or undefined. */
export function usesFailureOf(
    terms: IPromoCodeTerms,
    uses: ICodeUseCounts,
): typeof PromotionFailure.UsedUp | typeof PromotionFailure.CustomerLimitReached | undefined {
    if (terms.totalUses !== null && uses.total >= terms.totalUses) {
        return PromotionFailure.UsedUp;
    }
    if (terms.usesPerCustomer !== null && uses.byCustomer >= terms.usesPerCustomer) {
        return PromotionFailure.CustomerLimitReached;
    }
    return undefined;
}

/** Whether it is still running: started, and not ended. */
function checkDates(
    promotion: Promotion,
    _terms: IPromoCodeTerms,
    { at }: ICodeCheck,
): CodeConditionFailure | undefined {
    return promotion.datesFailureAt(at);
}

/** Whether uses are left, in total and for this customer. */
function checkUses(
    _promotion: Promotion,
    terms: IPromoCodeTerms,
    { uses }: ICodeCheck,
): CodeConditionFailure | undefined {
    return usesFailureOf(terms, uses);
}

/** Whether the order's food reaches the minimum. */
function checkMinimum(
    promotion: Promotion,
    _terms: IPromoCodeTerms,
    { order }: ICodeCheck,
): CodeConditionFailure | undefined {
    return promotion.isMinimumReached(order) ? undefined : PromotionFailure.BelowMinimum;
}

/** Whether the order is from a restaurant, category and city it applies to. */
function checkScope(
    promotion: Promotion,
    _terms: IPromoCodeTerms,
    { order }: ICodeCheck,
): CodeConditionFailure | undefined {
    return promotion.scope.failureFor(order);
}

/** Whether the customer is one it is for. */
function checkAudience(
    _promotion: Promotion,
    terms: IPromoCodeTerms,
    { order, customerId }: ICodeCheck,
): CodeConditionFailure | undefined {
    if (terms.audience === CodeAudience.NewCustomers && !order.isNewCustomer) {
        return PromotionFailure.NewCustomersOnly;
    }
    if (terms.audience === CodeAudience.SentTo && !terms.sentTo.has(customerId)) {
        return PromotionFailure.NotForCustomer;
    }
    return undefined;
}

/** Whether a member-only code is used by a member. */
function checkMembership(
    promotion: Promotion,
    _terms: IPromoCodeTerms,
    { order }: ICodeCheck,
): CodeConditionFailure | undefined {
    return promotion.isMemberOnly && !order.isMember ? PromotionFailure.MembersOnly : undefined;
}

/** The conditions, in the order FND-71 lists them, then the member-only deals of FND-78. */
const CONDITIONS: readonly CodeCondition[] = [
    checkDates,
    checkUses,
    checkMinimum,
    checkScope,
    checkAudience,
    checkMembership,
];

/**
 * Checks each condition a promo code carries (FND-71): its dates, its uses in total and by this
 * customer, the minimum food total, where it applies, and who can use it; then, for a member-only
 * deal, membership (FND-78). The first condition that stops it is named, in that order. A
 * promotion that is not a promo code is a bug, and throws.
 */
export function checkPromoCode(
    promotion: Promotion,
    check: ICodeCheck,
): Result<Promotion, CodeConditionFailure> {
    const terms = promotion.code;
    if (terms === null) {
        throw new RangeError(`Promotion ${promotion.id} is not a promo code.`);
    }
    const failures = CONDITIONS.map((condition) => condition(promotion, terms, check));
    const failure = failures.find((found) => found !== undefined);
    return failure === undefined ? succeed(promotion) : fail(failure);
}
