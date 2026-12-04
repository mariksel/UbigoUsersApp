import type { FieldsOf } from '../system/classes/fields-of';

/**
 * What a restaurant's current promotions come to, as its badges and the list filters read them
 * (FND-72, FND-83): whether it has offers, free delivery, or member-only deals. Promotions works
 * it out and the backend returns it with the restaurant, so the "free delivery", "has offers"
 * and "member deals" filters give the answer the quote would give. Restaurants never reads
 * promotions itself.
 */
export class OfferSummary {
    /** No current promotion at all. */
    static readonly none = new OfferSummary(false, false, false);

    /** A summary from its fields. */
    static create(fields: FieldsOf<OfferSummary>): OfferSummary {
        const { hasOffers, hasFreeDelivery, hasMemberDeals } = fields;
        return new OfferSummary(hasOffers, hasFreeDelivery, hasMemberDeals);
    }

    declare private readonly brand: never;

    private constructor(
        /** Whether a deal or campaign applies to it now, as "has offers" filters (FND-83). */
        readonly hasOffers: boolean,
        /** Whether a promotion makes its delivery free now, as "free delivery" filters. */
        readonly hasFreeDelivery: boolean,
        /** Whether it has a member-only deal now (FND-78), as "member deals" filters. */
        readonly hasMemberDeals: boolean,
    ) {
        Object.freeze(this);
    }
}
