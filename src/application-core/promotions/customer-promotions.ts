import type { List } from 'immutable';

import type { IStampCard } from '../../domain/promotions/stamp-card';
import type { Promotion } from '../../domain/promotions/promotion';

/**
 * The signed-in customer's own promotions, as the Offers page and the wallet show them (FND-72):
 * the promo codes sent to them that they can still use, and their loyalty stamp cards per
 * restaurant.
 */
export interface ICustomerPromotions {
    /** The promo codes sent to the customer, running now, that they have not used up. */
    readonly codes: List<Promotion>;
    /** The customer's stamp cards, one per restaurant's stamp card promotion running now. */
    readonly stampCards: List<IStampCard>;
}
