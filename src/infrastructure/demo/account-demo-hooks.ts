import type { SmsInbox } from '../../application-core/account/sms-inbox';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { SignInCode } from '../../domain/account/sign-in-code';
import { succeed } from '../../domain/system/results/result';
import type { FakeAuthApi } from '../account/fake-auth-api';
import { DemoAccountHooks } from './demo-account-hooks';

/**
 * The demo controls' hooks on the Account fakes: the last code from the SmsInbox port, and
 * ending every session at the fake backend, so the next call about the account says the session
 * ended, as when it expires.
 */
export class AccountDemoHooks extends DemoAccountHooks {
    constructor(
        private readonly smsInbox: SmsInbox,
        private readonly auth: FakeAuthApi,
    ) {
        super();
    }

    lastSmsCode(): SignInCode | undefined {
        return this.smsInbox.lastMessage()?.code;
    }

    async endSession(): Promise<DemoOutcome> {
        await this.auth.endAllSessions();
        return succeed(undefined);
    }
}
