import { CartStore } from '../../application-core/cart/cart-store';
import type { CartStoreFailure } from '../../application-core/cart/cart-store-failure';
import type { Cart } from '../../domain/cart/cart';
import { succeed } from '../../domain/system/results/result';
import type { Result } from '../../domain/system/results/result';

/** A device's cart kept in memory, empty until a test keeps one. */
export class MemoryCartStore extends CartStore {
    /** The kept cart, or undefined when there is none. */
    cart: Cart | undefined = undefined;

    load(): Promise<Cart | undefined> {
        return Promise.resolve(this.cart);
    }

    save(cart: Cart): Promise<Result<Cart, CartStoreFailure>> {
        this.cart = cart;
        const saved = succeed(cart);
        return Promise.resolve(saved);
    }

    clear(): Promise<void> {
        this.cart = undefined;
        return Promise.resolve();
    }
}

/** What the cart and checkout screens need to open in a test of the routes: an empty cart. */
export const CART_SCREEN_PROVIDERS = [{ provide: CartStore, useClass: MemoryCartStore }] as const;
