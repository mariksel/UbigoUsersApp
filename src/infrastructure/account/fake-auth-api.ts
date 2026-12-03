import { Map as ImmutableMap } from 'immutable';

import { AccountFailure } from '../../application-core/account/account-failure';
import type {
    RequestCodeFailure,
    SignOutFailure,
    VerifyCodeFailure,
} from '../../application-core/account/auth-api';
import { AuthApi } from '../../application-core/account/auth-api';
import { AuthFailure } from '../../application-core/account/auth-failure';
import type { ICodeRequest } from '../../application-core/account/code-request';
import type { SessionStore } from '../../application-core/account/session-store';
import type { ISignIn } from '../../application-core/account/sign-in';
import type { ISmsMessage } from '../../application-core/account/sms-message';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import { Session } from '../../domain/account/session';
import { SIGN_IN_CODE_LENGTH, SignInCode } from '../../domain/account/sign-in-code';
import type { PhoneNumber } from '../../domain/system/albania/phone-number';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { toIsoTime } from '../system/time/iso-time';
import type { IPendingCode } from './code-rules';
import { canSendCode, checkCode, codeRequestOf, sentCode } from './code-rules';
import type { FakeSmsInbox } from './fake-sms-inbox';
import type { IPersistedAccount } from './persisted-account';
import { ACCOUNT_SCHEMA_VERSION, ACCOUNTS_STORE, profileOf } from './persisted-account';

/**
 * The backend's sign-in while the fakes are bound (docs/design/modules/account.md): each code is
 * 6 digits from the RandomSource, delivered to the `FakeSmsInbox` to show on screen (FND-27), and
 * checked by the rules in `code-rules.ts` against the Clock. A number with no account gets one
 * once its code is verified (REQ-SIGN-6). Accounts are kept in the fake backend's `accounts`
 * store; pending codes only in memory, as a server's would be, and a reset forgets them.
 */
export class FakeAuthApi extends AuthApi {
    private readonly accounts: FakeStore<IPersistedAccount>;
    private pending = ImmutableMap<string, IPendingCode>();

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly clock: Clock,
        private readonly random: RandomSource,
        private readonly inbox: FakeSmsInbox,
        private readonly sessions: SessionStore,
    ) {
        super();
        this.accounts = backend.store(ACCOUNTS_STORE);
        backend.afterReset(() => {
            this.pending = ImmutableMap();
            inbox.forget();
        });
    }

    requestCode(phoneNumber: PhoneNumber): Promise<Result<ICodeRequest, RequestCodeFailure>> {
        const result = this.sendCode(phoneNumber);
        return Promise.resolve(result);
    }

    async verifyCode(
        phoneNumber: PhoneNumber,
        code: SignInCode,
    ): Promise<Result<ISignIn, VerifyCodeFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const now = this.clock.now();
        const key = phoneNumber.international;
        const current = this.pending.get(key);
        const check = checkCode(current, code, now);
        this.pending =
            check.pending === undefined
                ? this.pending.delete(key)
                : this.pending.set(key, check.pending);
        if (check.failure !== null) {
            return fail(check.failure);
        }
        const signIn = await this.signIn(phoneNumber);
        return succeed(signIn);
    }

    async signOut(): Promise<Result<null, SignOutFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const session = await this.sessions.readSession();
        if (session === null) {
            return fail(AccountFailure.SessionEnded);
        }
        const account = await this.accounts.get(session.customerId);
        if (account === undefined || !account.sessionIds.includes(session.sessionId)) {
            return fail(AccountFailure.SessionEnded);
        }
        const sessionIds = account.sessionIds.filter((id) => id !== session.sessionId);
        await this.accounts.put({ ...account, sessionIds });
        return succeed(null);
    }

    /**
     * Ends every session at the backend, as Demo's "End the session" control does: the next call
     * about the account says `session.ended`, as when a session expires.
     */
    async endAllSessions(): Promise<void> {
        const accounts = await this.accounts.getAll();
        const signedIn = accounts.filter((account) => account.sessionIds.length > 0);
        const ended = signedIn.map((account) => this.accounts.put({ ...account, sessionIds: [] }));
        await Promise.all(ended);
    }

    /**
     * Signs a number in at once, with no SMS code, as Demo's "Sign in as the demo customer"
     * control does: to its account, or a new one, with a new session. It does not ask the "fail
     * the next call" switch, so the control never uses up a failure meant for the screens.
     */
    signInWithoutCode(phoneNumber: PhoneNumber): Promise<ISignIn> {
        return this.signIn(phoneNumber);
    }

    private sendCode(phoneNumber: PhoneNumber): Result<ICodeRequest, RequestCodeFailure> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const now = this.clock.now();
        const key = phoneNumber.international;
        const current = this.pending.get(key);
        if (!canSendCode(current, now)) {
            return fail(AuthFailure.ResendTooSoon);
        }
        const digits = this.random.digits(SIGN_IN_CODE_LENGTH);
        const code = SignInCode.create({ digits });
        const sent = sentCode(phoneNumber, code, now);
        this.pending = this.pending.set(key, sent);
        const message: ISmsMessage = Object.freeze({
            phoneNumber,
            code,
            receivedAt: now,
            isSimulated: true,
        });
        this.inbox.deliver(message);
        const request = codeRequestOf(sent);
        return succeed(request);
    }

    /** Signs a verified number in: to its account, or a new one, with a new session. */
    private async signIn(phoneNumber: PhoneNumber): Promise<ISignIn> {
        const now = this.clock.now();
        const accounts = await this.accounts.getAll();
        const existing = accounts.find(
            (account) => account.phoneNumber === phoneNumber.international,
        );
        const sessionId = this.random.newId('SessionId');
        const account: IPersistedAccount =
            existing === undefined
                ? {
                      schemaVersion: ACCOUNT_SCHEMA_VERSION,
                      customerId: this.random.newId('CustomerId'),
                      phoneNumber: phoneNumber.international,
                      firstName: null,
                      lastName: null,
                      createdAt: toIsoTime(now),
                      sessionIds: [sessionId],
                  }
                : { ...existing, sessionIds: [...existing.sessionIds, sessionId] };
        await this.accounts.put(account);
        const profile = profileOf(account);
        const session = Session.create({
            sessionId,
            customerId: profile.customerId,
            phoneNumber,
            startedAt: now,
        });
        return { session, profile, isNewCustomer: existing === undefined };
    }
}
