import { Profile } from '../../domain/account/profile';
import { PersonName } from '../../domain/account/person-name';
import type { CustomerId } from '../../domain/account/customer-id';
import { toCustomerId } from '../../domain/account/customer-id';
import { PhoneNumber } from '../../domain/system/albania/phone-number';
import { dummyInternational, DummyMobile } from '../../domain/system/albania/dummy-phone-numbers';
import { isWellFormedId } from '../../domain/system/ids/branded-id';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IPersistedRecord, IStoreDefinition } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';
import { isKeptPhoneNumber } from './kept-phone-number';

/** The schema version the `accounts` store's records are written at. */
export const ACCOUNT_SCHEMA_VERSION = 1;

/** A customer's account, as the fake backend's `accounts` store keeps it. */
export interface IPersistedAccount extends IPersistedRecord {
    /** The customer's ID, the store's key. */
    readonly customerId: string;
    /** The phone number signed in with, with +355 and no spaces. */
    readonly phoneNumber: string;
    /** The first name, or null until it is given. */
    readonly firstName: string | null;
    /** The last name, or null until it is given. */
    readonly lastName: string | null;
    /** When the account was made, ISO-8601 UTC. */
    readonly createdAt: string;
    /** The sessions signed in to it and not yet ended. */
    readonly sessionIds: readonly string[];
}

/** The demo customer's ID, seeded with the sample data. */
export const DEMO_CUSTOMER_ID: CustomerId = toCustomerId('demo-customer');

/** The demo customer's dummy phone number, in international form, ending 0001. */
export const DEMO_PHONE_NUMBER = dummyInternational(DummyMobile.DemoCustomer);

/**
 * The demo customer (docs/design/integrations/fake-backend.md#sample-data): the dummy number
 * ending 0001, Demo Customer, with no session.
 */
const DEMO_ACCOUNT: IPersistedAccount = {
    schemaVersion: ACCOUNT_SCHEMA_VERSION,
    customerId: DEMO_CUSTOMER_ID,
    phoneNumber: DEMO_PHONE_NUMBER,
    firstName: 'Demo',
    lastName: 'Customer',
    createdAt: '2026-11-01T09:00:00.000Z',
    sessionIds: [],
};

/**
 * The demo customer's sample friends (I02-E08-026), each with an account, as a friend needs to
 * join a group order (FND-75): Demo's controls have them join and add items, and one of them
 * bought the sample gift cards. Their names and numbers are obviously dummy (FND-94).
 */
export const SampleFriendId = {
    Ana: toCustomerId('sample-friend-ana'),
    Besnik: toCustomerId('sample-friend-besnik'),
} as const;

/** A sample friend's account, made with the demo customer's, with no session. */
const friendAccount = (
    customerId: CustomerId,
    firstName: string,
    phone: string,
): IPersistedAccount => ({
    schemaVersion: ACCOUNT_SCHEMA_VERSION,
    customerId,
    phoneNumber: phone,
    firstName,
    lastName: 'Demo',
    createdAt: '2026-11-01T09:00:00.000Z',
    sessionIds: [],
});

/** The sample friends' dummy phone numbers, in international form, ending 0002 and 0003. */
const ANA_PHONE_NUMBER = dummyInternational(DummyMobile.Ana);
const BESNIK_PHONE_NUMBER = dummyInternational(DummyMobile.Besnik);

const SAMPLE_FRIENDS: readonly IPersistedAccount[] = [
    friendAccount(SampleFriendId.Ana, 'Ana', ANA_PHONE_NUMBER),
    friendAccount(SampleFriendId.Besnik, 'Besnik', BESNIK_PHONE_NUMBER),
];

const isText = (value: unknown): value is string => typeof value === 'string';

/** Whether a stored name is a name, or null, as the profile takes it. */
function isNamePart(value: unknown): value is string | null {
    return value === null || (isText(value) && value !== '' && value === value.trim());
}

const isIdList = (value: unknown): value is readonly string[] =>
    Array.isArray(value) && value.every((item) => isText(item) && isWellFormedId(item));

/** Whether a stored value is an account as this release writes it. */
function isPersistedAccount(value: unknown): value is IPersistedAccount {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === ACCOUNT_SCHEMA_VERSION &&
        isText(value['customerId']) &&
        isWellFormedId(value['customerId']) &&
        isKeptPhoneNumber(value['phoneNumber']) &&
        isNamePart(value['firstName']) &&
        isNamePart(value['lastName']) &&
        (value['firstName'] === null) === (value['lastName'] === null) &&
        isIsoTime(value['createdAt']) &&
        isIdList(value['sessionIds'])
    );
}

/**
 * The fake backend's `accounts` store (docs/design/data/persistence.md#data-ownership): each
 * customer's account and profile, seeded with the demo customer and the sample friends.
 */
export const ACCOUNTS_STORE: IStoreDefinition<IPersistedAccount> = {
    database: StorageDatabase.FakeBackend,
    name: 'accounts',
    schemaVersion: ACCOUNT_SCHEMA_VERSION,
    seedVersion: 2,
    keyOf: (account) => account.customerId,
    seed: () => [DEMO_ACCOUNT, ...SAMPLE_FRIENDS],
    migrations: [],
    isRecord: isPersistedAccount,
};

/** A stored account's profile. */
export function profileOf(account: IPersistedAccount): Profile {
    const customerId = toCustomerId(account.customerId);
    const phoneNumber = PhoneNumber.create({ international: account.phoneNumber });
    const name =
        account.firstName === null || account.lastName === null
            ? null
            : PersonName.create({ firstName: account.firstName, lastName: account.lastName });
    return Profile.create({ customerId, phoneNumber, name });
}
