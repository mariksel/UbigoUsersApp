import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject } from '../system/fake-backend/stored-object';

/** The schema version this release writes offer summaries at. */
export const OFFER_SUMMARY_SCHEMA_VERSION = 2;

/** One current promotion at a restaurant, as stored: who gets it, and whether delivery is free. */
export interface IPersistedPlaceOffer {
    /** Whether only members get it. */
    readonly isMemberOnly: boolean;
    /** Whether only new customers get it. */
    readonly isNewCustomersOnly: boolean;
    /** Whether it makes the delivery free. */
    readonly isFreeDelivery: boolean;
}

/**
 * A restaurant's current offers as the fake backend stores them, in the `offer-summaries`
 * store, which the Promotions fake fills; the Restaurants fake sums them up for each customer
 * (docs/design/integrations/fake-backend.md#promotions). Version 2 keeps the offers, so the
 * summary can follow the customer (I02-E08-003); version 1 kept one summary for everyone.
 */
export interface IPersistedOfferSummary extends IPersistedRecord {
    /** The restaurant, which is the record's key. */
    readonly restaurantId: string;
    /** Its current offers, one at least. */
    readonly offers: readonly IPersistedPlaceOffer[];
}

/** Whether a stored value is one stored offer. */
const isPersistedPlaceOffer = (value: unknown): value is IPersistedPlaceOffer =>
    isStoredObject(value) &&
    typeof value['isMemberOnly'] === 'boolean' &&
    typeof value['isNewCustomersOnly'] === 'boolean' &&
    typeof value['isFreeDelivery'] === 'boolean';

/** Whether a stored value is an offer summary of this release's schema version. */
export function isPersistedOfferSummary(value: unknown): value is IPersistedOfferSummary {
    const offers = isStoredObject(value) ? value['offers'] : undefined;
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === OFFER_SUMMARY_SCHEMA_VERSION &&
        typeof value['restaurantId'] === 'string' &&
        Array.isArray(offers) &&
        offers.length > 0 &&
        offers.every(isPersistedPlaceOffer)
    );
}

/** A stored offer open to every new or returning customer, or to members only. */
const offerOf = (isMemberOnly: boolean, isFreeDelivery: boolean): IPersistedPlaceOffer => ({
    isMemberOnly,
    isNewCustomersOnly: false,
    isFreeDelivery,
});

/**
 * A version 1 summary as version 2 offers: a free delivery open to everyone, a member-only deal,
 * and otherwise an offer open to everyone, as it said. The Promotions fake works the offers out
 * again when it starts, so this only bridges the moment until then.
 */
export function offersFromVersionOne(record: StoredObject): StoredObject {
    const hasFreeDelivery = record['hasFreeDelivery'] === true;
    const hasMemberDeals = record['hasMemberDeals'] === true;
    const free = hasFreeDelivery ? [offerOf(false, true)] : [];
    const forMembers = hasMemberDeals ? [offerOf(true, false)] : [];
    const other = [...free, ...forMembers].length === 0 ? [offerOf(false, false)] : [];
    return { restaurantId: record['restaurantId'], offers: [...free, ...forMembers, ...other] };
}
