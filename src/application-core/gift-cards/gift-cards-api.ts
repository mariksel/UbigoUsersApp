import type { List } from 'immutable';

import type { GiftCard } from '../../domain/gift-cards/gift-card';
import type { GiftCardFailure } from '../../domain/gift-cards/gift-card-failure';
import type { GiftCardRedemption } from '../../domain/gift-cards/gift-card-redemption';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { AccountFailure } from '../account/account-failure';
import type { ChargeFailure } from '../payments/card-payments-api';
import type { IBoughtGiftCard } from './bought-gift-card';
import type { IBuyGiftCardRequest } from './buy-gift-card-request';
import type { IRedeemGiftCardRequest } from './redeem-gift-card-request';

/** Why a gift card could not be bought. Nothing is charged, and no card made, when it fails. */
export type BuyGiftCardFailure = ChargeFailure;

/** Why a gift card's code could not be redeemed. No credits are added when it fails. */
export type RedeemGiftCardFailure =
    | typeof AccountFailure.SessionEnded
    | NetworkFailure
    | typeof GiftCardFailure.CodeNotFound
    | typeof GiftCardFailure.AlreadyRedeemed
    | typeof GiftCardFailure.Expired;

/** Why the gift cards the customer bought could not be read. */
export type ReadBoughtGiftCardsFailure = typeof AccountFailure.SessionEnded | NetworkFailure;

/**
 * The backend's gift cards (docs/design/modules/gift-cards.md): buy one by card in a fixed
 * amount, getting its code to share; list the cards bought and whether each is redeemed; and
 * redeem a code in the wallet, once, by anyone, within 12 months of its purchase, which adds its
 * amount as credits expiring 12 months after the redemption (FND-93, FND-68, FND-100). The fake
 * is `FakeGiftCardsApi`; the HTTP adapter comes in I04.
 */
export abstract class GiftCardsApi {
    /**
     * Buys a gift card for the signed-in customer to give, charging their saved card. Buying
     * again with the same idempotency key gives the card already bought, and charges nothing more.
     */
    abstract buy(request: IBuyGiftCardRequest): Promise<Result<GiftCard, BuyGiftCardFailure>>;

    /** The gift cards the signed-in customer bought, newest first, with where each stands. */
    abstract boughtGiftCards(): Promise<Result<List<IBoughtGiftCard>, ReadBoughtGiftCardsFailure>>;

    /**
     * Redeems a code for the signed-in customer, the buyer included, adding its amount to their
     * credits once; a code not redeemed within 12 months of its purchase has expired. Redeeming
     * again with the same idempotency key gives the redemption already made.
     */
    abstract redeem(
        request: IRedeemGiftCardRequest,
    ): Promise<Result<GiftCardRedemption, RedeemGiftCardFailure>>;
}
