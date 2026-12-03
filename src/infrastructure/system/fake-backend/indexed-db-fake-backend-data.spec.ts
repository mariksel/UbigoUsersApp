import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';

import { NetworkFailure } from '../../../domain/system/results/network-failure';
import { testFakeBackend } from './fake-backend.testing';
import { StorageDatabase } from './storage-database';
import {
    getRaw,
    noteV1,
    noteV2,
    notesStore,
    putRaw,
    type IPersistedNote,
} from './store-definition.testing';

const NOTES = notesStore();
const NOTES_V2 = notesStore({ schemaVersion: 2 });
const LATER = notesStore({ name: 'later' });
const OTHERS = notesStore({ name: 'others', seed: () => [] });
const DEVICE_NOTES = notesStore({
    database: StorageDatabase.Device,
    name: 'device-notes',
    seed: () => [],
});
const DEVICE_NOTES_V2 = {
    ...DEVICE_NOTES,
    schemaVersion: NOTES_V2.schemaVersion,
    migrations: NOTES_V2.migrations,
    isRecord: NOTES_V2.isRecord,
};
const OTHER_DEVICE = { ...DEVICE_NOTES, name: 'other-device' };

/** The ids of records, in the order given. */
const idsOf = (records: readonly IPersistedNote[]): readonly string[] =>
    records.map((record) => record.id);

describe('a registered store', () => {
    it('starts with its sample data', async () => {
        const { backend } = testFakeBackend();
        const notes = backend.store(NOTES);

        const records = await notes.getAll();

        expect(records).toEqual([noteV1('seeded', 'sample')]);
    });

    it('reads, puts and deletes records by key', async () => {
        const { backend } = testFakeBackend();
        const notes = backend.store(NOTES);
        const added = noteV1('added', 'hello');

        await notes.put(added);
        const found = await notes.get('added');
        await notes.delete('seeded');
        const missing = await notes.get('seeded');
        const all = await notes.getAll();

        expect(found).toEqual(added);
        expect(missing).toBeUndefined();
        expect(all).toEqual([added]);
    });

    it('keeps its data when the app is reloaded', async () => {
        const first = testFakeBackend();
        const notes = first.backend.store(NOTES);
        const added = noteV1('added', 'kept');
        await notes.put(added);
        await first.backend.close();
        const reloaded = testFakeBackend(first.factory);
        const notesAgain = reloaded.backend.store(NOTES);

        const records = await notesAgain.getAll();

        const ids = idsOf(records);
        expect(ids).toEqual(['added', 'seeded']);
    });

    it('updates a record in one step, and deletes it when the change gives nothing', async () => {
        const { backend } = testFakeBackend();
        const notes = backend.store(NOTES);

        const updated = await notes.update('seeded', (current) => ({
            ...current!,
            text: `${current!.text}, updated`,
        }));
        const removed = await notes.update('seeded', () => undefined);
        const after = await notes.get('seeded');

        expect(updated?.text).toBe('sample, updated');
        expect(removed).toBeUndefined();
        expect(after).toBeUndefined();
    });

    it('opens again with a store registered after it opened', async () => {
        const { backend } = testFakeBackend();
        const notes = backend.store(NOTES);
        await notes.getAll();
        const later = backend.store(LATER);

        const records = await later.getAll();
        const first = await notes.getAll();

        expect(records).toHaveLength(1);
        expect(first).toHaveLength(1);
    });

    it('gives a handle on the same store when its definition is registered again', async () => {
        const { backend } = testFakeBackend();
        const definition = notesStore();
        const first = backend.store(definition);
        const second = backend.store(definition);
        const added = noteV1('added', 'shared');

        await first.put(added);
        const found = await second.get('added');

        expect(found).toEqual(added);
    });

    it('refuses two different stores of one name', () => {
        const { backend } = testFakeBackend();
        backend.store(NOTES);
        const other = notesStore();

        const registering = (): unknown => backend.store(other);

        expect(registering).toThrow('Two different stores are named "notes"');
    });

    it.each([
        ['a schema version of 0', notesStore({ schemaVersion: 0 })],
        ['a seed version of 0', notesStore({ seedVersion: 0 })],
        ['the engine own store name', notesStore({ name: 'meta' })],
        ['an empty name', notesStore({ name: '' })],
    ])('refuses a definition with %s', (_case, definition) => {
        const { backend } = testFakeBackend();

        const registering = (): unknown => backend.store(definition);

        expect(registering).toThrow(RangeError);
    });
});

