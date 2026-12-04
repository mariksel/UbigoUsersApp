/**
 * The quick filters of a list of restaurants (FND-83). "Free delivery", "has offers" and "member
 * deals" read the restaurant's offer summary, so they give the answer the quote would give; for a
 * member, every place is free through the membership (FND-100).
 */
export const QuickFilter = {
    /** Open now, on the simulated clock. */
    OpenNow: 'openNow',
    /** A promotion makes its delivery free now, or, for a member, the membership does. */
    FreeDelivery: 'freeDelivery',
    /** The fastest end of its delivery-time range is under 30 minutes (FND-100). */
    UnderThirtyMinutes: 'underThirtyMinutes',
    /** It has a current deal or campaign. */
    HasOffers: 'hasOffers',
    /** Its public rating is 4.5 or above. */
    TopRated: 'topRated',
    /** It has a member-only deal now. */
    MemberDeals: 'memberDeals',
} as const;

/** One of the values of {@link QuickFilter}. */
export type QuickFilter = (typeof QuickFilter)[keyof typeof QuickFilter];
