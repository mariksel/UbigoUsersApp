import type { DemoOutcome } from '../../application-core/demo/demo-outcome';

/**
 * What the demo controls need of the cart kept on the device. Demo may not use Cart, as the
 * module graph has no Demo ──> Cart edge, so neither this class nor the demo controls see a cart:
 * the composition root, which may see every module, binds it to the CartStore and the cart fake's
 * sample cart.
 */
export abstract class DemoCartHooks {
    /** Keeps the mockups' sample cart on the device, replacing the cart kept before. */
    abstract fillSampleCart(): Promise<DemoOutcome>;

    /** Drops the cart kept on the device. */
    abstract emptyCart(): Promise<DemoOutcome>;
}
