import { List } from 'immutable';

import type { CustomerId } from '../../domain/account/customer-id';
import type { FreeDishClaimFailure } from '../../domain/promotions/free-dish-reward';
import type { StampRewardId } from '../../domain/promotions/stamp-reward-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { IPriceDiscount } from '../../domain/orders/pricing/price-discount';
import { itemDealShares } from '../../domain/promotions/item-deal-shares';
import { promotionPlaceOf } from '../../domain/promotions/promotion-place';
import type { PromotionFailure } from '../../domain/promotions/promotion-failure';
import type { IPromotionDiscount, IStackPart } from '../../domain/promotions/promotion-stack';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import { sumMoney } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import type { Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';
import { required } from '../../domain/system/validation/required';
import type { FakePromotionsApi } from '../promotions/fake-promotions-api';
import type { IOrderToPromote } from '../promotions/order-promotion-rules';
import type { IFreeDishToAdd, IOrderPromotionsRequest, IPromotedPart } from './order-promotions';
import { OrderPromotions } from './order-promotions';

/** What each dish of a part comes to, all its lines of it together. */
function dishTotalsOf(part: IPromotedPart): ReadonlyMap<MenuItemId, Money> {
    const allIds = part.lines.map((line) => line.menuItemId);
    const ids = [...new Set(allIds)];
    const entries = ids.map((id): [MenuItemId, Money] => {
        const prices = part.lines
            .filter((line) => line.menuItemId === id)
            .map((line) => line.linePrice());
        return [id, sumMoney(prices)];
    });
    return new Map(entries);
}

/** The price of one of each dish of a part, before options, from its first line. */
function dishPricesOf(part: IPromotedPart): ReadonlyMap<MenuItemId, Money> {
    const entries = part.lines
        .reverse()
        .map((line): [MenuItemId, Money] => [line.menuItemId, line.price])
        .toArray();
    return new Map(entries);
}

/** A part as the promotions stack reads it: its place, its food, and its dishes. */
function stackPartOf(part: IPromotedPart): IStackPart {
    const { restaurant, lines } = part;
    const prices = lines.map((line) => line.linePrice());
    return {
        place: promotionPlaceOf(restaurant),
        foodTotal: sumMoney(prices),
        dishTotals: dishTotalsOf(part),
        dishPrices: dishPricesOf(part),
    };
}

/** An order as the Promotions fake prices it. */
export function orderToPromote(request: IOrderPromotionsRequest): IOrderToPromote {
    const fee = request.deliveryFee;
    return {
        customerId: request.customerId,
        parts: request.parts.map(stackPartOf),
        deliveryBase: fee.baseCharged(),
        deliverySurcharges: fee.surchargesTotal(),
        promoCode: request.promoCode,
        freeDishReward: request.freeDishReward,
        isMember: request.isMember,
        isNewCustomer: request.earlierOrderCount === 0,
        at: request.at,
    };
}

/**
 * The Orders fake's promotions, served by the Promotions fake as the backend: the discounts an
 * order gets, counting and giving back its code's use, claiming and giving back a free-dish
 * stamp reward, and what it earns once delivered, with no session and no "fail the next call".
 */
export class PromotionsOrderPromotions extends OrderPromotions {
    constructor(private readonly promotions: FakePromotionsApi) {
        super();
    }

    async discountsFor(
        request: IOrderPromotionsRequest,
        placedOrderId: OrderId | null,
    ): Promise<Result<readonly IPriceDiscount[], PromotionFailure>> {
        const order = orderToPromote(request);
        const stack = await this.promotions.promotionsForOrder(order, placedOrderId);
        if (!stack.isOk) {
            return stack;
        }
        const discounts = stack.value.discounts.map((discount): IPriceDiscount => ({
            promotionId: discount.promotion.id,
            name: discount.promotion.title,
            promoCode: discount.promotion.code === null ? null : request.promoCode,
            target: discount.target,
            amount: discount.amount,
        }));
        const asArray = discounts.toArray();
        return succeed(asArray);
    }

    async itemDealsOnLines(
        request: IOrderPromotionsRequest,
        placedOrderId: OrderId | null,
    ): Promise<readonly (readonly Money[])[]> {
        const order = orderToPromote({ ...request, promoCode: null });
        const stack = await this.promotions.promotionsForOrder(order, placedOrderId);
        const parts = request.parts.map((part, index) => ({
            place: required(order.parts[index], "a part's place").place,
            lines: part.lines.toArray().map((line) => ({
                menuItemId: line.menuItemId,
                price: line.linePrice(),
            })),
        }));
        const discounts = stack.isOk ? stack.value.discounts : List<IPromotionDiscount>();
        return itemDealShares(parts, discounts);
    }

    redeem(
        request: IOrderPromotionsRequest,
        orderId: OrderId,
        idempotencyKey: IdempotencyKey,
    ): Promise<Result<null, PromotionFailure>> {
        const order = orderToPromote(request);
        return this.promotions.redeemForOrder(order, orderId, idempotencyKey);
    }

    releaseCode(orderId: OrderId): Promise<void> {
        return this.promotions.releaseCode(orderId);
    }

    async freeDishToClaim(
        customerId: CustomerId,
        rewardId: StampRewardId,
        restaurantIds: readonly RestaurantId[],
        placedOrderId: OrderId | null,
    ): Promise<Result<IFreeDishToAdd, FreeDishClaimFailure>> {
        const claimed = await this.promotions.freeDishToClaim(
            customerId,
            rewardId,
            restaurantIds,
            placedOrderId,
        );
        if (!claimed.isOk) {
            return claimed;
        }
        const { restaurantId, menuItemId } = claimed.value;
        return succeed({ restaurantId, menuItemId });
    }

    releaseReward(orderId: OrderId): Promise<void> {
        return this.promotions.releaseReward(orderId);
    }

    async recordDelivered(
        request: IOrderPromotionsRequest,
        orderId: OrderId,
        foodAfterPromotions: Money,
    ): Promise<void> {
        const restaurantIds = request.parts.map((part) => part.restaurant.id);
        await this.promotions.recordDelivered({
            orderId,
            customerId: request.customerId,
            restaurantIds,
        });
        const order = orderToPromote(request);
        const food = foodAfterPromotions > 0 ? foodAfterPromotions : toMoney(0);
        await this.promotions.grantEarnedCredits(order, food);
    }
}
