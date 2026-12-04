import { describe, expect, it, vi } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import { AuthFailure } from '../../application-core/account/auth-failure';
import type { ISignIn } from '../../application-core/account/sign-in';
import type { CustomerId } from '../../domain/account/customer-id';
import { PersonName } from '../../domain/account/person-name';
import { SignInCode } from '../../domain/account/sign-in-code';
import { PhoneNumber } from '../../domain/system/albania/phone-number';
import { dummyInternational, DummyMobile } from '../../domain/system/albania/dummy-phone-numbers';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { Duration } from '../../domain/system/time/duration';
import type { IAccountDeletionHook } from './account-deletion-hook';
import type { ITestAccount } from './account.testing';
import { testAccount } from './account.testing';
import { DEMO_CUSTOMER_ID } from './persisted-account';
import { FakeSignedInCustomer } from './signed-in-customer';

const DEMO_PHONE = PhoneNumber.create({
    international: dummyInternational(DummyMobile.DemoCustomer),
});
const NEW_PHONE = PhoneNumber.create({
    international: dummyInternational({ ...DummyMobile.Other, operator: '67' }),
});
const CODE = SignInCode.create({ digits: '482913' });
const WRONG = SignInCode.create({ digits: '000000' });

/** Signs a number in with the code the SMS brought, and keeps the session. */
async function signedIn(account: ITestAccount, phone: PhoneNumber): Promise<ISignIn> {
    await account.auth.requestCode(phone);
    const code = account.inbox.lastMessage()!.code;
    const result = await account.auth.verifyCode(phone, code);
    if (!result.isOk) {
        throw new Error(`Expected to sign in, not ${result.code}.`);
    }
    await account.sessions.saveSession(result.value.session);
    return result.value;
}

/** A deletion hook that records whom it erased. */
interface IRecordingHook extends IAccountDeletionHook {
    readonly erased: CustomerId[];
}

/** A deletion hook that answers as told and records whom it erased. */
function hook(hasActiveOrder: boolean): IRecordingHook {
    const erased: CustomerId[] = [];
    return {
        erased,
        hasActiveOrder: (): Promise<boolean> => Promise.resolve(hasActiveOrder),
        eraseCustomer: (customerId): Promise<void> => {
            erased.push(customerId);
            return Promise.resolve();
        },
    };
}

describe('asking for a sign-in code', () => {
    it('shows the code on screen as a simulated SMS', async () => {
        const account = testAccount();

        await account.auth.requestCode(NEW_PHONE);

        const [message] = account.received;
        expect(account.received).toHaveLength(1);
        expect(message?.code.digits).toBe('482913');
        expect(message?.phoneNumber).toEqual(NEW_PHONE);
        expect(message?.isSimulated).toBe(true);
    });

    it('stops showing codes to a screen that stopped watching', async () => {
        const account = testAccount();
        const seen: string[] = [];
        const subscription = account.inbox.watch((message) => {
            seen.push(message.code.digits);
        });
        subscription.stop();

        await account.auth.requestCode(NEW_PHONE);

        expect(seen).toEqual([]);
        expect(account.received).toHaveLength(1);
    });

    it('keeps the last SMS for Demo to show again', async () => {
        const account = testAccount();

        await account.auth.requestCode(NEW_PHONE);

        const last = account.inbox.lastMessage();
        expect(last?.code.digits).toBe('482913');
    });

    it('says when the code expires and when a new one can be asked for', async () => {
        const account = testAccount();
        const now = account.clock.now();

        const result = await account.auth.requestCode(NEW_PHONE);

        const lifetime = Duration.ofMinutes(5);
        const resendWait = Duration.ofSeconds(30);
        const expiresAt = now.plus(lifetime);
        const canResendAt = now.plus(resendWait);
        expect(result).toMatchObject({ isOk: true, value: { expiresAt, canResendAt } });
    });

    it('is refused again within 30 seconds', async () => {
        const account = testAccount();
        await account.auth.requestCode(NEW_PHONE);
        const wait = Duration.ofSeconds(29);
        account.clock.advanceBy(wait);

        const result = await account.auth.requestCode(NEW_PHONE);

        expect(result).toEqual({ isOk: false, code: AuthFailure.ResendTooSoon });
    });

    it('sends a new code after 30 seconds', async () => {
        const account = testAccount();
        await account.auth.requestCode(NEW_PHONE);
        const wait = Duration.ofSeconds(30);
        account.clock.advanceBy(wait);

        const result = await account.auth.requestCode(NEW_PHONE);

        expect(result.isOk).toBe(true);
        expect(account.received).toHaveLength(2);
    });

    it('fails when Demo makes the next call fail', async () => {
        const account = testAccount();
        account.backend.failNextCall();

        const result = await account.auth.requestCode(NEW_PHONE);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(account.received).toHaveLength(0);
    });
});

