import { toCustomerId } from '../../domain/account/customer-id';
import type { IFreeDishReward } from '../../domain/promotions/free-dish-reward';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { toStampRewardId } from '../../domain/promotions/stamp-reward-id';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { isWellFormedId } from '../../domain/system/ids/branded-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { fromIsoTime, isIsoTime, toIsoTime } from '../system/time/iso-time';

/** The schema version this release writes stamp rewards at. */
export const STAMP_REWARD_SCHEMA_VERSION = 1;

/**
 * A free dish a customer earned with a stamp card, as the fake backend stores it, in the
 * `stamp-rewards` store, keyed by its ID (U189).
 */
export interface IPersistedStampReward extends IPersistedRecord {
    /** The reward, which is the record's key. */
    readonly id: string;
    /** The customer who earned it. */
    readonly customerId: string;
    /** The stamp card's promotion. */
    readonly promotionId: string;
    /** The restaurant whose stamp card it is. */
    readonly restaurantId: string;
    /** The dish. */
    readonly menuItemId: string;
    /** When it was earned, as ISO-8601 UTC. */
    readonly earnedAt: string;
    /** The order it was claimed on, or null while it is still to be had. */
    readonly usedByOrderId: string | null;
}

const isId = (value: unknown): boolean => typeof value === 'string' && isWellFormedId(value);

/** Whether a stored value is a stamp reward of this release's schema version. */
export function isPersistedStampReward(value: unknown): value is IPersistedStampReward {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === STAMP_REWARD_SCHEMA_VERSION &&
        ['id', 'customerId', 'promotionId', 'restaurantId', 'menuItemId'].every((key) =>
            isId(value[key]),
        ) &&
        isIsoTime(value['earnedAt']) &&
        (value['usedByOrderId'] === null || isId(value['usedByOrderId']))
    );
}

/** A free-dish reward as it is stored. */
export function toPersistedStampReward(reward: IFreeDishReward): IPersistedStampReward {
    return {
        schemaVersion: STAMP_REWARD_SCHEMA_VERSION,
        id: reward.id,
        customerId: reward.customerId,
        promotionId: reward.promotionId,
        restaurantId: reward.restaurantId,
        menuItemId: reward.menuItemId,
        earnedAt: toIsoTime(reward.earnedAt),
        usedByOrderId: reward.usedByOrderId,
    };
}

/** A stored free-dish reward as the domain's. */
export function fromPersistedStampReward(record: IPersistedStampReward): IFreeDishReward {
    const reward: IFreeDishReward = {
        id: toStampRewardId(record.id),
        customerId: toCustomerId(record.customerId),
        promotionId: toPromotionId(record.promotionId),
        restaurantId: toRestaurantId(record.restaurantId),
        menuItemId: toMenuItemId(record.menuItemId),
        earnedAt: fromIsoTime(record.earnedAt),
        usedByOrderId: record.usedByOrderId === null ? null : toOrderId(record.usedByOrderId),
    };
    return Object.freeze(reward);
}
