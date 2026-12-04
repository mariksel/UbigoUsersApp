import type { List } from 'immutable';

import type { IPlaceOffer } from '../restaurants/place-offer';
import type { Instant } from '../system/time/instant';
import type { Promotion } from './promotion';
import { BenefitKind } from './promotion-benefit';
import { isAutomaticKind, PromotionKind } from './promotion-kind';
import type { IPromotionPlace } from './promotion-order';

/**
 * The offers at a restaurant at a moment, as its listing reads them (FND-72, FND-83): one for
 * each promotion running then whose scope takes in the restaurant and that applies on its own,
 * with who gets it and whether it makes the delivery free. Restaurants keeps them and sums them
 * up for each customer; Promotions feeds them. Promo codes are not shown: the customer types
 * them; nor are stamp cards, which reward orders rather than price one.
 */
export function placeOffersOf(
    promotions: List<Promotion>,
    place: IPromotionPlace,
    moment: Instant,
): readonly IPlaceOffer[] {
    return promotions
        .filter(
            (promotion) =>
                isAutomaticKind(promotion.kind) &&
                promotion.isRunningAt(moment) &&
                promotion.scope.includes(place),
        )
        .map((promotion): IPlaceOffer => {
            const offer: IPlaceOffer = {
                isMemberOnly: promotion.isMemberOnly,
                isNewCustomersOnly: promotion.kind === PromotionKind.FirstOrder,
                isFreeDelivery: promotion.benefit.kind === BenefitKind.FreeDelivery,
            };
            return Object.freeze(offer);
        })
        .toArray();
}
