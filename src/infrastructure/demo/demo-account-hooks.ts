import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { SignInCode } from '../../domain/account/sign-in-code';

/**
 * What the demo controls need of the Account fakes. The composition root binds it: the last code
 * from the SmsInbox port, and ending the session from the Account fake.
 */
export abstract class DemoAccountHooks {
    /** The last sign-in code sent by SMS since the app started, or undefined for none. */
    abstract lastSmsCode(): SignInCode | undefined;

    /** Signs the customer out, as an expired session would. */
    abstract endSession(): Promise<DemoOutcome>;
}
