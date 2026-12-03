import { CartStore } from '../../application-core/cart/cart-store';
import { CartStoreFailure } from '../../application-core/cart/cart-store-failure';
import type { Cart } from '../../domain/cart/cart';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import { fromPersistedCart, toPersistedCart } from './cart-mapping';
import type { IPersistedCart } from './persisted-cart';
import { CART_SCHEMA_VERSION, isPersistedCart } from './persisted-cart';

/** The one key the cart is kept under: there is at most one cart. */
export const CART_KEY = 'cart';

/**
 * The `cart` store of the device's database (docs/design/data/persistence.md#data-ownership). It
 * starts empty; a reset empties it.
 */
export const CART_STORE: IStoreDefinition<IPersistedCart> = {
    database: StorageDatabase.Device,
    name: 'cart',
    schemaVersion: CART_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: () => CART_KEY,
    seed: () => [],
    migrations: [],
    isRecord: isPersistedCart,
};

/** Whether storage refused a write for want of room. */
const isQuotaExceeded = (error: unknown): boolean =>
    error instanceof Error && error.name === 'QuotaExceededError';

/**
 * Keeps the cart on the device, in IndexedDB, through System's storage engine
 * (docs/design/modules/cart.md). It is device data: it stays when the backend fakes go.
 */
export class IndexedDbCartStore extends CartStore {
    private readonly store: FakeStore<IPersistedCart>;

    constructor(backend: IndexedDbFakeBackendData) {
        super();
        this.store = backend.store(CART_STORE);
    }

    async load(): Promise<Cart | undefined> {
        const record = await this.store.get(CART_KEY);
        if (record === undefined) {
            return undefined;
        }
        try {
            return fromPersistedCart(record);
        } catch {
            // A kept cart that breaks the cart's rules is unreadable device data: it is dropped,
            // so the app still starts (docs/design/data/persistence.md#change-rules).
            await this.store.delete(CART_KEY);
            return undefined;
        }
    }

    async save(cart: Cart): Promise<Result<Cart, CartStoreFailure>> {
        const record = toPersistedCart(cart);
        try {
            await this.store.put(record);
        } catch (error) {
            if (isQuotaExceeded(error)) {
                return fail(CartStoreFailure.StorageFull);
            }
            throw error;
        }
        return succeed(cart);
    }

    async clear(): Promise<void> {
        await this.store.delete(CART_KEY);
    }
}
