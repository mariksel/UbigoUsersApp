import { OfferSummary } from './offer-summary';

/**
 * One current promotion at a place, as its listing reads it (FND-72, FND-83): who gets it, and
 * whether it makes the delivery free. Promotions works it out and the backend keeps it with the
 * place, so the listing can give each customer the summary their quote would give them.
 */
export interface IPlaceOffer {
    /** Whether only members get it (FND-78). */
    readonly isMemberOnly: boolean;
    /** Whether only new customers get it, as the first-order offer (FND-65). */
    readonly isNewCustomersOnly: boolean;
    /** Whether it makes the delivery free. */
    readonly isFreeDelivery: boolean;
}

/** The customer a place's offers are summed up for: a member or not, new or not. */
export interface IOfferCustomer {
    /** Whether the customer has the member's benefits now (FND-78). */
    readonly isMember: boolean;
    /** Whether the customer has never ordered, for the first-order offer. */
    readonly isNewCustomer: boolean;
}

/** Whether a customer gets an offer, membership aside: a new customer for a first-order offer. */
const isForCustomerApartFromMembership = (offer: IPlaceOffer, customer: IOfferCustomer): boolean =>
    !offer.isNewCustomersOnly || customer.isNewCustomer;

/** Whether a customer gets an offer: a member for a member-only one, and new where it says. */
const isForCustomer = (offer: IPlaceOffer, customer: IOfferCustomer): boolean =>
    (!offer.isMemberOnly || customer.isMember) &&
    isForCustomerApartFromMembership(offer, customer);

/**
 * A place's offer summary for a customer, as their quote would price it (I02-E08-003): "has
 * offers" and "free delivery" count only the offers the customer gets, so a first-order offer
 * counts for a new customer only and a member-only deal for a member only; "member deals" shows
 * the member-only deals the customer would get as a member, so a customer can find them before
 * joining (FND-78, FND-83).
 */
export function offerSummaryFor(
    offers: readonly IPlaceOffer[],
    customer: IOfferCustomer,
): OfferSummary {
    const theirs = offers.filter((offer) => isForCustomer(offer, customer));
    return OfferSummary.create({
        hasOffers: theirs.length > 0,
        hasFreeDelivery: theirs.some((offer) => offer.isFreeDelivery),
        hasMemberDeals: offers.some(
            (offer) => offer.isMemberOnly && isForCustomerApartFromMembership(offer, customer),
        ),
    });
}
