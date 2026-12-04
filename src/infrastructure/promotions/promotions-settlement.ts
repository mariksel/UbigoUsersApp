import type { IDeliveredOrder } from '../../domain/promotions/delivered-order';
import type { CustomerId } from '../../domain/account/customer-id';
import type { PromotionId } from '../../domain/promotions/promotion-id';
import type { OrderId } from '../../domain/system/ids/order-id';

/**
 * What the backend does with promotions on its own side as orders move on, which no real adapter
 * has, so it is a seam of the fakes that `FakePromotionsApi` serves: the Orders fake gives a
 * code's use back when an order is declined or cancelled, and its free-dish reward when that is
 * before acceptance, and tells of a delivered order, which earns stamps and their rewards
 * (FND-100, U189); support and campaigns add codes to a customer's wallet.
 */
export interface IPromotionsSettlement {
    /** Gives back the use of the code an order carries, if any, as when it is declined. */
    releaseCode(orderId: OrderId): Promise<void>;

    /**
     * Adds a stamp, once per order, to each of the customer's stamp cards for the restaurants a
     * delivered order came from; a completed card grants its reward: credits, or a free dish,
     * earned now and to claim at checkout within 30 days (FND-100, U189).
     */
    recordDelivered(order: IDeliveredOrder): Promise<void>;

    /**
     * Gives back the free-dish reward an order was placed with, as when it is declined or
     * cancelled before its restaurant accepts it (U189).
     */
    releaseReward(orderId: OrderId): Promise<void>;

    /** Adds a promo code to a customer's wallet, as Ubigo does for campaigns and goodwill. */
    addCodeToWallet(customerId: CustomerId, promotionId: PromotionId): Promise<boolean>;
}