describe('a bug in a fake that writes', () => {
    it('throws on a record that fails its store check', async () => {
        const { backend } = testFakeBackend();
        const notes = backend.store(NOTES);
        const wrong = { ...noteV1('wrong', 'text'), schemaVersion: 2 };

        const putting = notes.put(wrong);

        await expect(putting).rejects.toThrow('fails its check');
    });

    it('throws on an update that changes the key', async () => {
        const { backend } = testFakeBackend();
        const notes = backend.store(NOTES);

        const updating = notes.update('seeded', () => noteV1('other', 'text'));

        await expect(updating).rejects.toThrow('changes its key');
    });

    it('throws on sample data that fails its check, leaving nothing changed', async () => {
        const { backend } = testFakeBackend();
        const wrong = { ...noteV1('seeded', 'text'), schemaVersion: 2 };
        const definition = notesStore({ seed: () => [wrong] });
        const notes = backend.store(definition);

        const reading = notes.getAll();

        await expect(reading).rejects.toThrow('sample data of the store "notes"');
    });

    it('throws on reading a record that fails its check', async () => {
        const { backend, factory } = testFakeBackend();
        const notes = backend.store(NOTES);
        await notes.getAll();
        await putRaw(factory, StorageDatabase.FakeBackend, 'notes', 'bad', { schemaVersion: 1 });

        const reading = notes.get('bad');

        await expect(reading).rejects.toThrow('fails its check');
    });
});

describe('writing several stores together', () => {
    it('makes every change in one step', async () => {
        const { backend } = testFakeBackend();
        const notes = backend.store(NOTES);
        const others = backend.store(OTHERS);
        const added = noteV1('added', 'together');

        await backend.write([others.putting(added), notes.deleting('seeded')]);
        const otherRecords = await others.getAll();
        const noteRecords = await notes.getAll();

        expect(otherRecords).toEqual([added]);
        expect(noteRecords).toEqual([]);
    });

    it('does nothing with no changes', async () => {
        const { backend } = testFakeBackend();

        const writing = backend.write([]);

        await expect(writing).resolves.toBeUndefined();
    });

    it('refuses changes in two databases', async () => {
        const { backend } = testFakeBackend();
        const notes = backend.store(NOTES);
        const device = backend.store(DEVICE_NOTES);
        const added = noteV1('added', 'device');

        const writing = backend.write([notes.deleting('seeded'), device.putting(added)]);

        await expect(writing).rejects.toThrow('one database');
    });
});

describe('a raised schema version', () => {
    it('runs its migration on the stored records, and writes them back', async () => {
        const first = testFakeBackend();
        const notes = first.backend.store(NOTES);
        const stored1 = noteV1('old', 'from version 1');
        await notes.put(stored1);
        await first.backend.close();
        const reloaded = testFakeBackend(first.factory);
        const notesV2 = reloaded.backend.store(NOTES_V2);

        const records = await notesV2.getAll();
        await reloaded.backend.close();
        const raw = await getRaw(first.factory, StorageDatabase.FakeBackend, 'notes', 'old');

        expect(records).toEqual([
            noteV2('old', 'from version 1', 'migrated'),
            noteV2('seeded', 'sample', 'migrated'),
        ]);
        const expected = noteV2('old', 'from version 1', 'migrated');
        expect(raw).toEqual(expected);
    });
});

describe('fake-backend data no migration can read', () => {
    it('makes the whole fake backend go back to its sample data, and says so', async () => {
        const first = testFakeBackend();
        const notes = first.backend.store(NOTES);
        const stored2 = noteV1('unreadable', 'refuse');
        await notes.put(stored2);
        await first.backend.close();
        const reloaded = testFakeBackend(first.factory);
        const listener = vi.fn<() => void>();
        reloaded.backend.afterReset(listener);
        const notesV2 = reloaded.backend.store(NOTES_V2);

        const records = await notesV2.getAll();

        const wasReset = reloaded.backend.wasResetForUnreadableData();
        expect(records).toEqual([noteV2('seeded', 'sample', 'seeded')]);
        expect(wasReset).toBe(true);
        expect(listener).toHaveBeenCalledOnce();
    });

    it('treats a store from a later release as unreadable', async () => {
        const first = testFakeBackend();
        const notesV2 = first.backend.store(NOTES_V2);
        const stored3 = noteV2('later', 'from version 2', 'kept');
        await notesV2.put(stored3);
        await first.backend.close();
        const reloaded = testFakeBackend(first.factory);
        const notes = reloaded.backend.store(NOTES);

        const records = await notes.getAll();

        const wasReset = reloaded.backend.wasResetForUnreadableData();
        expect(records).toEqual([noteV1('seeded', 'sample')]);
        expect(wasReset).toBe(true);
    });

    it('is not reported when nothing was unreadable', async () => {
        const { backend } = testFakeBackend();
        const notes = backend.store(NOTES);

        await notes.getAll();

        const wasReset = backend.wasResetForUnreadableData();
        expect(wasReset).toBe(false);
    });
});

describe('device data no migration can read', () => {
    it('is dropped, keeping the rest', async () => {
        const first = testFakeBackend();
        const device = first.backend.store(DEVICE_NOTES);
        const stored4 = noteV1('kept', 'readable');
        await device.put(stored4);
        const stored5 = noteV1('dropped', 'refuse');
        await device.put(stored5);
        await first.backend.close();
        const reloaded = testFakeBackend(first.factory);
        const deviceV2 = reloaded.backend.store(DEVICE_NOTES_V2);

        const records = await deviceV2.getAll();

        const wasReset = reloaded.backend.wasResetForUnreadableData();
        expect(records).toEqual([noteV2('kept', 'readable', 'migrated')]);
        expect(wasReset).toBe(false);
    });

    it('is emptied when a later release wrote it', async () => {
        const first = testFakeBackend();
        const deviceV2 = first.backend.store(DEVICE_NOTES_V2);
        const stored6 = noteV2('later', 'text', 'note');
        await deviceV2.put(stored6);
        await first.backend.close();
        const reloaded = testFakeBackend(first.factory);
        const device = reloaded.backend.store(DEVICE_NOTES);

        const records = await device.getAll();

        expect(records).toEqual([]);
    });
});

