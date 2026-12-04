import type { FieldsOf } from '../system/classes/fields-of';
import type { Count } from '../system/math/math';
import type { Money } from '../system/money/numbers';
import type { Instant } from '../system/time/instant';
import { earlierOf } from '../system/time/instant';
import type { IPromoCodeTerms } from './promo-code-terms';
import { areTermsValid } from './promo-code-terms';
import type { PromotionBenefit } from './promotion-benefit';
import { BenefitKind, isBenefitValid } from './promotion-benefit';
import { PromotionFailure } from './promotion-failure';
import type { PromotionId } from './promotion-id';
import { isAutomaticKind, PromotionKind } from './promotion-kind';
import type { IPromotionOrder } from './promotion-order';
import type { PromotionScope } from './promotion-scope';
import type { TimeOfDayWindow } from './time-of-day-window';

/** Why a promotion's dates rule it out at a moment. */
export type DatesFailure = typeof PromotionFailure.NotStarted | typeof PromotionFailure.Ended;

/** An end after its start, when it has both. */
const hasValidDates = ({ startsAt, endsAt }: FieldsOf<Promotion>): boolean =>
    startsAt === null || endsAt === null || endsAt.isAfter(startsAt);

/** Code terms if, and only if, it is a promo code, which has no time of day (FND-71). */
function hasValidCode({ kind, code, timeOfDay }: FieldsOf<Promotion>): boolean {
    const isCode = kind === PromotionKind.PromoCode;
    if (code === null) {
        return !isCode;
    }
    return isCode && timeOfDay === null && areTermsValid(code);
}

/** A number of stamps above 0 if, and only if, it is a stamp card. */
function hasValidStamps({ kind, stampsNeeded }: FieldsOf<Promotion>): boolean {
    const isStampCard = kind === PromotionKind.LoyaltyStamps;
    return stampsNeeded === null ? !isStampCard : isStampCard && stampsNeeded > 0;
}

/** The rewards a first-order offer may give: free delivery, a percentage off or a fixed amount. */
const FIRST_ORDER_REWARDS: readonly BenefitKind[] = [
    BenefitKind.FreeDelivery,
    BenefitKind.PercentOffFood,
    BenefitKind.AmountOff,
];

/** The rewards a stamp card may give: a free dish or credits (FND-100). */
const STAMP_REWARDS: readonly BenefitKind[] = [BenefitKind.FreeDish, BenefitKind.CreditsReward];

/**
 * A first-order offer and a stamp card give one of the rewards FND-100 names for them; a free
 * dish is a stamp card's reward only.
 */
function hasValidReward({ kind, benefit }: FieldsOf<Promotion>): boolean {
    if (kind === PromotionKind.FirstOrder) {
        return FIRST_ORDER_REWARDS.includes(benefit.kind);
    }
    if (kind === PromotionKind.LoyaltyStamps) {
        return STAMP_REWARDS.includes(benefit.kind);
    }
    return benefit.kind !== BenefitKind.FreeDish;
}

/** A stamp card is set by one restaurant, so its scope is that restaurant (FND-100). */
const isStampCardScoped = ({ kind, scope }: FieldsOf<Promotion>): boolean =>
    kind !== PromotionKind.LoyaltyStamps || scope.restaurants?.size === 1;

/** Whether a promotion's fields hold together, as {@link Promotion.create} describes. */
const isConsistent = (fields: FieldsOf<Promotion>): boolean =>
    fields.title.trim() !== '' &&
    hasValidDates(fields) &&
    hasValidCode(fields) &&
    hasValidStamps(fields) &&
    hasValidReward(fields) &&
    isStampCardScoped(fields) &&
    isBenefitValid(fields.benefit);

/**
 * A promotion of one of the kinds FND-65 approves, with the conditions it carries and what it
 * gives. Its amounts are data, which each promotion sets. A promo code carries its own terms too
 * (FND-71); a loyalty stamp card, how many stamps earn its reward.
 */