describe('verifying a sign-in code', () => {
    it('makes an account for a new number, with no name yet', async () => {
        const account = testAccount();

        const signIn = await signedIn(account, NEW_PHONE);

        expect(signIn.isNewCustomer).toBe(true);
        expect(signIn.profile.name).toBeNull();
        expect(signIn.profile.phoneNumber).toEqual(NEW_PHONE);
        expect(signIn.session.customerId).toBe(signIn.profile.customerId);
    });

    it('signs the demo customer in to the seeded account', async () => {
        const account = testAccount();

        const signIn = await signedIn(account, DEMO_PHONE);

        const name = signIn.profile.name?.full();
        expect(signIn.isNewCustomer).toBe(false);
        expect(signIn.profile.customerId).toBe(DEMO_CUSTOMER_ID);
        expect(name).toBe('Demo Customer');
    });

    it('signs in to the same account the next time', async () => {
        const account = testAccount();
        const first = await signedIn(account, NEW_PHONE);
        const wait = Duration.ofMinutes(1);
        account.clock.advanceBy(wait);

        const second = await signedIn(account, NEW_PHONE);

        expect(second.isNewCustomer).toBe(false);
        expect(second.profile.customerId).toBe(first.profile.customerId);
        expect(second.session.sessionId).not.toBe(first.session.sessionId);
    });

    it('refuses a code that was never sent', async () => {
        const account = testAccount();

        const result = await account.auth.verifyCode(NEW_PHONE, CODE);

        expect(result).toEqual({ isOk: false, code: AuthFailure.NoCodeSent });
    });

    it('refuses a wrong code, and lets the customer try again', async () => {
        const account = testAccount();
        await account.auth.requestCode(NEW_PHONE);

        const wrong = await account.auth.verifyCode(NEW_PHONE, WRONG);
        const right = await account.auth.verifyCode(NEW_PHONE, CODE);

        expect(wrong).toEqual({ isOk: false, code: AuthFailure.WrongCode });
        expect(right.isOk).toBe(true);
    });

    it('uses the code up at the third wrong try', async () => {
        const account = testAccount();
        await account.auth.requestCode(NEW_PHONE);
        await account.auth.verifyCode(NEW_PHONE, WRONG);
        await account.auth.verifyCode(NEW_PHONE, WRONG);

        const third = await account.auth.verifyCode(NEW_PHONE, WRONG);
        const right = await account.auth.verifyCode(NEW_PHONE, CODE);

        expect(third).toEqual({ isOk: false, code: AuthFailure.TooManyTries });
        expect(right).toEqual({ isOk: false, code: AuthFailure.TooManyTries });
    });

    it('refuses the code after 5 minutes', async () => {
        const account = testAccount();
        await account.auth.requestCode(NEW_PHONE);
        const wait = Duration.ofMinutes(5);
        account.clock.advanceBy(wait);

        const result = await account.auth.verifyCode(NEW_PHONE, CODE);

        expect(result).toEqual({ isOk: false, code: AuthFailure.CodeExpired });
    });

    it('accepts a code used only once', async () => {
        const account = testAccount();
        await signedIn(account, NEW_PHONE);

        const again = await account.auth.verifyCode(NEW_PHONE, CODE);

        expect(again).toEqual({ isOk: false, code: AuthFailure.NoCodeSent });
    });

    it('fails when Demo makes the next call fail', async () => {
        const account = testAccount();
        await account.auth.requestCode(NEW_PHONE);
        account.backend.failNextCall();

        const result = await account.auth.verifyCode(NEW_PHONE, CODE);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });

    it('forgets the codes sent, and the last SMS, at a reset', async () => {
        const account = testAccount();
        await account.auth.requestCode(NEW_PHONE);

        await account.backend.reset();

        const result = await account.auth.verifyCode(NEW_PHONE, CODE);
        const last = account.inbox.lastMessage();
        expect(result).toEqual({ isOk: false, code: AuthFailure.NoCodeSent });
        expect(last).toBeUndefined();
    });
});

