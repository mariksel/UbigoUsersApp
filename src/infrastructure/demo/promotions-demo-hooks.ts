import { AccountFailure } from '../../application-core/account/account-failure';
import { DemoFailure } from '../../application-core/demo/demo-failure';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Promotion } from '../../domain/promotions/promotion';
import type { PromotionId } from '../../domain/promotions/promotion-id';
import { PromotionKind } from '../../domain/promotions/promotion-kind';
import { fail, succeed } from '../../domain/system/results/result';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { FakePromotionsApi } from '../promotions/fake-promotions-api';
import { SAMPLE_PROMOTIONS } from '../promotions/sample-promotions';

/** A sample promotion of some kinds, by its ID, or undefined. */
const promotionOf = (
    promotionId: PromotionId,
    isKind: (promotion: Promotion) => boolean,
): Promotion | undefined =>
    SAMPLE_PROMOTIONS.find((promotion) => promotion.id === promotionId && isKind(promotion));

const isCode = (promotion: Promotion): boolean => promotion.code !== null;
const isStampCard = (promotion: Promotion): boolean =>
    promotion.kind === PromotionKind.LoyaltyStamps;

/**
 * The demo controls' hooks on the Promotions fake (I02-E08-025): Ubigo adds a promo code to the
 * signed-in customer's wallet (FND-100), and a delivered order from a restaurant adds a stamp to
 * its stamp card, as the fake does on delivery. Neither asks the "fail the next call" switch.
 */
export class PromotionsDemoHooks {
    constructor(
        private readonly promotions: FakePromotionsApi,
        private readonly signedIn: FakeSignedInCustomer,
        private readonly random: RandomSource,
    ) {}

    /** The sample promo codes, which can be added to a wallet. */
    promoCodes(): readonly Promotion[] {
        return SAMPLE_PROMOTIONS.filter(isCode).toArray();
    }

    /** The sample stamp cards, which earn a stamp per delivered order. */
    stampCards(): readonly Promotion[] {
        return SAMPLE_PROMOTIONS.filter(isStampCard).toArray();
    }

    /** Ubigo adds a promo code to the signed-in customer's wallet. */
    async addCodeToWallet(promotionId: PromotionId): Promise<DemoOutcome> {
        const customerId = await this.signedIn.customerId();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const isAdded = await this.promotions.addCodeToWallet(customerId, promotionId);
        return isAdded ? succeed(undefined) : fail(DemoFailure.NotInSampleData);
    }

    /**
     * Adds a stamp to the signed-in customer's stamp card, as a delivered order from its
     * restaurant does; the stamp that completes the card earns its reward (FND-100).
     */
    async addStamp(promotionId: PromotionId): Promise<DemoOutcome> {
        const customerId = await this.signedIn.customerId();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const card = promotionOf(promotionId, isStampCard);
        const restaurantIds = card?.scope.restaurants?.toArray();
        if (restaurantIds === undefined) {
            return fail(DemoFailure.NotInSampleData);
        }
        const orderId = this.random.newId('OrderId');
        await this.promotions.recordDelivered({ orderId, customerId, restaurantIds });
        return succeed(undefined);
    }
}
