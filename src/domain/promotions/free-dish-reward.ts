import type { CustomerId } from '../account/customer-id';
import type { MenuItemId } from '../restaurants/menu-item-id';
import type { OrderId } from '../system/ids/order-id';
import type { RestaurantId } from '../system/ids/restaurant-id';
import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';
import { PromotionFailure } from './promotion-failure';
import type { PromotionId } from './promotion-id';
import type { StampRewardId } from './stamp-reward-id';

/** How many days a free-dish reward can be claimed after it is earned (U189). */
export const FREE_DISH_VALID_DAYS = 30;

const MINUTES_PER_DAY = 1440;

/** How long a free-dish reward can be claimed after it is earned: 30 days (U189). */
export const FREE_DISH_VALIDITY = Duration.ofMinutes(FREE_DISH_VALID_DAYS * MINUTES_PER_DAY);

/**
 * A free dish a customer earned by completing a restaurant's stamp card (FND-65, FND-100, U165,
 * U189): claimed at checkout when ordering from that restaurant, it adds the dish at 0 ALL. It
 * can be claimed for 30 days after it is earned, and is had once; it comes back when the order it
 * was claimed on is declined or cancelled before the restaurant accepts it.
 */
export interface IFreeDishReward {
    /** The reward. */
    readonly id: StampRewardId;
    /** The customer who earned it. */
    readonly customerId: CustomerId;
    /** The stamp card's promotion that rewarded it. */
    readonly promotionId: PromotionId;
    /** The restaurant whose stamp card it is, which the dish is from. */
    readonly restaurantId: RestaurantId;
    /** The dish. */
    readonly menuItemId: MenuItemId;
    /** When the stamp that completed the card was earned. */
    readonly earnedAt: Instant;
    /** The order it was claimed on, or null while it is still to be had. */
    readonly usedByOrderId: OrderId | null;
}

/** Why a free-dish reward cannot be claimed (U189). */
export type FreeDishClaimFailure =
    | typeof PromotionFailure.RewardNotFound
    | typeof PromotionFailure.RewardExpired
    | typeof PromotionFailure.RewardUsed
    | typeof PromotionFailure.RewardWrongRestaurant;

/** A claim of a free-dish reward on an order. */
export interface IFreeDishClaim {
    /** The customer who claims it. */
    readonly customerId: CustomerId;
    /** The restaurants the order is from. */
    readonly restaurantIds: readonly RestaurantId[];
    /** The order it is claimed on, once it is placed; null while it is being priced. */
    readonly orderId: OrderId | null;
    /** When it is claimed. */
    readonly at: Instant;
}

/** When a free-dish reward can no longer be claimed: 30 days after it was earned (U189). */
export const freeDishExpiresAt = (reward: IFreeDishReward): Instant =>
    reward.earnedAt.plus(FREE_DISH_VALIDITY);

/** Whether a reward can still be claimed at a moment: not had, and not expired. */
export function isFreeDishClaimable(reward: IFreeDishReward, at: Instant): boolean {
    const expiresAt = freeDishExpiresAt(reward);
    return reward.usedByOrderId === null && at.isBefore(expiresAt);
}

/**
 * Checks a claim of a free-dish reward (U189): it must be the customer's own, refused as not
 * found when it is not, so another's is never told apart from none; not had on another order;
 * claimed within 30 days of being earned; and on an order from its restaurant. The order it was
 * claimed on keeps it as it is priced again, whatever the time.
 */
export function checkFreeDishClaim(
    reward: IFreeDishReward | undefined,
    claim: IFreeDishClaim,
): Result<IFreeDishReward, FreeDishClaimFailure> {
    if (reward?.customerId !== claim.customerId) {
        return fail(PromotionFailure.RewardNotFound);
    }
    const isOwnOrder = claim.orderId !== null && reward.usedByOrderId === claim.orderId;
    if (!isOwnOrder && reward.usedByOrderId !== null) {
        return fail(PromotionFailure.RewardUsed);
    }
    const expiresAt = freeDishExpiresAt(reward);
    if (!isOwnOrder && !claim.at.isBefore(expiresAt)) {
        return fail(PromotionFailure.RewardExpired);
    }
    if (!claim.restaurantIds.includes(reward.restaurantId)) {
        return fail(PromotionFailure.RewardWrongRestaurant);
    }
    return succeed(reward);
}
