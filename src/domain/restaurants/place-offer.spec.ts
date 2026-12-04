import { describe, expect, it } from 'vitest';

import { OfferSummary } from './offer-summary';
import type { IOfferCustomer, IPlaceOffer } from './place-offer';
import { offerSummaryFor } from './place-offer';

/** An offer for everyone, not of free delivery, with changes. */
const offer = (changes: Partial<IPlaceOffer> = {}): IPlaceOffer => ({
    isMemberOnly: false,
    isNewCustomersOnly: false,
    isFreeDelivery: false,
    ...changes,
});

const RETURNING: IOfferCustomer = { isMember: false, isNewCustomer: false };
const NEW: IOfferCustomer = { isMember: false, isNewCustomer: true };
const MEMBER: IOfferCustomer = { isMember: true, isNewCustomer: false };

/** A summary from its three flags: offers, free delivery, member deals. */
const summary = (
    hasOffers: boolean,
    hasFreeDelivery: boolean,
    hasMemberDeals: boolean,
): OfferSummary => OfferSummary.create({ hasOffers, hasFreeDelivery, hasMemberDeals });

describe("a place's offer summary for a customer (I02-E08-003)", () => {
    it.each<[string, readonly IPlaceOffer[], IOfferCustomer, OfferSummary]>([
        ['no offer', [], NEW, summary(false, false, false)],
        ['a deal for everyone', [offer()], RETURNING, summary(true, false, false)],
        [
            'free delivery for everyone',
            [offer({ isFreeDelivery: true })],
            RETURNING,
            summary(true, true, false),
        ],
        [
            'a first-order offer, for a returning customer',
            [offer({ isNewCustomersOnly: true })],
            RETURNING,
            summary(false, false, false),
        ],
        [
            'a first-order offer, for a new customer',
            [offer({ isNewCustomersOnly: true })],
            NEW,
            summary(true, false, false),
        ],
        [
            'a member-only free delivery, for a non-member',
            [offer({ isMemberOnly: true, isFreeDelivery: true })],
            RETURNING,
            summary(false, false, true),
        ],
        [
            'a member-only free delivery, for a member',
            [offer({ isMemberOnly: true, isFreeDelivery: true })],
            MEMBER,
            summary(true, true, true),
        ],
        [
            'a first-order member deal, for a returning member',
            [offer({ isMemberOnly: true, isNewCustomersOnly: true })],
            MEMBER,
            summary(false, false, false),
        ],
    ])('of %s', (_case, offers, customer, expected) => {
        const shown = offerSummaryFor(offers, customer);

        expect(shown).toEqual(expected);
    });
});
