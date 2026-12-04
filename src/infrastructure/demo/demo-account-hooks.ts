import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { SignInCode } from '../../domain/account/sign-in-code';

/**
 * What the demo controls need of the Account fakes. The composition root binds it: the last code
 * from the SmsInbox port, and signing in and ending the session from the Account fake.
 */
export abstract class DemoAccountHooks {
    /** The last sign-in code sent by SMS since the app started, or undefined for none. */
    abstract lastSmsCode(): SignInCode | undefined;

    /**
     * Signs the demo customer, whose dummy number ends 0001, in with no SMS code, and keeps the
     * session on the device, replacing any other.
     */
    abstract signInAsDemoCustomer(): Promise<DemoOutcome>;

    /** Signs the customer out, as an expired session would. */
    abstract endSession(): Promise<DemoOutcome>;
}
