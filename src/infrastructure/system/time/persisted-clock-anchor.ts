import { isClockSpeed } from '../../../application-core/system/time/clock-speed';
import type { IPersistedRecord, IStoreDefinition } from '../fake-backend/store-definition';
import { StorageDatabase } from '../fake-backend/storage-database';
import { isStoredObject } from '../fake-backend/stored-object';
import type { IClockAnchor } from './clock-anchor';
import { fromIsoTime, isIsoTime, toIsoTime } from './iso-time';

/** The simulated clock's anchor, as stored in the fake backend's `clock` store. */
export interface IPersistedClockAnchor extends IPersistedRecord {
    /** The simulated time when the anchor was set, ISO-8601 UTC. */
    readonly simulatedAt: string;
    /** The device's time when the anchor was set, ISO-8601 UTC. */
    readonly deviceAt: string;
    /** The speed: 1, 2, 5, 10 or 30. */
    readonly speed: number;
}

/** The schema version of the stored anchor this release writes. */
const CLOCK_SCHEMA_VERSION = 1;

/** The anchor's key: the store holds one record, or none before the speed is first changed. */
const ANCHOR_KEY = 'anchor';

/** Whether a stored value is an anchor as this release writes it. */
function isPersistedClockAnchor(value: unknown): value is IPersistedClockAnchor {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === CLOCK_SCHEMA_VERSION &&
        isIsoTime(value['simulatedAt']) &&
        isIsoTime(value['deviceAt']) &&
        isClockSpeed(value['speed'])
    );
}

/**
 * The fake backend's `clock` store (docs/design/data/persistence.md#data-ownership): the
 * simulated clock's anchor and speed, so progress goes on across restarts. Empty at first and
 * after a reset, which is the device's time at 1×.
 */
export const CLOCK_STORE: IStoreDefinition<IPersistedClockAnchor> = {
    database: StorageDatabase.FakeBackend,
    name: 'clock',
    schemaVersion: CLOCK_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: () => ANCHOR_KEY,
    seed: () => [],
    migrations: [],
    isRecord: isPersistedClockAnchor,
};

/** The anchor's key in the `clock` store. */
export const CLOCK_ANCHOR_KEY = ANCHOR_KEY;

/** An anchor as stored. */
export const toPersistedClockAnchor = (anchor: IClockAnchor): IPersistedClockAnchor => ({
    schemaVersion: CLOCK_SCHEMA_VERSION,
    simulatedAt: toIsoTime(anchor.simulatedAt),
    deviceAt: toIsoTime(anchor.deviceAt),
    speed: anchor.speed,
});

/** A stored anchor, as the clock uses it. */
export function fromPersistedClockAnchor(persisted: IPersistedClockAnchor): IClockAnchor {
    const { speed } = persisted;
    if (!isClockSpeed(speed)) {
        throw new RangeError(`A stored clock speed must be one of the speeds, not ${speed}.`);
    }
    const simulatedAt = fromIsoTime(persisted.simulatedAt);
    const deviceAt = fromIsoTime(persisted.deviceAt);
    return { simulatedAt, deviceAt, speed };
}
