import type { List } from 'immutable';

import type { IPromoCodeUse } from '../../domain/promotions/promo-code-use';
import type { CodeConditionFailure } from '../../domain/promotions/promo-code-check';
import type { Promotion } from '../../domain/promotions/promotion';
import type { PromotionFailure } from '../../domain/promotions/promotion-failure';
import type { IPromotionOrder } from '../../domain/promotions/promotion-order';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { AccountFailure } from '../account/account-failure';
import type { ICustomerPromotions } from './customer-promotions';
import type { ICheckCodeRequest, IRedeemCodeRequest } from './promo-code-request';

/** Why the signed-in customer's promotions could not be read. */
export type ReadPromotionsFailure = typeof AccountFailure.SessionEnded | NetworkFailure;

/** Why a promo code does not apply: unknown, or the condition that stops it (FND-71). */
export type CheckCodeFailure =
    ReadPromotionsFailure | typeof PromotionFailure.CodeUnknown | CodeConditionFailure;

/** Why a promo code could not be saved to the wallet: no code has that text. */
export type SaveCodeFailure = ReadPromotionsFailure | typeof PromotionFailure.CodeUnknown;

/** Why a promo code could not be used on an order being placed. */
export type RedeemCodeFailure = CheckCodeFailure | typeof PromotionFailure.OneCodePerOrder;

/**
 * The backend's promotions (docs/design/modules/promotions.md): the deals and campaigns running
 * now, for badges, banners and the Offers page; the signed-in customer's codes and stamp cards;
 * the automatic promotions an order gets; and checking and using a promo code (FND-65 to FND-72).
 * The fake is `FakePromotionsApi`; the HTTP adapter comes in I04.
 */
export abstract class PromotionsApi {
    /**
     * Every promotion running now that is shown to customers: the deals, campaigns and stamp
     * cards, member-only deals included, but not promo codes (FND-72).
     */
    abstract currentPromotions(): Promise<Result<List<Promotion>, NetworkFailure>>;

    /**
     * The signed-in customer's own codes and stamp cards (FND-72): the codes in their wallet, and
     * those sent to them, while they can still be used.
     */
    abstract customerPromotions(): Promise<Result<ICustomerPromotions, ReadPromotionsFailure>>;

    /**
     * The automatic promotions an order of the signed-in customer gets now, all together
     * (FND-70): those running, within their scope, member-only ones for members (FND-78), the
     * first-order offer for new customers, and those whose minimum food total it reaches. For
     * items added to a placed order, ask with the added restaurant: its deals apply (FND-100).
     */
    abstract automaticPromotions(
        order: IPromotionOrder,
    ): Promise<Result<List<Promotion>, ReadPromotionsFailure>>;

    /** Saves a promo code typed in the wallet to the signed-in customer's wallet (FND-100). */
    abstract saveCode(code: string): Promise<Result<Promotion, SaveCodeFailure>>;

    /**
     * Checks a promo code typed at checkout against an order of the signed-in customer, without
     * using it: the code applies, or the refusal names the condition that stops it (FND-71). A
     * known code reaches the customer's wallet, as typing it at checkout puts it there (FND-100).
     */
    abstract checkCode(request: ICheckCodeRequest): Promise<Result<Promotion, CheckCodeFailure>>;

    /**
     * Uses a promo code on an order as it is placed, after checking it as `checkCode` does; the
     * use counts toward the code's limits. For items added to a placed order, the order's code
     * is checked against the added restaurant and, when its conditions allow, extends to them as
     * the same use (FND-100). An order that carries another code is refused (FND-70). Sending
     * the same idempotency key again gives the same use. When the order is declined or
     * cancelled, the backend gives the use back (FND-100).
     */
    abstract redeemCode(
        request: IRedeemCodeRequest,
    ): Promise<Result<IPromoCodeUse, RedeemCodeFailure>>;
}
