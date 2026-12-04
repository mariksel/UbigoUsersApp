import type { Mock } from 'vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { RestaurantsApi } from '../../application-core/restaurants/restaurants-api';
import { SuggestionScreen } from '../../application-core/restaurants/suggestion-screen';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { succeed } from '../../domain/system/results/result';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { DEMO_PLACE } from './demo-place.testing';
import {
    isPersistedSampleShops,
    SAMPLE_SHOPS_SCHEMA_VERSION,
    SampleShopsRestaurantsApi,
    SampleShopsSwitch,
} from './sample-shops';

const OPENED: IndexedDbFakeBackendData[] = [];
const SHOP = toRestaurantId('market-fiku');
const FIRST_PAGE = toCount(1);
const ANSWER = succeed('answered');

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

/** The calls a recording restaurants backend got. */
interface IRecorded {
    readonly discover: Mock;
    readonly search: Mock;
    readonly restaurant: Mock;
    readonly reviews: Mock;
    readonly ubigoSuggestions: Mock;
}

/** A restaurants backend that records each call and answers the same, with its calls. */
function recordingApi(): { api: RestaurantsApi; calls: IRecorded } {
    const answer = (): Promise<unknown> => Promise.resolve(ANSWER);
    const calls: IRecorded = {
        discover: vi.fn(answer),
        search: vi.fn(answer),
        restaurant: vi.fn(answer),
        reviews: vi.fn(answer),
        ubigoSuggestions: vi.fn(answer),
    };
    const api = calls as unknown as RestaurantsApi;
    return { api, calls };
}

/** The switch over fresh storage, and the backend over two recording catalogues. */
function testShops(): {
    shops: SampleShopsSwitch;
    api: SampleShopsRestaurantsApi;
    withoutShops: IRecorded;
    withShops: IRecorded;
} {
    const { backend } = testFakeBackend();
    OPENED.push(backend);
    const shops = new SampleShopsSwitch(backend);
    const without = recordingApi();
    const all = recordingApi();
    const catalogues = { withoutShops: without.api, withShops: all.api };
    const api = new SampleShopsRestaurantsApi(catalogues, shops);
    return { shops, api, withoutShops: without.calls, withShops: all.calls };
}

describe('the sample shops switch', () => {
    it('starts with the shops left out, and keeps what Demo sets', async () => {
        const { shops } = testShops();

        const wasIncluded = await shops.isIncluded();
        await shops.include(true);
        const isIncluded = await shops.isIncluded();

        expect(wasIncluded).toBe(false);
        expect(isIncluded).toBe(true);
    });

    it('checks a stored switch', () => {
        const stored = { schemaVersion: SAMPLE_SHOPS_SCHEMA_VERSION, key: 'switch' };
        const valid = { ...stored, isIncluded: true };
        const wrongKey = { ...valid, key: 'other' };
        const noFlag = stored;

        const checks = [valid, wrongKey, noFlag, null].map(isPersistedSampleShops);

        expect(checks).toEqual([true, false, false, false]);
    });
});

describe('the restaurants backend with the sample shops switch', () => {
    it('asks the catalogue without the shops while they are left out', async () => {
        const { api, withoutShops, withShops } = testShops();

        const found = await api.discover(DEMO_PLACE, null);

        expect(found).toBe(ANSWER);
        expect(withoutShops.discover).toHaveBeenCalledWith(DEMO_PLACE, null, undefined);
        expect(withShops.discover).not.toHaveBeenCalled();
    });

    it('asks the catalogue with the shops for every call once they are listed', async () => {
        const { api, shops, withShops, withoutShops } = testShops();
        await shops.include(true);

        await api.discover(DEMO_PLACE, null);
        await api.search(DEMO_PLACE, 'market');
        await api.restaurant(SHOP, DEMO_PLACE);
        await api.reviews(SHOP, FIRST_PAGE);
        await api.ubigoSuggestions(DEMO_PLACE, SuggestionScreen.Cart);

        expect(withShops.discover).toHaveBeenCalledOnce();
        expect(withShops.search).toHaveBeenCalledWith(DEMO_PLACE, 'market', undefined);
        expect(withShops.restaurant).toHaveBeenCalledWith(SHOP, DEMO_PLACE);
        expect(withShops.reviews).toHaveBeenCalledWith(SHOP, FIRST_PAGE);
        expect(withShops.ubigoSuggestions).toHaveBeenCalledWith(DEMO_PLACE, SuggestionScreen.Cart);
        expect(withoutShops.search).not.toHaveBeenCalled();
    });
});
