import { List, Set } from 'immutable';
import { afterEach, describe, expect, it } from 'vitest';

import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { ManualScheduler } from '../../application-core/system/time/manual-scheduler.testing';
import type { Promotion } from '../../domain/promotions/promotion';
import { BenefitKind } from '../../domain/promotions/promotion-benefit';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { PromotionKind } from '../../domain/promotions/promotion-kind';
import { promotionPlaceOf } from '../../domain/promotions/promotion-place';
import { PromotionScope } from '../../domain/promotions/promotion-scope';
import { testCode, testDeal } from '../../domain/promotions/promotions.testing';
import { TimeOfDayWindow } from '../../domain/promotions/time-of-day-window';
import { Cuisine } from '../../domain/restaurants/cuisine';
import { toMinuteOfDay } from '../../domain/restaurants/numbers';
import type { IPlaceOffer } from '../../domain/restaurants/place-offer';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { Duration } from '../../domain/system/time/duration';
import { FakeOfferSummaries } from '../restaurants/fake-offer-summaries';
import {
    SAMPLE_SHOPS,
    sampleRestaurant,
    SampleRestaurantId,
} from '../restaurants/sample-restaurants';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { FakeOfferFeed } from './fake-offer-feed';

const VESA = sampleRestaurant(SampleRestaurantId.PizzeriaVesa)!.restaurant;
const KODRA = sampleRestaurant(SampleRestaurantId.KodraBurgerCo)!.restaurant;
const SHOP = SAMPLE_SHOPS[0]!.restaurant;
const HOUR = Duration.ofMinutes(60);
/** An offer open to every customer, not of free delivery. */
const DEAL: IPlaceOffer = {
    isMemberOnly: false,
    isNewCustomersOnly: false,
    isFreeDelivery: false,
};
const OFFERS: readonly IPlaceOffer[] = [DEAL];
const NONE: readonly IPlaceOffer[] = [];

const OPENED: IndexedDbFakeBackendData[] = [];

afterEach(async () => {
    const closing = OPENED.map((backend) => backend.close());
    await Promise.all(closing);
    OPENED.length = 0;
});

/** The feed over a fake backend, with the summaries it fills and a manual clock. */
interface ITestFeed {
    readonly backend: IndexedDbFakeBackendData;
    readonly summaries: FakeOfferSummaries;
    readonly scheduler: ManualScheduler;
    readonly feed: FakeOfferFeed;
}

/** The feed of some promotions, for the pizza place, the burger place and a shop; not started. */
function testFeed(promotions: readonly Promotion[]): ITestFeed {
    const { backend } = testFakeBackend();
    OPENED.push(backend);
    const clock = new ManualClock();
    const scheduler = new ManualScheduler(clock);
    const summaries = new FakeOfferSummaries(backend);
    const feed = new FakeOfferFeed({
        backend,
        offers: summaries,
        promotions: List(promotions),
        places: [VESA, KODRA, SHOP],
        clock,
        scheduler,
    });
    return { backend, summaries, scheduler, feed };
}

/** Lets the work the feed queued on waking finish. */
async function settled(test: ITestFeed): Promise<void> {
    await test.feed.start();
}