describe('new sample data', () => {
    it('replaces the fake backend data', async () => {
        const first = testFakeBackend();
        const notes = first.backend.store(NOTES);
        const stored7 = noteV1('added', 'old data');
        await notes.put(stored7);
        await first.backend.close();
        const reloaded = testFakeBackend(first.factory);
        const fresh = noteV1('fresh', 'new sample');
        const definition = notesStore({ seedVersion: 2, seed: () => [fresh] });
        const notesSeed2 = reloaded.backend.store(definition);

        const records = await notesSeed2.getAll();

        const wasReset = reloaded.backend.wasResetForUnreadableData();
        expect(records).toEqual([fresh]);
        expect(wasReset).toBe(false);
    });

    it('replaces only its own store of device data', async () => {
        const first = testFakeBackend();
        const device = first.backend.store(DEVICE_NOTES);
        const other = first.backend.store(OTHER_DEVICE);
        const kept = noteV1('kept', 'other');
        const stored8 = noteV1('old', 'old');
        await device.put(stored8);
        await other.put(kept);
        await first.backend.close();
        const reloaded = testFakeBackend(first.factory);
        const fresh = noteV1('fresh', 'new sample');
        const deviceSeed2 = reloaded.backend.store({
            ...DEVICE_NOTES,
            seedVersion: 2,
            seed: () => [fresh],
        });
        const otherAgain = reloaded.backend.store(OTHER_DEVICE);

        const records = await deviceSeed2.getAll();
        const otherRecords = await otherAgain.getAll();

        expect(records).toEqual([fresh]);
        expect(otherRecords).toEqual([kept]);
    });
});

describe('reset', () => {
    it('restores the sample data and empties the device data', async () => {
        const { backend } = testFakeBackend();
        const notes = backend.store(NOTES);
        const device = backend.store(DEVICE_NOTES);
        const stored9 = noteV1('added', 'gone after reset');
        await notes.put(stored9);
        await notes.delete('seeded');
        const stored10 = noteV1('session', 'gone after reset');
        await device.put(stored10);

        await backend.reset();
        const records = await notes.getAll();
        const deviceRecords = await device.getAll();

        expect(records).toEqual([noteV1('seeded', 'sample')]);
        expect(deviceRecords).toEqual([]);
    });

    it('also empties stores not registered since the app started', async () => {
        const first = testFakeBackend();
        const notes = first.backend.store(NOTES);
        const stored11 = noteV1('added', 'gone after reset');
        await notes.put(stored11);
        await first.backend.close();
        const reloaded = testFakeBackend(first.factory);
        await reloaded.backend.reset();
        const notesAgain = reloaded.backend.store(NOTES);

        const records = await notesAgain.getAll();

        expect(records).toEqual([noteV1('seeded', 'sample')]);
    });

    it('tells its listeners, until they are called off', async () => {
        const { backend } = testFakeBackend();
        const listener = vi.fn<() => void>();
        const subscription = backend.afterReset(listener);

        await backend.reset();
        subscription.stop();
        await backend.reset();

        expect(listener).toHaveBeenCalledOnce();
    });

    it('turns the "fail the next call" switch off', async () => {
        const { backend } = testFakeBackend();
        backend.failNextCall();

        await backend.reset();

        const isFailing = backend.isNextCallFailing();
        expect(isFailing).toBe(false);
    });
});

describe('the "fail the next call" switch', () => {
    it('is off at first, so a fake answers', () => {
        const { backend } = testFakeBackend();

        const failure = backend.takeNetworkFailure();

        const isFailing = backend.isNextCallFailing();
        expect(failure).toBeUndefined();
        expect(isFailing).toBe(false);
    });

    it('makes the next call fail with network.unavailable', () => {
        const { backend } = testFakeBackend();
        backend.failNextCall();
        const isFailing = backend.isNextCallFailing();

        const failure = backend.takeNetworkFailure();

        expect(isFailing).toBe(true);
        expect(failure).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });

    it('fails only the next call', () => {
        const { backend } = testFakeBackend();
        backend.failNextCall();
        backend.takeNetworkFailure();

        const failure = backend.takeNetworkFailure();

        expect(failure).toBeUndefined();
    });
});

describe('a fresh storage', () => {
    it('is not shared between test fake backends', async () => {
        const first = testFakeBackend();
        const otherStorage = new IDBFactory();
        const second = testFakeBackend(otherStorage);
        const firstNotes = first.backend.store(NOTES);
        const secondNotes = second.backend.store(NOTES);

        const stored12 = noteV1('only-first', 'text');

        await firstNotes.put(stored12);
        const records = await secondNotes.getAll();

        expect(records).toHaveLength(1);
    });
});
