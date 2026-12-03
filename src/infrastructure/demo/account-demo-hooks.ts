import type { SessionStore } from '../../application-core/account/session-store';
import type { SmsInbox } from '../../application-core/account/sms-inbox';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { SignInCode } from '../../domain/account/sign-in-code';
import { PhoneNumber } from '../../domain/system/albania/phone-number';
import { succeed } from '../../domain/system/results/result';
import type { FakeAuthApi } from '../account/fake-auth-api';
import { DEMO_PHONE_NUMBER } from '../account/persisted-account';
import { DemoAccountHooks } from './demo-account-hooks';

/**
 * The demo controls' hooks on the Account fakes: the last code from the SmsInbox port; signing
 * the demo customer in at the Account fake, kept in the SessionStore as a verified code's session
 * would be; and ending every session at the fake backend, so the next call about the account says
 * the session ended, as when it expires.
 */
export class AccountDemoHooks extends DemoAccountHooks {
    constructor(
        private readonly smsInbox: SmsInbox,
        private readonly auth: FakeAuthApi,
        private readonly sessions: SessionStore,
    ) {
        super();
    }

    lastSmsCode(): SignInCode | undefined {
        return this.smsInbox.lastMessage()?.code;
    }

    async signInAsDemoCustomer(): Promise<DemoOutcome> {
        const phoneNumber = PhoneNumber.create({ international: DEMO_PHONE_NUMBER });
        const signIn = await this.auth.signInWithoutCode(phoneNumber);
        await this.sessions.saveSession(signIn.session);
        return succeed(undefined);
    }

    async endSession(): Promise<DemoOutcome> {
        await this.auth.endAllSessions();
        return succeed(undefined);
    }
}
