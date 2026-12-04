import { AccountFailure } from '../../application-core/account/account-failure';
import { ProfileApi } from '../../application-core/account/profile-api';
import { SessionStore } from '../../application-core/account/session-store';
import type { ProfileFailure } from '../../application-core/account/profile-api';
import { toCustomerId } from '../../domain/account/customer-id';
import { PersonName } from '../../domain/account/person-name';
import { Profile } from '../../domain/account/profile';
import type { Session } from '../../domain/account/session';
import { PhoneNumber } from '../../domain/system/albania/phone-number';
import { dummyInternational, DummyMobile } from '../../domain/system/albania/dummy-phone-numbers';
import { fail, succeed } from '../../domain/system/results/result';
import type { Result } from '../../domain/system/results/result';

/** The demo customer's profile, as the fakes seed it. */
export const DEMO_PROFILE = Profile.create({
    customerId: toCustomerId('customer-demo'),
    phoneNumber: PhoneNumber.create({
        international: dummyInternational(DummyMobile.DemoCustomer),
    }),
    name: PersonName.create({ firstName: 'Arta', lastName: 'Hoxha' }),
});

/** A profile backend that answers with one result, for tests. */
export class StubProfileApi extends ProfileApi {
    constructor(private readonly answer: Result<Profile, ProfileFailure>) {
        super();
    }

    readProfile(): Promise<Result<Profile, ProfileFailure>> {
        return Promise.resolve(this.answer);
    }

    rename(): Promise<Result<Profile, ProfileFailure>> {
        return Promise.resolve(this.answer);
    }

    deleteAccount(): Promise<Result<null, typeof AccountFailure.SessionEnded>> {
        const signedOut = fail(AccountFailure.SessionEnded);
        return Promise.resolve(signedOut);
    }
}

/** A profile backend with the demo customer signed in. */
export function signedInProfileApi(): StubProfileApi {
    const read = succeed(DEMO_PROFILE);
    return new StubProfileApi(read);
}

/** A profile backend with no one signed in. */
export function signedOutProfileApi(): StubProfileApi {
    const read = fail(AccountFailure.SessionEnded);
    return new StubProfileApi(read);
}

/** A device that keeps no session: no one is signed in, and keeping one does nothing. */
export class SignedOutSessionStore extends SessionStore {
    readSession(): Promise<Session | null> {
        return Promise.resolve(null);
    }

    saveSession(): Promise<void> {
        return Promise.resolve();
    }

    clearSession(): Promise<void> {
        return Promise.resolve();
    }
}

/** What the account's screens and checkout need in a test of the routes: no one signed in. */
export const ACCOUNT_SCREEN_PROVIDERS = [
    { provide: ProfileApi, useFactory: signedOutProfileApi },
    { provide: SessionStore, useClass: SignedOutSessionStore },
] as const;
