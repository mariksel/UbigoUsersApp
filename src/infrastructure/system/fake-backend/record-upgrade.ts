import type { IPersistedRecord, IStoreDefinition, IStoreMigration } from './store-definition';
import type { StoredObject } from './stored-object';
import { isStoredObject, isWholeFrom } from './stored-object';

/** A stored value read at this release's schema version. */
export interface IUpgradedRecord<TRecord extends IPersistedRecord> {
    /** The record, migrated when it was older. */
    readonly record: TRecord;
    /** Whether it was older, and so is written back migrated. */
    readonly wasMigrated: boolean;
}

/** Runs the migration chain from one version up to another, or undefined if it cannot. */
function migrated(
    record: StoredObject,
    fromVersion: number,
    toVersion: number,
    migrations: readonly IStoreMigration[],
): StoredObject | undefined {
    let current = record;
    for (let version = fromVersion; version < toVersion; version += 1) {
        const step = migrations.find((migration) => migration.fromVersion === version);
        const next = step?.migrate(current);
        if (next === undefined) {
            return undefined;
        }
        current = { ...next, schemaVersion: version + 1 };
    }
    return current;
}

/**
 * A stored value as this release reads it: migrated up from an older schema version, and checked.
 * Undefined when no migration can read it: not a record, a version later than the release knows,
 * a missing step, a step that refuses it, or a result that fails the store's check
 * (docs/design/data/persistence.md#change-rules).
 */
export function upgradedRecord<TRecord extends IPersistedRecord>(
    value: unknown,
    definition: IStoreDefinition<TRecord>,
): IUpgradedRecord<TRecord> | undefined {
    if (!isStoredObject(value)) {
        return undefined;
    }
    const version = value['schemaVersion'];
    if (!isWholeFrom(version, 1) || version > definition.schemaVersion) {
        return undefined;
    }
    const record = migrated(value, version, definition.schemaVersion, definition.migrations);
    if (record === undefined || !definition.isRecord(record)) {
        return undefined;
    }
    return { record, wasMigrated: version < definition.schemaVersion };
}
