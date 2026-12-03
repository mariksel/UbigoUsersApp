import type { DemoOutcome } from '../../application-core/demo/demo-outcome';

/**
 * What the demo controls need of the Support fake, which the SupportChatApi port does not have.
 * The composition root binds it to the Support fake.
 */
export abstract class DemoSupportHooks {
    /** Delivers the support agent's pending auto-reply now. */
    abstract sendReplyNow(): Promise<DemoOutcome>;
}