describe('the offer feed', () => {
    it('gives each restaurant its offers running at it, with who gets each', async () => {
        const member = testDeal({ isMemberOnly: true });
        const freeDelivery = testDeal({
            benefit: { kind: BenefitKind.FreeDelivery },
            scope: PromotionScope.create({
                restaurants: Set.of(VESA.id),
                categories: null,
                cities: null,
            }),
        });
        const firstOrder = testDeal({ kind: PromotionKind.FirstOrder });
        const test = testFeed([member, freeDelivery, firstOrder]);

        await test.feed.start();

        const all = await test.summaries.allOffers();
        const vesa = all.get(VESA.id);
        const kodra = all.get(KODRA.id);
        expect(vesa).toEqual([
            { isMemberOnly: true, isNewCustomersOnly: false, isFreeDelivery: false },
            { isMemberOnly: false, isNewCustomersOnly: false, isFreeDelivery: true },
            { isMemberOnly: false, isNewCustomersOnly: true, isFreeDelivery: false },
        ]);
        expect(kodra?.some((offer) => offer.isFreeDelivery)).toBe(false);
    });

    it('never shows a deal limited to certain categories at a shop (U190)', async () => {
        const pizzaOnly = testDeal({
            scope: PromotionScope.create({
                restaurants: null,
                categories: Set.of(Cuisine.Pizza),
                cities: null,
            }),
        });
        const test = testFeed([pizzaOnly]);

        await test.feed.start();

        const all = await test.summaries.allOffers();
        const shown = [...all.keys()];
        const vesa = all.get(VESA.id);
        expect(shown).toEqual([VESA.id]);
        expect(vesa).toEqual(OFFERS);
    });

    it('shows no promo codes, which the customer types', async () => {
        const test = testFeed([testCode()]);

        await test.feed.start();

        const all = await test.summaries.allOffers();
        expect(all.size).toBe(0);
        expect(test.scheduler.waitingCount).toBe(0);
    });

    it('shows no stamp cards, which reward orders rather than price one', async () => {
        const stamps = testDeal({
            kind: PromotionKind.LoyaltyStamps,
            stampsNeeded: toCount(5),
            scope: PromotionScope.create({
                restaurants: Set.of(KODRA.id),
                categories: null,
                cities: null,
            }),
            benefit: { kind: BenefitKind.CreditsReward, amount: toMoney(200) },
        });
        const test = testFeed([stamps]);

        await test.feed.start();

        const kodra = await test.summaries.offersOf(KODRA.id);
        expect(kodra).toEqual([]);
    });

    it('keeps the badges in step as a promotion by time of day opens and closes', async () => {
        const window = TimeOfDayWindow.create({
            from: toMinuteOfDay(14 * 60),
            until: toMinuteOfDay(15 * 60),
        });
        const test = testFeed([testDeal({ timeOfDay: window })]);
        await test.feed.start();
        const before = await test.summaries.offersOf(VESA.id);

        test.scheduler.advanceBy(HOUR);
        await settled(test);
        const during = await test.summaries.offersOf(VESA.id);
        test.scheduler.advanceBy(HOUR);
        await settled(test);
        const after = await test.summaries.offersOf(VESA.id);

        expect([before, during, after]).toEqual([NONE, OFFERS, NONE]);
        expect(test.scheduler.waitingCount).toBe(1);
    });

    it('wakes at the soonest change of several promotions', async () => {
        const window = (fromHour: number): TimeOfDayWindow =>
            TimeOfDayWindow.create({
                from: toMinuteOfDay(fromHour * 60),
                until: toMinuteOfDay((fromHour + 1) * 60),
            });
        const evening = testDeal({ id: toPromotionId('evening'), timeOfDay: window(17) });
        const afternoon = testDeal({ id: toPromotionId('afternoon'), timeOfDay: window(14) });
        const test = testFeed([evening, afternoon]);
        await test.feed.start();

        test.scheduler.advanceBy(HOUR);
        await settled(test);

        const during = await test.summaries.offersOf(VESA.id);
        expect(during).toEqual(OFFERS);
    });

    it('fills the summaries again after a reset', async () => {
        const test = testFeed([testDeal()]);
        await test.feed.start();

        await test.backend.reset();
        await settled(test);

        const summary = await test.summaries.offersOf(VESA.id);
        expect(summary).toEqual(OFFERS);
    });
});

describe("a place, as a promotion's scope reads it", () => {
    it("is a restaurant's main cuisine, and no category for a shop (U190)", () => {
        const restaurant = promotionPlaceOf(VESA);
        const shop = promotionPlaceOf(SHOP);

        expect(restaurant.foodCategory).toBe(Cuisine.Pizza);
        expect(shop.foodCategory).toBeNull();
    });
});
