import { afterEach, describe, expect, it } from 'vitest';

import type { IPlaceOffer } from '../../domain/restaurants/place-offer';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { FakeOfferSummaries, OFFER_SUMMARIES_STORE } from './fake-offer-summaries';
import { isPersistedOfferSummary, OFFER_SUMMARY_SCHEMA_VERSION } from './persisted-offer-summary';
import { SampleRestaurantId } from './sample-restaurants';

const VESA = SampleRestaurantId.PizzeriaVesa;
const LULJA = SampleRestaurantId.ByrektoreLulja;
const FREE_DELIVERY: IPlaceOffer = {
    isMemberOnly: false,
    isNewCustomersOnly: false,
    isFreeDelivery: true,
};
const MEMBER_DEAL: IPlaceOffer = {
    isMemberOnly: true,
    isNewCustomersOnly: false,
    isFreeDelivery: false,
};
const DEAL: IPlaceOffer = {
    isMemberOnly: false,
    isNewCustomersOnly: false,
    isFreeDelivery: false,
};

let opened: ITestFakeBackend[] = [];

/** A fake backend over fresh storage, or the storage given, closed after the test. */
function backendFor(factory?: IDBFactory): ITestFakeBackend {
    const test = testFakeBackend(factory);
    opened = [...opened, test];
    return test;
}

afterEach(async () => {
    const closing = opened.map(({ backend }) => backend.close());
    opened = [];
    await Promise.all(closing);
});

describe("the restaurants' offers", () => {
    it('start with no offer at any restaurant', async () => {
        const { backend } = backendFor();
        const summaries = new FakeOfferSummaries(backend);

        const vesa = await summaries.offersOf(VESA);
        const all = await summaries.allOffers();

        expect(vesa).toEqual([]);
        expect(all.size).toBe(0);
    });

    it("keep what the Promotions fake sets as each restaurant's offers", async () => {
        const { backend } = backendFor();
        const summaries = new FakeOfferSummaries(backend);

        await summaries.setOffers(VESA, [FREE_DELIVERY, MEMBER_DEAL]);

        const vesa = await summaries.offersOf(VESA);
        const all = await summaries.allOffers();
        const vesaInAll = all.get(VESA);
        const isLulja = all.has(LULJA);
        expect(vesa).toEqual([FREE_DELIVERY, MEMBER_DEAL]);
        expect(vesaInAll).toEqual([FREE_DELIVERY, MEMBER_DEAL]);
        expect(isLulja).toBe(false);
    });

    it('forget a restaurant left with no offer', async () => {
        const { backend } = backendFor();
        const summaries = new FakeOfferSummaries(backend);
        await summaries.setOffers(VESA, [FREE_DELIVERY]);

        await summaries.setOffers(VESA, []);

        const all = await summaries.allOffers();
        expect(all.size).toBe(0);
    });

    it('survive reloading the app, and go on a reset', async () => {
        const first = backendFor();
        const summaries = new FakeOfferSummaries(first.backend);
        await summaries.setOffers(VESA, [FREE_DELIVERY]);
        await first.backend.close();
        const second = backendFor(first.factory);
        const reloaded = new FakeOfferSummaries(second.backend);

        const kept = await reloaded.offersOf(VESA);
        await second.backend.reset();
        const afterReset = await reloaded.offersOf(VESA);

        expect(kept).toEqual([FREE_DELIVERY]);
        expect(afterReset).toEqual([]);
    });

    it.each<[string, unknown, boolean]>([
        ['some offers', { schemaVersion: 2, restaurantId: 'kafe-drita', offers: [DEAL] }, true],
        ['no offer', { schemaVersion: 2, restaurantId: 'kafe-drita', offers: [] }, false],
        [
            'an offer without its flags',
            { schemaVersion: 2, restaurantId: 'kafe-drita', offers: [{}] },
            false,
        ],
        ['no offers', { schemaVersion: 2, restaurantId: 'kafe-drita' }, false],
        ['no object', 'kafe-drita', false],
    ])('read %s as a stored record: %s', (_case, value, isExpected) => {
        const isSummary = isPersistedOfferSummary(value);

        expect(isSummary).toBe(isExpected);
    });
});

describe("version 1 of the restaurants' offers", () => {
    /** A version 1 summary with its flags, migrated to version 2. */
    function migrated(flags: Record<string, boolean>): unknown {
        const step = OFFER_SUMMARIES_STORE.migrations[0]!;
        const record = { schemaVersion: 1, restaurantId: 'kafe-drita', ...flags };
        const next = step.migrate(record);
        return { ...next, schemaVersion: OFFER_SUMMARY_SCHEMA_VERSION };
    }

    it.each<[string, Record<string, boolean>, readonly IPlaceOffer[]]>([
        ['offers alone', { hasOffers: true }, [DEAL]],
        ['free delivery', { hasOffers: true, hasFreeDelivery: true }, [FREE_DELIVERY]],
        ['a member deal', { hasOffers: true, hasMemberDeals: true }, [MEMBER_DEAL]],
        [
            'free delivery and a member deal',
            { hasOffers: true, hasFreeDelivery: true, hasMemberDeals: true },
            [FREE_DELIVERY, MEMBER_DEAL],
        ],
    ])(
        'loads a summary of %s as offers open to the customers it named',
        (_case, flags, offers) => {
            const record = migrated(flags);

            const isRecord = isPersistedOfferSummary(record);

            expect(isRecord).toBe(true);
            expect(record).toMatchObject({ restaurantId: 'kafe-drita', offers });
        },
    );
});