describe('the session', () => {
    it('survives a restart', async () => {
        const account = testAccount();
        const signIn = await signedIn(account, NEW_PHONE);
        await account.backend.close();

        const restarted = testAccount([], account.factory);
        const session = await restarted.sessions.readSession();

        expect(session).toEqual(signIn.session);
    });

    it('is none before signing in', async () => {
        const account = testAccount();

        const session = await account.sessions.readSession();

        expect(session).toBeNull();
    });

    it('is forgotten when cleared', async () => {
        const account = testAccount();
        await signedIn(account, NEW_PHONE);

        await account.sessions.clearSession();

        const session = await account.sessions.readSession();
        expect(session).toBeNull();
    });

    it('ends at sign-out, so the backend refuses it', async () => {
        const account = testAccount();
        await signedIn(account, DEMO_PHONE);

        const signOut = await account.auth.signOut();

        const profile = await account.profiles.readProfile();
        expect(signOut).toEqual({ isOk: true, value: null });
        expect(profile).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it.each([
        ['no one is signed in', false],
        ['the session has ended', true],
    ])('cannot sign out when %s', async (_case, isSignedIn) => {
        const account = testAccount();
        await (isSignedIn ? signedIn(account, DEMO_PHONE) : Promise.resolve());
        await account.auth.endAllSessions();

        const result = await account.auth.signOut();

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it("ends with Demo's control, as an expired session would", async () => {
        const account = testAccount();
        await signedIn(account, NEW_PHONE);

        await account.auth.endAllSessions();

        const profile = await account.profiles.readProfile();
        expect(profile).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('cannot sign out when Demo makes the next call fail', async () => {
        const account = testAccount();
        await signedIn(account, NEW_PHONE);
        account.backend.failNextCall();

        const result = await account.auth.signOut();

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});

describe('the profile', () => {
    it("is the signed-in customer's", async () => {
        const account = testAccount();
        await signedIn(account, DEMO_PHONE);

        const result = await account.profiles.readProfile();

        expect(result).toMatchObject({
            isOk: true,
            value: { customerId: DEMO_CUSTOMER_ID, phoneNumber: DEMO_PHONE },
        });
    });

    it('takes a new name, kept by the backend', async () => {
        const account = testAccount();
        await signedIn(account, NEW_PHONE);
        const name = PersonName.create({ firstName: 'Ana', lastName: 'Hoxha' });

        await account.profiles.rename(name);

        const result = await account.profiles.readProfile();
        const kept = result.isOk ? result.value.name?.full() : undefined;
        expect(kept).toBe('Ana Hoxha');
    });

    it('cannot be renamed without a session', async () => {
        const account = testAccount();
        const name = PersonName.create({ firstName: 'Ana', lastName: 'Hoxha' });

        const result = await account.profiles.rename(name);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('cannot be read when Demo makes the next call fail', async () => {
        const account = testAccount();
        await signedIn(account, DEMO_PHONE);
        account.backend.failNextCall();

        const result = await account.profiles.readProfile();

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});

describe('deleting the account', () => {
    it("removes it with the other fakes' data of the customer", async () => {
        const orders = hook(false);
        const addresses = hook(false);
        const account = testAccount([orders, addresses]);
        await signedIn(account, DEMO_PHONE);

        const result = await account.profiles.deleteAccount();

        const signInAgain = await signedIn(account, DEMO_PHONE);
        expect(result).toEqual({ isOk: true, value: null });
        expect(addresses.erased).toEqual([DEMO_CUSTOMER_ID]);
        expect(signInAgain.isNewCustomer).toBe(true);
    });

    it('is refused while an order is in progress', async () => {
        const orders = hook(true);
        const addresses = hook(false);
        const account = testAccount([orders, addresses]);
        await signedIn(account, DEMO_PHONE);

        const result = await account.profiles.deleteAccount();

        const profile = await account.profiles.readProfile();
        expect(result).toEqual({ isOk: false, code: AccountFailure.OrderActive });
        expect(addresses.erased).toEqual([]);
        expect(profile.isOk).toBe(true);
    });

    it('is refused without a session', async () => {
        const erase = vi.fn();
        const account = testAccount([{ hasActiveOrder: vi.fn(), eraseCustomer: erase }]);

        const result = await account.profiles.deleteAccount();

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
        expect(erase).not.toHaveBeenCalled();
    });
});

describe('the signed-in customer, as other fakes know the caller', () => {
    it('is the customer whose session the device keeps', async () => {
        const account = testAccount();
        await signedIn(account, DEMO_PHONE);
        const customer = new FakeSignedInCustomer(account.backend, account.sessions);

        const customerId = await customer.customerId();

        expect(customerId).toBe(DEMO_CUSTOMER_ID);
    });

    it.each([
        ['no one is signed in', false],
        ['the session has ended', true],
    ])('is no one when %s', async (_case, isSignedIn) => {
        const account = testAccount();
        await (isSignedIn ? signedIn(account, DEMO_PHONE) : Promise.resolve());
        await account.auth.endAllSessions();
        const customer = new FakeSignedInCustomer(account.backend, account.sessions);

        const customerId = await customer.customerId();

        expect(customerId).toBeUndefined();
    });
});
