import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { ManualScheduler } from '../../application-core/system/time/manual-scheduler.testing';
import type { CustomerId } from '../../domain/account/customer-id';
import { Session } from '../../domain/account/session';
import { toSessionId } from '../../domain/account/session-id';
import { PhoneNumber } from '../../domain/system/albania/phone-number';
import { dummyInternational, DummyMobile } from '../../domain/system/albania/dummy-phone-numbers';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { IndexedDbSessionStore } from '../account/indexed-db-session-store';
import type { IPersistedAccount } from '../account/persisted-account';
import { ACCOUNTS_STORE, DEMO_CUSTOMER_ID } from '../account/persisted-account';
import { FakeSignedInCustomer } from '../account/signed-in-customer';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { CARD_PAYMENTS_STORE } from './card-payments-store';
import { FakeCardPaymentsApi } from './fake-card-payments-api';
import type { IPersistedCardPayment } from './persisted-card-payment';
import { SamplePaymentId } from './sample-cards';

/** The storage a test fake backend is over. */
export type StorageFactory = ITestFakeBackend['factory'];

/** How many fractions the random source cycles through: enough for 32 different IDs. */
const FRACTION_COUNT = 32;

/** Fractions that make a different ID each time, for the first 32 IDs. */
export const ID_FRACTIONS: readonly number[] = Array.from(
    { length: FRACTION_COUNT },
    (_, index) => index / FRACTION_COUNT,
);

/** The Payments fake over a fake backend, with what it uses, for a test. */
export interface ITestPayments {
    readonly backend: IndexedDbFakeBackendData;
    readonly factory: StorageFactory;
    readonly clock: ManualClock;
    readonly scheduler: ManualScheduler;
    readonly random: FixedRandomSource;
    readonly sessions: IndexedDbSessionStore;
    readonly signedIn: FakeSignedInCustomer;
    readonly payments: FakeCardPaymentsApi;
}

/**
 * The Payments fake over a fresh fake backend, or the storage given, as after a restart, with a
 * manual clock and its scheduler, and a random source that makes a different ID each time. No
 * one is signed in.
 */
export function testPayments(factory?: StorageFactory, clock = new ManualClock()): ITestPayments {
    const fake = testFakeBackend(factory);
    const random = new FixedRandomSource(ID_FRACTIONS);
    const sessions = new IndexedDbSessionStore(fake.backend);
    const signedIn = new FakeSignedInCustomer(fake.backend, sessions);
    const scheduler = new ManualScheduler(clock);
    const payments = new FakeCardPaymentsApi(fake.backend, signedIn, clock, random, scheduler);
    return {
        backend: fake.backend,
        factory: fake.factory,
        clock,
        scheduler,
        random,
        sessions,
        signedIn,
        payments,
    };
}

/** What signing in needs: the fake backend, the device's session store and the clock. */
export interface ISignInContext {
    readonly backend: IndexedDbFakeBackendData;
    readonly sessions: IndexedDbSessionStore;
    readonly clock: ManualClock;
}

/** Signs a customer in, the demo customer unless told otherwise, as the Account fake would. */
export async function signIn(
    { backend, sessions, clock }: ISignInContext,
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

/** Signs whoever is signed in out, as the Account fake would. */
export async function signOut({ sessions }: ISignInContext): Promise<void> {
    await sessions.clearSession();
}

/** A result's value; a failure fails the test, saying its code. */
export function valueOf<TValue>(result: Result<TValue, FailureCode>): TValue {
    if (!result.isOk) {
        throw new Error(`Expected a success, not ${result.code}.`);
    }
    return result.value;
}

const SAMPLE_PAYMENT_IDS: readonly string[] = Object.values(SamplePaymentId);

/** The card payments the tests made: those stored, leaving out the sample data's. */
export async function paymentsMadeIn(
    backend: IndexedDbFakeBackendData,
): Promise<readonly IPersistedCardPayment[]> {
    const stored = await backend.store(CARD_PAYMENTS_STORE).getAll();
    return stored.filter((record) => !SAMPLE_PAYMENT_IDS.includes(record.paymentId));
}
