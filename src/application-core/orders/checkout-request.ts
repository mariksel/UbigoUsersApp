import type { Address } from '../../domain/addresses/address';
import type { GroupOrderId } from '../../domain/group-orders/group-order-id';
import type { OrderArrangements } from '../../domain/orders/order-arrangements';
import type { PaymentChoice } from '../../domain/orders/pricing/payment-choice';
import type { TipChoice } from '../../domain/orders/pricing/tip-choice';
import type { StampRewardId } from '../../domain/promotions/stamp-reward-id';
import type { OptionId } from '../../domain/restaurants/option-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { Money } from '../../domain/system/money/numbers';
import type { IDeliveryPartRequest } from './delivery-request';

/**
 * What checkout asks the backend to price with every price part (REQ-CHK-3): the items of one
 * restaurant or of up to three close together (FND-55), to an address, with the arrangements,
 * promo code, tip and credits the customer chose.
 */
export interface ICheckoutQuoteRequest {
    /** Each restaurant's or shop's items, the cart's first restaurant first; one at least. */
    readonly parts: readonly IDeliveryPartRequest[];
    /** Where it is to be delivered. */
    readonly deliveryAddress: Address;
    /**
     * Delivery or pickup, as soon as possible or in a slot, leave at the door and the
     * confirmation of age (FND-73, FND-74, FND-87, FND-89); not given, a delivery as soon as
     * possible, handed over.
     */
    readonly arrangements?: OrderArrangements;
    /** The one promo code typed at checkout, or null for none (FND-70). */
    readonly promoCode: string | null;
    /** The tip for the driver (FND-80); none for pickup (FND-100). */
    readonly tip: TipChoice;
    /** The credits to use; nothing when "Use credits" is off (FND-67). */
    readonly creditsToUse: Money;
    /**
     * A free-dish stamp reward of the customer's to claim, with the options chosen for its dish
     * (U189, U214): the dish is added to the part of its restaurant, its price before options
     * free and any option that costs extra paid, and the reward is had once the order is placed.
     * Refused when it is not the customer's, has been had, was earned more than 30 days ago, or
     * the order is not from its restaurant; the options are checked as any line's are. Not
     * given, or null, claims none.
     */
    readonly freeDishReward?: IFreeDishClaimRequest | null;
}

/** A free-dish stamp reward claimed at checkout, with the options chosen for its dish. */
export interface IFreeDishClaimRequest {
    /** The reward. */
    readonly rewardId: StampRewardId;
    /** The options chosen for its dish, its required choices among them; none for a plain one. */
    readonly optionIds: readonly OptionId[];
}

/** What placing an order from checkout sends: the quote's request, the note, and the payment. */
export interface IPlaceCheckoutRequest extends ICheckoutQuoteRequest {
    /** The cart's note for the restaurant; empty for none. */
    readonly noteForRestaurant: string;
    /** A saved card, or cash on delivery or at the counter, with the amount to pay (FND-79). */
    readonly payment: PaymentChoice;
    /** A new GUID for each order, kept for its retries: one order, one charge, one spend (O-3). */
    readonly idempotencyKey: IdempotencyKey;
    /**
     * The host's group order this places, so its link stops working (FND-75, FND-100); null for
     * an order of the customer's own cart.
     */
    readonly groupOrderId?: GroupOrderId | null;
}
