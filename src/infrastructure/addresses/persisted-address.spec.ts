import { describe, expect, it } from 'vitest';

import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { ADDRESSES_STORE } from './persisted-address';
import type { IPersistedDeviceAddresses } from './persisted-device-addresses';
import { DEVICE_ADDRESSES_KEY, DEVICE_ADDRESSES_STORE } from './persisted-device-addresses';

const SEED = { now: MANUAL_CLOCK_START };
const [HOME] = ADDRESSES_STORE.seed(SEED);
const DEVICE: IPersistedDeviceAddresses = {
    schemaVersion: 1,
    key: DEVICE_ADDRESSES_KEY,
    current: HOME!,
    addedBeforeSignIn: [HOME!],
};

describe('a kept saved address', () => {
    it("is the demo customer's Home, seeded, keyed by its ID", () => {
        const isRecord = ADDRESSES_STORE.isRecord(HOME);
        const key = ADDRESSES_STORE.keyOf(HOME!);

        expect(isRecord).toBe(true);
        expect(key).toBe('demo-home');
    });

    it('may carry the idempotency key it was saved with', () => {
        const added = { ...HOME, idempotencyKey: 'key-1' };

        const isRecord = ADDRESSES_STORE.isRecord(added);

        expect(isRecord).toBe(true);
    });

    it.each([
        ['nothing', null],
        ['another schema version', { ...HOME, schemaVersion: 2 }],
        ['a malformed owner', { ...HOME, owner: 'no one' }],
        ['a malformed idempotency key', { ...HOME, idempotencyKey: 3 }],
        ['a time that is not ISO-8601', { ...HOME, savedAt: 'today' }],
        ['a malformed ID', { ...HOME, addressId: '' }],
        ['a latitude that is not a number', { ...HOME, latitude: '41.3' }],
        ['a city not among the 16', { ...HOME, city: 'Rome' }],
        ['a street that is not text', { ...HOME, street: null }],
        ['a floor that is not text', { ...HOME, floor: 2 }],
        ['an empty street, which no address has', { ...HOME, street: '' }],
        ['a position off the globe', { ...HOME, latitude: 200 }],
    ])('is unreadable with %s', (_case, value) => {
        const isRecord = ADDRESSES_STORE.isRecord(value);

        expect(isRecord).toBe(false);
    });
});

describe("the device's kept addresses", () => {
    it('start with none, kept in one record', () => {
        const seeded = DEVICE_ADDRESSES_STORE.seed(SEED);
        const key = DEVICE_ADDRESSES_STORE.keyOf(DEVICE);
        const isRecord = DEVICE_ADDRESSES_STORE.isRecord(DEVICE);

        expect(seeded).toEqual([]);
        expect(key).toBe(DEVICE_ADDRESSES_KEY);
        expect(isRecord).toBe(true);
    });

    it.each([
        ['nothing', null],
        ['another schema version', { ...DEVICE, schemaVersion: 2 }],
        ['another key', { ...DEVICE, key: 'phone' }],
        ['an unreadable current address', { ...DEVICE, current: { street: '' } }],
        ['a list that is not a list', { ...DEVICE, addedBeforeSignIn: HOME }],
        ['an unreadable address in the list', { ...DEVICE, addedBeforeSignIn: [{}] }],
    ])('are unreadable with %s', (_case, value) => {
        const isRecord = DEVICE_ADDRESSES_STORE.isRecord(value);

        expect(isRecord).toBe(false);
    });
});
