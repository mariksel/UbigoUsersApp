import type { IDeliveredOrder } from '../../domain/promotions/delivered-order';
import type { Promotion } from '../../domain/promotions/promotion';
import { BenefitKind } from '../../domain/promotions/promotion-benefit';
import { addStamp } from '../../domain/promotions/stamp-card';
import { toCount } from '../../domain/system/math/math';
import { required } from '../../domain/system/validation/required';
import type { IPersistedStampCard } from './persisted-stamp-card';
import { STAMP_CARD_SCHEMA_VERSION } from './persisted-stamp-card';

/** A stamp card to stamp for a delivered order, as it is stored now, if at all. */
export interface IStampRequest {
    /** The stamp card's promotion. */
    readonly card: Promotion;
    /** The delivered order. */
    readonly order: IDeliveredOrder;
    /** The customer's card as stored; undefined before their first stamp. */
    readonly current: IPersistedStampCard | undefined;
}

/** A card after a stamp, and whether the stamp earned the reward. */
export interface IStampedCard {
    /** The card to store. */
    readonly record: IPersistedStampCard;
    /** Whether this stamp completed the card. */
    readonly isRewardEarned: boolean;
}

/**
 * The fake backend's rule for a stamp (FND-65, FND-100): a delivered order from the restaurant
 * adds one stamp, once per order; the Nth stamp earns the reward and starts the card again, and a
 * free dish earned is kept on the card. Stamps do not expire.
 */
export function stampedCard({ card, order, current }: IStampRequest): IStampedCard {
    const record: IPersistedStampCard = current ?? {
        schemaVersion: STAMP_CARD_SCHEMA_VERSION,
        customerId: order.customerId,
        promotionId: card.id,
        stamps: 0,
        freeDishesEarned: 0,
        stampedOrderIds: [],
    };
    if (record.stampedOrderIds.includes(order.orderId)) {
        return { record, isRewardEarned: false };
    }
    const stamps = toCount(record.stamps);
    const needed = required(card.stampsNeeded, 'the stamps a stamp card needs');
    const stamped = addStamp(stamps, needed);
    const isFreeDish = stamped.isRewardEarned && card.benefit.kind === BenefitKind.FreeDish;
    return {
        record: {
            ...record,
            stamps: stamped.stamps,
            freeDishesEarned: record.freeDishesEarned + (isFreeDish ? 1 : 0),
            stampedOrderIds: [...record.stampedOrderIds, order.orderId],
        },
        isRewardEarned: stamped.isRewardEarned,
    };
}
