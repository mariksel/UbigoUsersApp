import type { IStoreDelete, IStorePut } from './store-change';
import { StoreChangeKind } from './store-change';
import type { StoreDatabase } from './store-database';
import type { IPersistedRecord, IStoreDefinition } from './store-definition';
import { upgradedRecord } from './record-upgrade';

/**
 * A handle on one registered store, typed by its persisted record, from
 * `IndexedDbFakeBackendData.store`. Reads give checked records at this release's schema version;
 * writes check each record before it is stored. A record that fails its check here is a bug in
 * the fake, so it throws: data from older releases is migrated, or dealt with, when the database
 * opens.
 */
export class FakeStore<TRecord extends IPersistedRecord> {
    constructor(
        private readonly database: StoreDatabase,
        /** The store's definition. */
        readonly definition: IStoreDefinition<TRecord>,
    ) {}

    /** The record with a key, or undefined for none. */
    async get(key: string): Promise<TRecord | undefined> {
        const stored = await this.database.get(this.definition.name, key);
        return this.readOrUndefined(stored);
    }

    /** Every record, in key order. */
    async getAll(): Promise<readonly TRecord[]> {
        const stored = await this.database.getAll(this.definition.name);
        return stored.map((value) => this.read(value));
    }

    /** Puts a record, replacing any with its key. */
    async put(record: TRecord): Promise<void> {
        const change = this.putting(record);
        await this.database.write([change]);
    }

    /** Deletes the record with a key, if there is one. */
    async delete(key: string): Promise<void> {
        const change = this.deleting(key);
        await this.database.write([change]);
    }

    /**
     * Reads the record with a key and writes what `change` makes of it, in one transaction, so no
     * other change comes between: the record to put, which keeps the key, or undefined to delete
     * it. Returns what was written.
     */
    async update(
        key: string,
        change: (current: TRecord | undefined) => TRecord | undefined,
    ): Promise<TRecord | undefined> {
        let written: TRecord | undefined;
        await this.database.update(this.definition.name, key, (stored) => {
            const current = this.readOrUndefined(stored);
            const next = change(current);
            written = next === undefined ? undefined : this.checked(next, key);
            return written;
        });
        return written;
    }

    /** A put of a record, to make with others in `IndexedDbFakeBackendData.write`. */
    putting(record: TRecord): IStorePut {
        const key = this.definition.keyOf(record);
        const checked = this.checked(record, key);
        return {
            kind: StoreChangeKind.Put,
            database: this.definition.database,
            store: this.definition.name,
            key,
            record: checked,
        };
    }

    /** A delete of the record with a key, to make with others in `write`. */
    deleting(key: string): IStoreDelete {
        return {
            kind: StoreChangeKind.Delete,
            database: this.definition.database,
            store: this.definition.name,
            key,
        };
    }

    private readOrUndefined(stored: unknown): TRecord | undefined {
        return stored === undefined ? undefined : this.read(stored);
    }

    private read(stored: unknown): TRecord {
        const upgraded = upgradedRecord(stored, this.definition);
        if (upgraded === undefined) {
            throw new Error(`A record in the store "${this.definition.name}" fails its check.`);
        }
        return upgraded.record;
    }

    private checked(record: TRecord, key: string): TRecord {
        const isCurrent = record.schemaVersion === this.definition.schemaVersion;
        if (!isCurrent || !this.definition.isRecord(record)) {
            throw new Error(
                `A record written to the store "${this.definition.name}" fails its check.`,
            );
        }
        if (this.definition.keyOf(record) !== key) {
            throw new Error(
                `A record written to the store "${this.definition.name}" changes its key.`,
            );
        }
        return record;
    }
}
