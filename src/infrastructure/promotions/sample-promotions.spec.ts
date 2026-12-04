import { describe, expect, it } from 'vitest';

import { Cuisine } from '../../domain/restaurants/cuisine';
import { CodeAudience } from '../../domain/promotions/promo-code-terms';
import type { Promotion } from '../../domain/promotions/promotion';
import { BenefitKind } from '../../domain/promotions/promotion-benefit';
import { AUTOMATIC_KINDS, PromotionKind } from '../../domain/promotions/promotion-kind';
import type { IPromotionOrder } from '../../domain/promotions/promotion-order';
import { City } from '../../domain/system/albania/city';
import { toMoney } from '../../domain/system/money/numbers';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import { fromIsoTime } from '../system/time/iso-time';
import { isPersistedSavedCode } from './persisted-saved-code';
import { isPersistedStampCard } from './persisted-stamp-card';
import { SAVED_CODES_STORE, STAMP_CARDS_STORE } from './promotions-stores';
import {
    SAMPLE_PROMOTIONS,
    SamplePromotionId,
    sampleSavedCodes,
    sampleStampCards,
} from './sample-promotions';

/** 2026-12-04 at 09:00 in Tirana, during the breakfast campaign. */
const BREAKFAST_TIME = fromIsoTime('2026-12-04T08:00:00.000Z');
/** 2026-12-04 at 19:00 in Tirana, after it. */
const EVENING = fromIsoTime('2026-12-04T18:00:00.000Z');

/** The mockups’ sample order, from Pizzeria Vesa, as promotions read it. */
const VESA_ORDER: IPromotionOrder = {
    restaurantId: SampleRestaurantId.PizzeriaVesa,
    foodCategory: Cuisine.Pizza,
    city: City.Tirana,
    foodTotal: toMoney(3250),
    isMember: false,
    isNewCustomer: false,
};

function promotion(id: string): Promotion {
    const found = SAMPLE_PROMOTIONS.find((candidate) => candidate.id === id);
    if (found === undefined) {
        throw new Error(`No sample promotion ${id}.`);
    }
    return found;
}

describe('the sample promotions', () => {
    it('have one at least of every kind FND-65 approves', () => {
        const kindList = SAMPLE_PROMOTIONS.map((candidate) => candidate.kind);
        const kinds = new Set(kindList);

        const sortedKinds = [...kinds].toSorted();
        const allKinds = Object.values(PromotionKind).toSorted();
        expect(sortedKinds).toEqual(allKinds);
    });

    it('have unique IDs, and codes with every condition of FND-71', () => {
        const ids = SAMPLE_PROMOTIONS.map((candidate) => candidate.id);
        const codes = SAMPLE_PROMOTIONS.filter((candidate) => candidate.code !== null);
        const audienceList = codes.map((candidate) => candidate.code?.audience);
        const audiences = new Set(audienceList);

        const uniqueIds = new Set(ids);
        const sortedAudiences = [...audiences].toSorted();
        const allAudiences = Object.values(CodeAudience).toSorted();
        const hasPerCustomerLimit = codes.some((code) => code.code?.usesPerCustomer === 1);
        const hasTotalLimit = codes.some((code) => code.code?.totalUses === 10);
        const hasMinimum = codes.some((code) => code.minimumFoodTotal !== null);
        const hasRestaurants = codes.some((code) => code.scope.restaurants !== null);
        const hasCategories = codes.some((code) => code.scope.categories !== null);
        const hasCities = codes.some((code) => code.scope.cities !== null);
        const hasDates = codes.some((code) => code.datesFailureAt(EVENING) !== undefined);
        expect(uniqueIds.size).toBe(ids.size);
        expect(sortedAudiences).toEqual(allAudiences);
        expect(hasPerCustomerLimit).toBe(true);
        expect(hasTotalLimit).toBe(true);
        expect(hasMinimum).toBe(true);
        expect(hasRestaurants).toBe(true);
        expect(hasCategories).toBe(true);
        expect(hasCities).toBe(true);
        expect(hasDates).toBe(true);
    });

    it('have member-only deals, cashback, and stamp cards rewarding a dish and credits', () => {
        const memberOnly = SAMPLE_PROMOTIONS.filter((candidate) => candidate.isMemberOnly);
        const benefitList = SAMPLE_PROMOTIONS.map((candidate) => candidate.benefit.kind);
        const benefits = new Set(benefitList);

        const sortedBenefits = [...benefits].toSorted();
        const allBenefits = Object.values(BenefitKind).toSorted();
        expect(memberOnly.size).toBe(2);
        expect(sortedBenefits).toEqual(allBenefits);
    });

    it('apply nothing on their own to the mockups’ Pizzeria Vesa order, member or not', () => {
        const automatic = SAMPLE_PROMOTIONS.filter((candidate) =>
            AUTOMATIC_KINDS.includes(candidate.kind),
        );
        const asMember = { ...VESA_ORDER, isMember: true };
        const fitting = automatic.filter(
            (candidate) =>
                candidate.fitsAutomatically(VESA_ORDER, BREAKFAST_TIME) ||
                candidate.fitsAutomatically(asMember, EVENING),
        );

        expect(fitting.size).toBe(0);
    });

    it('run the breakfast campaign only in its hours', () => {
        const campaign = promotion(SamplePromotionId.BreakfastCampaign);

        const isRunningAtBreakfast = campaign.isRunningAt(BREAKFAST_TIME);
        const isRunningInEvening = campaign.isRunningAt(EVENING);
        expect(isRunningAtBreakfast).toBe(true);
        expect(isRunningInEvening).toBe(false);
    });

    it('seed the demo customer’s stamps and wallet codes as valid records', () => {
        const stamps = sampleStampCards();
        const saved = sampleSavedCodes();

        const isEveryStampCard = stamps.every(isPersistedStampCard);
        const isEverySavedCode = saved.every(isPersistedSavedCode);
        const savedIds = saved.map((record) => record.promotionId);
        expect(isEveryStampCard).toBe(true);
        expect(isEverySavedCode).toBe(true);
        expect(savedIds).toEqual([SamplePromotionId.CodeDemoGift, SamplePromotionId.CodeDemo10]);
        expect(STAMP_CARDS_STORE.seedVersion).toBe(2);
        expect(SAVED_CODES_STORE.seedVersion).toBe(2);
    });
});
