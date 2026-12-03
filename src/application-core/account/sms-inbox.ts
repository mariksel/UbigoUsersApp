import type { ISmsMessage } from './sms-message';
import type { ISubscription } from '../system/subscription';

/**
 * The phone receiving the sign-in code. The fake, `FakeSmsInbox`, receives the code from the
 * fake backend and the app shows it on screen in a "Demo SMS · simulated" banner (FND-27); a real
 * phone's inbox may do nothing, the customer reading the SMS (docs/design/modules/account.md).
 */
export abstract class SmsInbox {
    /** Calls back with each SMS that arrives from now on, until stopped. */
    abstract watch(listener: (message: ISmsMessage) => void): ISubscription;

    /** The last SMS that arrived since the app started, which Demo shows again; or undefined. */
    abstract lastMessage(): ISmsMessage | undefined;
}
