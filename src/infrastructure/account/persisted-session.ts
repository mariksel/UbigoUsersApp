import { toCustomerId } from '../../domain/account/customer-id';
import { Session } from '../../domain/account/session';
import { toSessionId } from '../../domain/account/session-id';
import { PhoneNumber } from '../../domain/system/albania/phone-number';
import { isWellFormedId } from '../../domain/system/ids/branded-id';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IPersistedRecord, IStoreDefinition } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { fromIsoTime, isIsoTime, toIsoTime } from '../system/time/iso-time';
import { isKeptPhoneNumber } from './kept-phone-number';

/** The schema version the `session` store's record is written at. */
export const SESSION_SCHEMA_VERSION = 1;
/** The key of the one session the device keeps. */
export const SESSION_KEY = 'current';

/** The session, as the device's `session` store keeps it. */
export interface IPersistedSession extends IPersistedRecord {
    /** Always {@link SESSION_KEY}: there is one session at a time. */
    readonly key: typeof SESSION_KEY;
    /** The session's ID. */
    readonly sessionId: string;
    /** The signed-in customer's ID. */
    readonly customerId: string;
    /** The phone number signed in with, with +355 and no spaces. */
    readonly phoneNumber: string;
    /** When the customer signed in, ISO-8601 UTC. */
    readonly startedAt: string;
}

const isId = (value: unknown): value is string =>
    typeof value === 'string' && isWellFormedId(value);

/** Whether a stored value is a session as this release writes it. */
function isPersistedSession(value: unknown): value is IPersistedSession {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === SESSION_SCHEMA_VERSION &&
        value['key'] === SESSION_KEY &&
        isId(value['sessionId']) &&
        isId(value['customerId']) &&
        isKeptPhoneNumber(value['phoneNumber']) &&
        isIsoTime(value['startedAt'])
    );
}

/**
 * The device's `session` store (docs/design/data/persistence.md#data-ownership): who is signed in,
 * one at a time. Empty at first and after a reset; an unreadable session is dropped, which signs
 * the customer out.
 */
export const SESSION_STORE: IStoreDefinition<IPersistedSession> = {
    database: StorageDatabase.Device,
    name: 'session',
    schemaVersion: SESSION_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (session) => session.key,
    seed: () => [],
    migrations: [],
    isRecord: isPersistedSession,
};

/** A session as the device keeps it. */
export function toPersistedSession(session: Session): IPersistedSession {
    return {
        schemaVersion: SESSION_SCHEMA_VERSION,
        key: SESSION_KEY,
        sessionId: session.sessionId,
        customerId: session.customerId,
        phoneNumber: session.phoneNumber.international,
        startedAt: toIsoTime(session.startedAt),
    };
}

/** A kept session, as the app uses it. */
export function fromPersistedSession(persisted: IPersistedSession): Session {
    return Session.create({
        sessionId: toSessionId(persisted.sessionId),
        customerId: toCustomerId(persisted.customerId),
        phoneNumber: PhoneNumber.create({ international: persisted.phoneNumber }),
        startedAt: fromIsoTime(persisted.startedAt),
    });
}
