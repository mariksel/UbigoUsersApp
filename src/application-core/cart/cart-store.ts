import type { Cart } from '../../domain/cart/cart';
import type { Result } from '../../domain/system/results/result';
import type { CartStoreFailure } from './cart-store-failure';

/**
 * Keeps the cart on the device, without sign-in, so it survives closing the app (REQ-CART-6,
 * docs/design/modules/cart.md). There is at most one cart. It is device data, not the backend's:
 * it stays with the real backend, and is sent only when the order is placed.
 */
export abstract class CartStore {
    /**
     * The cart kept on the device, or `undefined` when there is none. A kept cart this release
     * cannot read is dropped, so the app always starts (docs/design/data/persistence.md).
     */
    abstract load(): Promise<Cart | undefined>;

    /** Keeps the cart, replacing the one kept before; or says the device's storage is full. */
    abstract save(cart: Cart): Promise<Result<Cart, CartStoreFailure>>;

    /** Drops the kept cart, as when its order is placed or it is emptied. */
    abstract clear(): Promise<void>;
}
