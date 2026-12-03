import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import type { ISmsMessage } from '../../application-core/account/sms-message';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IAccountDeletionHook } from './account-deletion-hook';
import { FakeAuthApi } from './fake-auth-api';
import { FakeProfileApi } from './fake-profile-api';
import { FakeSmsInbox } from './fake-sms-inbox';
import { IndexedDbSessionStore } from './indexed-db-session-store';

const DIGIT_COUNT = 10;
const HALF = 0.5;

/** The fractions that draw the sign-in code 482913, then go on drawing IDs. */
export const CODE_482913: readonly number[] = Array.from(
    '482913',
    (digit) => (Number(digit) + HALF) / DIGIT_COUNT,
);

/** The Account fakes over a fresh fake backend, with a manual clock and a fixed random source. */
export interface ITestAccount {
    readonly backend: IndexedDbFakeBackendData;
    readonly factory: IDBFactory;
    readonly clock: ManualClock;
    readonly inbox: FakeSmsInbox;
    readonly received: readonly ISmsMessage[];
    readonly sessions: IndexedDbSessionStore;
    readonly auth: FakeAuthApi;
    readonly profiles: FakeProfileApi;
}

/** The Account fakes for a test, over the storage given or a fresh one. */
export function testAccount(
    hooks: readonly IAccountDeletionHook[] = [],
    factory?: IDBFactory,
): ITestAccount {
    const fake = testFakeBackend(factory);
    const clock = new ManualClock();
    const random = new FixedRandomSource(CODE_482913);
    const inbox = new FakeSmsInbox();
    const received: ISmsMessage[] = [];
    inbox.watch((message) => {
        received.push(message);
    });
    const sessions = new IndexedDbSessionStore(fake.backend);
    const auth = new FakeAuthApi(fake.backend, clock, random, inbox, sessions);
    const profiles = new FakeProfileApi(fake.backend, sessions, hooks);
    return {
        backend: fake.backend,
        factory: fake.factory,
        clock,
        inbox,
        received,
        sessions,
        auth,
        profiles,
    };
}
