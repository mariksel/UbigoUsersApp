import type { IUpgradedRecord } from './record-upgrade';
import { upgradedRecord } from './record-upgrade';
import type { IPersistedRecord, ISeedContext, IStoreDefinition } from './store-definition';

/** The engine's own store, of each store's schema and seed versions. */
export const META_STORE = 'meta';

/** A record with its key, ready to be put into its store. */
export interface IKeyedRecord {
    /** The record's key in its store. */
    readonly key: string;
    /** The record. */
    readonly record: IPersistedRecord;
}

/** A store as a database holds it: its definition with the record type erased. */
export interface IRegisteredStore {
    /** The definition it was registered from, so registering it again is recognised. */
    readonly definition: object;
    /** The IndexedDB store's name. */
    readonly name: string;
    /** The schema version this release writes. */
    readonly schemaVersion: number;
    /** The sample data's version. */
    readonly seedVersion: number;
    /** A stored value at this release's schema version, or undefined when none can read it. */
    readonly upgrade: (value: unknown) => IUpgradedRecord<IPersistedRecord> | undefined;
    /** The sample data, with keys. */
    readonly seed: (context: ISeedContext) => readonly IKeyedRecord[];
}

/** Refuses a definition that breaks the engine's rules: a bug in the fake that declares it. */
function checkedDefinition<TRecord extends IPersistedRecord>(
    definition: IStoreDefinition<TRecord>,
): IStoreDefinition<TRecord> {
    const isWhole = (value: number): boolean => Number.isSafeInteger(value) && value >= 1;
    if (!isWhole(definition.schemaVersion) || !isWhole(definition.seedVersion)) {
        throw new RangeError(
            `The store "${definition.name}" needs a schema version and a seed version from 1.`,
        );
    }
    if (definition.name === '' || definition.name === META_STORE) {
        throw new RangeError(`A store cannot be named "${definition.name}".`);
    }
    return definition;
}

/** A store definition as a database holds it. */
export function registeredStore<TRecord extends IPersistedRecord>(
    definition: IStoreDefinition<TRecord>,
): IRegisteredStore {
    const checked = checkedDefinition(definition);
    return {
        definition: checked,
        name: checked.name,
        schemaVersion: checked.schemaVersion,
        seedVersion: checked.seedVersion,
        upgrade: (value) => upgradedRecord(value, checked),
        seed: (context) =>
            checked.seed(context).map((record) => {
                if (!checked.isRecord(record) || record.schemaVersion !== checked.schemaVersion) {
                    throw new Error(
                        `The sample data of the store "${checked.name}" fails its check.`,
                    );
                }
                const key = checked.keyOf(record);
                return { key, record };
            }),
    };
}
