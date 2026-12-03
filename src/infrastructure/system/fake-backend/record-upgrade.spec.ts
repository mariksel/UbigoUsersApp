import { describe, expect, it } from 'vitest';

import { upgradedRecord } from './record-upgrade';
import { noteV1, noteV2, notesStore } from './store-definition.testing';

const NOTES_V2 = notesStore({ schemaVersion: 2 });
const NO_STEPS = notesStore({ schemaVersion: 2, migrations: [] });
const OLD = noteV1('old', 'text');

describe('a stored value', () => {
    it('is read as it is at the store schema version', () => {
        const current = noteV2('current', 'text', 'note');

        const upgraded = upgradedRecord(current, NOTES_V2);

        expect(upgraded).toEqual({ record: current, wasMigrated: false });
    });

    it('is migrated from an older version', () => {
        const upgraded = upgradedRecord(OLD, NOTES_V2);

        const expected = noteV2('old', 'text', 'migrated');
        expect(upgraded).toEqual({ record: expected, wasMigrated: true });
    });

    it.each([
        ['not an object', 'text'],
        ['null', null],
        ['an array', [1]],
        ['a class instance', new Date(0)],
        ['without a schema version', { id: 'a', text: 'b' }],
        ['at schema version 0', { schemaVersion: 0, id: 'a', text: 'b' }],
        ['at a version that is not whole', { schemaVersion: 1.5, id: 'a', text: 'b' }],
        ['at a later version', { schemaVersion: 3, id: 'a', text: 'b', note: 'c' }],
        ['one the migration refuses', noteV1('refused', 'refuse')],
        ['of the wrong shape', { schemaVersion: 2, id: 'a' }],
    ])('cannot be read when it is %s', (_case, value) => {
        const upgraded = upgradedRecord(value, NOTES_V2);

        expect(upgraded).toBeUndefined();
    });

    it('cannot be read when a step of the migration chain is missing', () => {
        const upgraded = upgradedRecord(OLD, NO_STEPS);

        expect(upgraded).toBeUndefined();
    });
});
