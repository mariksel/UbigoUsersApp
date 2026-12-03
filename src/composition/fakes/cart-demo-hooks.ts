import type { CartStore } from '../../application-core/cart/cart-store';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import { toDemoOutcome } from '../../application-core/demo/demo-outcome';
import { succeed } from '../../domain/system/results/result';
import { sampleCart } from '../../infrastructure/cart/sample-cart';
import { DemoCartHooks } from '../../infrastructure/demo/demo-cart-hooks';

/**
 * The demo controls' hooks on the cart kept on the device (docs/design/modules/demo.md). It sits
 * in the composition root, which may see every module, because Demo may not use Cart: the module
 * graph has no Demo ──> Cart edge. It keeps the cart fake's sample cart through the CartStore
 * port, and empties it the same way.
 */
export class CartDemoHooks extends DemoCartHooks {
    constructor(private readonly store: CartStore) {
        super();
    }

    async fillSampleCart(): Promise<DemoOutcome> {
        const cart = sampleCart();
        const saved = await this.store.save(cart);
        return toDemoOutcome(saved);
    }

    async emptyCart(): Promise<DemoOutcome> {
        await this.store.clear();
        return succeed(undefined);
    }
}
