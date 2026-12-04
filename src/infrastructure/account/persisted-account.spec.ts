import { describe, expect, it } from 'vitest';

import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { ACCOUNTS_STORE } from './persisted-account';
import type { IPersistedSession } from './persisted-session';
import { SESSION_KEY, SESSION_STORE } from './persisted-session';
import {
    dummyInternational,
    DummyMobile,
    dummyNational,
} from '../../domain/system/albania/dummy-phone-numbers';

const SEED = { now: MANUAL_CLOCK_START };
const [DEMO] = ACCOUNTS_STORE.seed(SEED);

const SESSION: IPersistedSession = {
    schemaVersion: 1,
    key: SESSION_KEY,
    sessionId: 'session-1',
    customerId: 'demo-customer',
    phoneNumber: dummyInternational(DummyMobile.DemoCustomer),
    startedAt: '2026-11-01T09:00:00.000Z',
};

describe('a kept account', () => {
    it('is the demo customer, seeded, keyed by its ID', () => {
        const isRecord = ACCOUNTS_STORE.isRecord(DEMO);
        const key = ACCOUNTS_STORE.keyOf(DEMO!);

        expect(isRecord).toBe(true);
        expect(key).toBe('demo-customer');
    });

    it('may have no name yet', () => {
        const unnamed = { ...DEMO, firstName: null, lastName: null };

        const isRecord = ACCOUNTS_STORE.isRecord(unnamed);

        expect(isRecord).toBe(true);
    });

    it.each([
        ['nothing', null],
        ['another schema version', { ...DEMO, schemaVersion: 2 }],
        ['a malformed ID', { ...DEMO, customerId: 'not an id' }],
        [
            'a number not kept with +355',
            { ...DEMO, phoneNumber: `0${dummyNational(DummyMobile.DemoCustomer)}` },
        ],
        ['a first name without a last name', { ...DEMO, lastName: null }],
        ['an empty name', { ...DEMO, firstName: '' }],
        ['a name with spaces around it', { ...DEMO, firstName: ' Demo' }],
        ['a time that is not ISO-8601', { ...DEMO, createdAt: 'yesterday' }],
        ['sessions that are not a list', { ...DEMO, sessionIds: 'session-1' }],
        ['a malformed session ID', { ...DEMO, sessionIds: ['not an id'] }],
    ])('is unreadable with %s', (_case, value) => {
        const isRecord = ACCOUNTS_STORE.isRecord(value);

        expect(isRecord).toBe(false);
    });
});

describe('a kept session', () => {
    it('starts with none, and is keyed as the one current session', () => {
        const seeded = SESSION_STORE.seed(SEED);
        const key = SESSION_STORE.keyOf(SESSION);
        const isRecord = SESSION_STORE.isRecord(SESSION);

        expect(seeded).toEqual([]);
        expect(key).toBe(SESSION_KEY);
        expect(isRecord).toBe(true);
    });

    it.each([
        ['nothing', undefined],
        ['another schema version', { ...SESSION, schemaVersion: 0 }],
        ['another key', { ...SESSION, key: 'other' }],
        ['a malformed session ID', { ...SESSION, sessionId: 7 }],
        ['a malformed customer ID', { ...SESSION, customerId: '' }],
        ['a malformed number', { ...SESSION, phoneNumber: '+3556900' }],
        ['a time that is not ISO-8601', { ...SESSION, startedAt: 0 }],
    ])('is unreadable with %s', (_case, value) => {
        const isRecord = SESSION_STORE.isRecord(value);

        expect(isRecord).toBe(false);
    });
});
