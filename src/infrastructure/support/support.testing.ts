import type { IMessageArrival } from '../../application-core/support/message-arrival';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { ManualScheduler } from '../../application-core/system/time/manual-scheduler.testing';
import type { CustomerId } from '../../domain/account/customer-id';
import { Session } from '../../domain/account/session';
import { toSessionId } from '../../domain/account/session-id';
import { PhoneNumber } from '../../domain/system/albania/phone-number';
import { dummyInternational, DummyMobile } from '../../domain/system/albania/dummy-phone-numbers';
import { IndexedDbSessionStore } from '../account/indexed-db-session-store';
import type { IPersistedAccount } from '../account/persisted-account';
import { ACCOUNTS_STORE, DEMO_CUSTOMER_ID } from '../account/persisted-account';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { FakeSupportChatApi } from './fake-support-chat-api';
import { DEMO_SNAPSHOT, StubOrdersApi } from './stub-orders.testing';

/** The storage a test fake backend is over. */
type StorageFactory = ITestFakeBackend['factory'];

/** How many fractions the random source cycles through: enough for 32 different IDs. */
const FRACTION_COUNT = 32;

/** Fractions that make a different ID each time, for the first 32 IDs. */
const FRACTIONS = Array.from({ length: FRACTION_COUNT }, (_, index) => index / FRACTION_COUNT);

/** The Support fake over a fake backend, with what it uses, for a test. */
export interface ITestSupport {
    readonly backend: IndexedDbFakeBackendData;
    readonly factory: StorageFactory;
    readonly clock: ManualClock;
    readonly scheduler: ManualScheduler;
    readonly orders: StubOrdersApi;
    readonly sessions: IndexedDbSessionStore;
    readonly support: FakeSupportChatApi;
}

/**
 * The Support fake over a fresh fake backend, or the storage given, as after a restart; its
 * clock starts at the time given, or the manual clock's start. The demo order is known.
 */
export function testSupport(factory?: StorageFactory, clock = new ManualClock()): ITestSupport {
    const fake = testFakeBackend(factory);
    const scheduler = new ManualScheduler(clock);
    const random = new FixedRandomSource(FRACTIONS);
    const orders = new StubOrdersApi().has(DEMO_SNAPSHOT);
    const sessions = new IndexedDbSessionStore(fake.backend);
    const support = new FakeSupportChatApi(
        fake.backend,
        sessions,
        orders,
        clock,
        scheduler,
        random,
    );
    return {
        backend: fake.backend,
        factory: fake.factory,
        clock,
        scheduler,
        orders,
        sessions,
        support,
    };
}

/** Signs a customer in, the demo customer unless told otherwise, as the Account fake would. */
export async function signIn(
    { backend, sessions, clock }: ITestSupport,
    customerId: CustomerId = DEMO_CUSTOMER_ID,
): Promise<void> {
    const sessionId = toSessionId(`session-of-${customerId}`);
    const accounts = backend.store(ACCOUNTS_STORE);
    await accounts.update(customerId, (current): IPersistedAccount => ({
        schemaVersion: 1,
        customerId,
        phoneNumber: dummyInternational(DummyMobile.DemoCustomer),
        firstName: null,
        lastName: null,
        createdAt: '2026-11-01T09:00:00.000Z',
        ...current,
        sessionIds: [sessionId],
    }));
    const phoneNumber = PhoneNumber.create({
        international: dummyInternational(DummyMobile.DemoCustomer),
    });
    const startedAt = clock.now();
    const session = Session.create({ sessionId, customerId, phoneNumber, startedAt });
    await sessions.saveSession(session);
}

/** Watches a Support fake's messages, keeping each arrival in a list. */
export function arrivalsOf(support: FakeSupportChatApi): readonly IMessageArrival[] {
    const arrivals: IMessageArrival[] = [];
    support.watchMessages((arrival) => {
        arrivals.push(arrival);
    });
    return arrivals;
}
