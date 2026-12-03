import type { ISmsMessage } from '../../application-core/account/sms-message';
import { SmsInbox } from '../../application-core/account/sms-inbox';
import type { ISubscription } from '../../application-core/system/subscription';

/**
 * The phone's SMS inbox while the fakes are bound (FND-27): `FakeAuthApi` delivers each sign-in
 * code here instead of sending an SMS, and whoever watches, the app's banner, shows it on screen
 * as "Demo SMS · simulated". It keeps the last message in memory only, for Demo to show again;
 * pending codes and banners are never stored (docs/design/data/persistence.md).
 */
export class FakeSmsInbox extends SmsInbox {
    private listeners: readonly ((message: ISmsMessage) => void)[] = [];
    private last: ISmsMessage | undefined;

    watch(listener: (message: ISmsMessage) => void): ISubscription {
        this.listeners = [...this.listeners, listener];
        return {
            stop: (): void => {
                this.listeners = this.listeners.filter((watching) => watching !== listener);
            },
        };
    }

    lastMessage(): ISmsMessage | undefined {
        return this.last;
    }

    /** Delivers a message, as the phone receiving an SMS, to everyone watching. */
    deliver(message: ISmsMessage): void {
        this.last = message;
        this.listeners.forEach((listener) => {
            listener(message);
        });
    }

    /** Forgets the last message, as a reset of the demo data does. */
    forget(): void {
        this.last = undefined;
    }
}
