import type { List } from 'immutable';

import type { Count } from '../system/math/math';
import { toCount } from '../system/math/math';
import type { IFreeDishReward } from './free-dish-reward';
import type { Promotion } from './promotion';

/**
 * A customer's progress on a restaurant's loyalty stamp card: every Nth delivered order from the
 * restaurant earns its reward, and stamps do not expire (FND-65, FND-100). The wallet and the
 * Offers page show it per restaurant (FND-72).
 */
export interface IStampCard {
    /** The stamp card's promotion, with the stamps needed and the reward. */
    readonly promotion: Promotion;
    /** The stamps collected toward the next reward. */
    readonly stamps: Count;
    /** The free dishes earned and not yet had, for a card that rewards a free dish. */
    readonly freeDishesEarned: Count;
    /**
     * Those free dishes, each to claim at checkout within 30 days of being earned, the soonest to
     * expire first (U189); expired ones are left out.
     */
    readonly freeDishes: List<IFreeDishReward>;
}

/** A card's stamps after one more, and whether that stamp earned the reward. */
export interface IStamped {
    /** The stamps toward the next reward: 0 again once the reward is earned. */
    readonly stamps: Count;
    /** Whether this stamp completed the card. */
    readonly isRewardEarned: boolean;
}

/** Adds a stamp to a card that needs some number of them: the Nth earns the reward (FND-65). */
export function addStamp(stamps: Count, stampsNeeded: Count): IStamped {
    const next = stamps + 1;
    const isRewardEarned = next >= stampsNeeded;
    const kept = isRewardEarned ? 0 : next;
    return { stamps: toCount(kept), isRewardEarned };
}
