import type { List } from 'immutable';

import type { CustomerId } from '../../domain/account/customer-id';
import type { Address } from '../../domain/addresses/address';
import type { OrderLine } from '../../domain/orders/order-line';
import type { DeliveryFee } from '../../domain/orders/pricing/delivery-fee';
import type { IPriceDiscount } from '../../domain/orders/pricing/price-discount';
import type { FreeDishClaimFailure } from '../../domain/promotions/free-dish-reward';
import type { PromotionFailure } from '../../domain/promotions/promotion-failure';
import type { StampRewardId } from '../../domain/promotions/stamp-reward-id';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Restaurant } from '../../domain/restaurants/restaurant';
import type { Count } from '../../domain/system/math/math';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Money } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';

/** One restaurant's or shop's part of an order, as promotions read it. */
export interface IPromotedPart {
    /** The restaurant or shop, or Ubigo's store for its products. */
    readonly restaurant: Restaurant;
    /** Its items at their prices. */
    readonly lines: List<OrderLine>;
}

/** The dish a free-dish reward adds to an order, and the restaurant it is from (U189). */
export interface IFreeDishToAdd {
    /** The restaurant whose stamp card rewarded it. */
    readonly restaurantId: RestaurantId;
    /** The dish, added at 0 ALL. */
    readonly menuItemId: MenuItemId;
}

/** An order as the promotions that might apply to it read it, with what Orders knows of it. */
export interface IOrderPromotionsRequest {
    /** The customer who orders. */
    readonly customerId: CustomerId;
    /** Each part, the first restaurant first: a promotion limited to some comes off theirs. */
    readonly parts: readonly IPromotedPart[];
    /** Its delivery fee before discounts, with its base and surcharges. */
    readonly deliveryFee: DeliveryFee;
    /** Where it is delivered. */
    readonly deliveryAddress: Address;
    /** The one promo code typed at checkout, or null for none (FND-70). */
    readonly promoCode: string | null;
    /**
     * The free-dish stamp reward claimed at checkout, its dish among the items, or null for none
     * (U189). An order already placed gets the reward it was placed with without naming it.
     */
    readonly freeDishReward: StampRewardId | null;
    /** Whether the customer has the member's benefits now (FND-78). */
    readonly isMember: boolean;
    /** How many orders the customer placed before this one, whatever became of them. */
    readonly earlierOrderCount: Count;
    /** When it is priced or placed. */
    readonly at: Instant;
}

/**
 * The promotions as the Orders fake uses them on the backend's side (FND-65, FND-70, FND-71,
 * FND-100): every automatic promotion that applies, plus at most one promo code, whose refusal
 * names the condition that stops it; a free-dish stamp reward claimed, its dish at 0 ALL (U189);
 * when the order is placed, the code's use counted and the reward had; when it is declined or
 * cancelled, the use given back, and the reward before the restaurant accepts it; and when it
 * is delivered, its stamps and cashback.
 * Each discount stays within its price part. It never uses up Demo's "fail the next call". The
 * composition root binds it to the Promotions fake.
 */
export abstract class OrderPromotions {
    /**
     * The discounts an order would get now, as a quote shows them. For an order already placed,
     * such as one being added to or one whose total went down, its own code use does not count
     * against the code.
     */
    abstract discountsFor(
        request: IOrderPromotionsRequest,
        placedOrderId: OrderId | null,
    ): Promise<Result<readonly IPriceDiscount[], PromotionFailure>>;

    /**
     * Counts the promo code's use for an order as it is placed, refused when the code no longer
     * applies; the same idempotency key counts it once. An order without a code counts nothing.
     * A free-dish reward it claims is had by it, refused as `freeDishToClaim` refuses one.
     */
    abstract redeem(
        request: IOrderPromotionsRequest,
        orderId: OrderId,
        idempotencyKey: IdempotencyKey,
    ): Promise<Result<null, PromotionFailure>>;

    /**
     * What the item-level deals (combos, percentages off certain dishes) take off each line of
     * an order, by part and line, so the line's price after the promotions on it is known, as a
     * problem refund needs (FND-100, U201). The code does not change them: item-level deals come
     * first.
     */
    abstract itemDealsOnLines(
        request: IOrderPromotionsRequest,
        placedOrderId: OrderId | null,
    ): Promise<readonly (readonly Money[])[]>;

    /** Gives back the use of the code an order carries, as when it is declined (FND-100, U167). */
    abstract releaseCode(orderId: OrderId): Promise<void>;

    /**
     * The dish a free-dish reward the customer claims at checkout adds, from that restaurant, so
     * it can be among the items (U189): refused when it is not the customer's, has been had on
     * another order, was earned more than 30 days ago, or is from none of the order's
     * restaurants. The order it was claimed on, once placed, may claim it again, as a retry does.
     */
    abstract freeDishToClaim(
        customerId: CustomerId,
        rewardId: StampRewardId,
        restaurantIds: readonly RestaurantId[],
        placedOrderId: OrderId | null,
    ): Promise<Result<IFreeDishToAdd, FreeDishClaimFailure>>;

    /**
     * Gives back the free-dish reward an order was placed with, if any, as when it is declined
     * or cancelled before its restaurant accepts it (U189).
     */
    abstract releaseReward(orderId: OrderId): Promise<void>;

    /**
     * What a delivered order earns: a stamp on each running stamp card of its restaurants, and
     * its cashback as credits (FND-66, FND-100, U165, U168). The Orders fake calls it once.
     */
    abstract recordDelivered(
        request: IOrderPromotionsRequest,
        orderId: OrderId,
        foodAfterPromotions: Money,
    ): Promise<void>;
}