export class Promotion {
    /**
     * A promotion from its fields. It needs a title; an end after its start, when it has both; a
     * benefit with an amount above 0 where it has one; code terms if, and only if, it is a promo
     * code, which has no time of day (FND-71); a number of stamps above 0 if, and only if, it is
     * a stamp card, which is for one restaurant and rewards a free dish or credits; and, for a
     * first-order offer, free delivery, a percentage off the food or a fixed amount (FND-100).
     */
    static create(fields: FieldsOf<Promotion>): Promotion {
        if (!isConsistent(fields)) {
            throw new RangeError(`Promotion ${fields.id} does not hold together.`);
        }
        return new Promotion(
            fields.id,
            fields.kind,
            fields.title,
            fields.startsAt,
            fields.endsAt,
            fields.timeOfDay,
            fields.scope,
            fields.isMemberOnly,
            fields.minimumFoodTotal,
            fields.benefit,
            fields.code,
            fields.stampsNeeded,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** Which promotion it is. */
        readonly id: PromotionId,
        /** Its kind. */
        readonly kind: PromotionKind,
        /** Its name, as the customer sees it on badges, banners and the Offers page. */
        readonly title: string,
        /** When it starts; null when it has no start date. */
        readonly startsAt: Instant | null,
        /** When it ends: it no longer applies from this moment; null when it has no end date. */
        readonly endsAt: Instant | null,
        /** The hours of each day it runs, for a campaign by time of day; null for all day. */
        readonly timeOfDay: TimeOfDayWindow | null,
        /** Where it applies. */
        readonly scope: PromotionScope,
        /** Whether only members get it (FND-78). */
        readonly isMemberOnly: boolean,
        /** The food total an order needs at least, as spend X, save Y does; null for none. */
        readonly minimumFoodTotal: Money | null,
        /** What it gives. */
        readonly benefit: PromotionBenefit,
        /** A promo code's own terms; null for every other kind. */
        readonly code: IPromoCodeTerms | null,
        /** How many stamps earn a stamp card's reward; null for every other kind. */
        readonly stampsNeeded: Count | null,
    ) {
        Object.freeze(this);
    }

    /** Why its dates rule it out at a moment: not started, or ended; or undefined. */
    datesFailureAt(moment: Instant): DatesFailure | undefined {
        if (this.startsAt !== null && moment.isBefore(this.startsAt)) {
            return PromotionFailure.NotStarted;
        }
        if (this.endsAt !== null && moment.isAtOrAfter(this.endsAt)) {
            return PromotionFailure.Ended;
        }
        return undefined;
    }

    /** Whether it runs at a moment: within its dates, and its hours of the day if it has some. */
    isRunningAt(moment: Instant): boolean {
        const isInHours = this.timeOfDay === null || this.timeOfDay.includes(moment);
        return this.datesFailureAt(moment) === undefined && isInHours;
    }

    /**
     * The first moment after another at which whether it runs may change: its start, its end, or
     * its hours opening or closing; undefined when nothing after that moment changes it.
     */
    nextChangeAfter(moment: Instant): Instant | undefined {
        const dates = [this.startsAt, this.endsAt].filter(
            (at): at is Instant => at !== null && at.isAfter(moment),
        );
        const isOver = this.endsAt !== null && moment.isAtOrAfter(this.endsAt);
        const hours =
            this.timeOfDay === null || isOver ? [] : [this.timeOfDay.nextChangeAfter(moment)];
        return [...dates, ...hours].reduce<Instant | undefined>(
            (soonest, at) => (soonest === undefined ? at : earlierOf(soonest, at)),
            undefined,
        );
    }

    /** Whether an order reaches its minimum food total, when it has one. */
    isMinimumReached(order: IPromotionOrder): boolean {
        return this.minimumFoodTotal === null || order.foodTotal >= this.minimumFoodTotal;
    }

    /**
     * Whether it applies on its own to an order at a moment (FND-70): an automatic kind,
     * running then, within its scope, for members only if it is member-only (FND-78), with the
     * food total reaching its minimum, and, for the first-order offer, for a new customer.
     */
    fitsAutomatically(order: IPromotionOrder, moment: Instant): boolean {
        const isForCustomer =
            (!this.isMemberOnly || order.isMember) &&
            (this.kind !== PromotionKind.FirstOrder || order.isNewCustomer);
        return (
            isAutomaticKind(this.kind) &&
            this.isRunningAt(moment) &&
            this.scope.includes(order) &&
            isForCustomer &&
            this.isMinimumReached(order)
        );
    }
}
