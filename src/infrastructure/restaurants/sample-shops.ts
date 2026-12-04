import type { Cuisine } from '../../domain/restaurants/cuisine';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import type { RestaurantKind } from '../../domain/restaurants/restaurant-kind';
import type { IDeliveryPlace } from '../../application-core/restaurants/delivery-place';
import type { IListView } from '../../application-core/restaurants/list-view';
import type { IDiscovery } from '../../application-core/restaurants/discovery';
import type { IRestaurantPage } from '../../application-core/restaurants/restaurant-page';
import type { IReviewPage } from '../../application-core/restaurants/review-page';
import { RestaurantsApi } from '../../application-core/restaurants/restaurants-api';
import type { ISearchResults } from '../../application-core/restaurants/search-results';
import type { RestaurantFailure } from '../../application-core/restaurants/restaurant-failure';
import type { SuggestionScreen } from '../../application-core/restaurants/suggestion-screen';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Count } from '../../domain/system/math/math';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IPersistedRecord, IStoreDefinition } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';

/** The schema version this release writes the sample shops switch at. */
export const SAMPLE_SHOPS_SCHEMA_VERSION = 1;

/** The key of the one record the `sample-shops` store holds. */
const SWITCH_KEY = 'switch';

/** Whether the sample shops are listed, as the fake backend stores it. */
export interface IPersistedSampleShops extends IPersistedRecord {
    /** Always `switch`: the store holds one record. */
    readonly key: string;
    /** Whether discovery and search list the sample shops. */
    readonly isIncluded: boolean;
}

/** Whether a stored value is the switch, at this release's schema version. */
export function isPersistedSampleShops(value: unknown): value is IPersistedSampleShops {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === SAMPLE_SHOPS_SCHEMA_VERSION &&
        value['key'] === SWITCH_KEY &&
        typeof value['isIncluded'] === 'boolean'
    );
}

/**
 * The fake backend's `sample-shops` store: whether the sample shops are listed. It starts with
 * them left out, so the mockups' screens show the mockups' eight restaurants (FND-44), and a
 * reset leaves them out again.
 */
export const SAMPLE_SHOPS_STORE: IStoreDefinition<IPersistedSampleShops> = {
    database: StorageDatabase.FakeBackend,
    name: 'sample-shops',
    schemaVersion: SAMPLE_SHOPS_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.key,
    seed: () => [
        { schemaVersion: SAMPLE_SHOPS_SCHEMA_VERSION, key: SWITCH_KEY, isIncluded: false },
    ],
    migrations: [],
    isRecord: isPersistedSampleShops,
};

/**
 * Demo's switch for the sample shops (I02-E08-026): whether discovery and search list them beside
 * the mockups' restaurants. It is kept in the fake backend, so it lasts until a reset.
 */
export class SampleShopsSwitch {
    private readonly store: FakeStore<IPersistedSampleShops>;

    constructor(backend: IndexedDbFakeBackendData) {
        this.store = backend.store(SAMPLE_SHOPS_STORE);
    }

    /** Whether the sample shops are listed. */
    async isIncluded(): Promise<boolean> {
        const record = await this.store.get(SWITCH_KEY);
        return record?.isIncluded === true;
    }

    /** Lists the sample shops, or leaves them out. */
    async include(isIncluded: boolean): Promise<void> {
        await this.store.put({
            schemaVersion: SAMPLE_SHOPS_SCHEMA_VERSION,
            key: SWITCH_KEY,
            isIncluded,
        });
    }
}

/** The two catalogues the restaurants backend switches between. */
export interface ISwitchedCatalogues {
    /** The mockups' restaurants alone. */
    readonly withoutShops: RestaurantsApi;
    /** The mockups' restaurants and the sample shops. */
    readonly withShops: RestaurantsApi;
}

/**
 * The restaurants backend while the fakes are bound, with or without the sample shops as Demo's
 * switch says: each call goes to the fake of the catalogue the switch picks, which asks the "fail
 * the next call" switch as it always does.
 */
export class SampleShopsRestaurantsApi extends RestaurantsApi {
    constructor(
        private readonly catalogues: ISwitchedCatalogues,
        private readonly shops: SampleShopsSwitch,
    ) {
        super();
    }

    async discover(
        place: IDeliveryPlace,
        category: Cuisine | RestaurantKind | null,
        view?: IListView,
    ): Promise<Result<IDiscovery, NetworkFailure>> {
        const api = await this.current();
        return api.discover(place, category, view);
    }

    async search(
        place: IDeliveryPlace,
        text: string,
        view?: IListView,
    ): Promise<Result<ISearchResults, NetworkFailure>> {
        const api = await this.current();
        return api.search(place, text, view);
    }

    async restaurant(
        restaurantId: RestaurantId,
        place: IDeliveryPlace | null,
    ): Promise<Result<IRestaurantPage, RestaurantFailure | NetworkFailure>> {
        const api = await this.current();
        return api.restaurant(restaurantId, place);
    }

    async reviews(
        restaurantId: RestaurantId,
        pageNumber: Count,
    ): Promise<Result<IReviewPage, RestaurantFailure | NetworkFailure>> {
        const api = await this.current();
        return api.reviews(restaurantId, pageNumber);
    }

    async ubigoSuggestions(
        place: IDeliveryPlace,
        screen: SuggestionScreen,
    ): Promise<Result<readonly MenuItem[], NetworkFailure>> {
        const api = await this.current();
        return api.ubigoSuggestions(place, screen);
    }

    private async current(): Promise<RestaurantsApi> {
        const isIncluded = await this.shops.isIncluded();
        return isIncluded ? this.catalogues.withShops : this.catalogues.withoutShops;
    }
}
