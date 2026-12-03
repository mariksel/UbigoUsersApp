import { FakeBackendData } from '../../../application-core/system/fake-backend/fake-backend-data';
import type { IFailure } from '../../../domain/system/results/result';
import { fail } from '../../../domain/system/results/result';
import { NetworkFailure } from '../../../domain/system/results/network-failure';
import type { DeviceTime } from '../time/device-time';
import { FakeStore } from './fake-store';
import { registeredStore } from './registered-store';
import { StorageDatabase } from './storage-database';
import type { StoreChange } from './store-change';
import { StoreDatabase } from './store-database';
import type { IPersistedRecord, ISeedContext, IStoreDefinition } from './store-definition';
import type { ISubscription } from '../../../application-core/system/subscription';
import { UnreadableData } from './unreadable-data';

/**
 * System's fake backend (docs/design/integrations/fake-backend.md#storage-and-reset): the two
 * IndexedDB databases, `ubigo-fake-backend` and `ubigo-device`, the registry each module's fake
 * adds its stores to, the reset, and the switch that makes the next backend call fail.
 *
 * A fake gets a handle on each of its stores with `store`, from a definition its module declares
 * once. Before answering any backend call, a fake asks `takeNetworkFailure` and returns the
 * failure it gives, if any. A fake that keeps anything in memory, or waits on the Scheduler,
 * clears it in an `afterReset` listener.
 */
export class IndexedDbFakeBackendData extends FakeBackendData {
    private readonly databases: ReadonlyMap<StorageDatabase, StoreDatabase>;
    private resetListeners: readonly (() => void)[] = [];
    private isFailingNext = false;
    private hasResetUnreadableData = false;

    constructor(factory: IDBFactory, deviceTime: DeviceTime) {
        super();
        const seedContext = (): ISeedContext => {
            const now = deviceTime.now();
            return { now };
        };
        const onUnreadableReset = (): void => {
            this.hasResetUnreadableData = true;
            this.notifyReset();
        };
        const fakeBackend = new StoreDatabase({
            factory,
            name: StorageDatabase.FakeBackend,
            unreadableData: UnreadableData.ResetDatabase,
            seedContext,
            onUnreadableReset,
        });
        const device = new StoreDatabase({
            factory,
            name: StorageDatabase.Device,
            unreadableData: UnreadableData.DropRecords,
            seedContext,
            onUnreadableReset,
        });
        this.databases = new Map([
            [StorageDatabase.FakeBackend, fakeBackend],
            [StorageDatabase.Device, device],
        ]);
    }

    /**
     * Registers a store and gives its handle. Each module's fake calls it for each of its stores,
     * usually as it is made; registering the same definition again gives a handle on the same
     * store. Two different definitions with one name are a bug, and throw.
     */
    store<TRecord extends IPersistedRecord>(
        definition: IStoreDefinition<TRecord>,
    ): FakeStore<TRecord> {
        const database = this.databaseOf(definition.database);
        const registered = registeredStore(definition);
        database.register(registered);
        return new FakeStore(database, definition);
    }

    /**
     * Makes changes to several stores together, in one transaction: all of them, or none. The
     * stores must be in the same database. Make the changes with `FakeStore.putting` and
     * `FakeStore.deleting`.
     */
    async write(changes: readonly StoreChange[]): Promise<void> {
        const [first] = changes;
        if (first === undefined) {
            return;
        }
        if (changes.some((change) => change.database !== first.database)) {
            throw new Error('Changes written together must be in one database.');
        }
        const database = this.databaseOf(first.database);
        await database.write(changes);
    }

    /**
     * Restores the sample data: deletes both databases, so every store, registered yet or not,
     * starts again from its sample data, or empty; turns the "fail the next call" switch off;
     * then tells each `afterReset` listener, such as the simulated clock, which goes back to the
     * real time at 1×.
     */
    async reset(): Promise<void> {
        const resets = [...this.databases.values()].map((database) => database.reset());
        await Promise.all(resets);
        this.isFailingNext = false;
        this.notifyReset();
    }

    failNextCall(): void {
        this.isFailingNext = true;
    }

    isNextCallFailing(): boolean {
        return this.isFailingNext;
    }

    /**
     * What every backend fake asks before answering: the `network.unavailable` failure to return
     * when the "fail the next call" switch is set, which turns it off, or undefined to answer.
     */
    takeNetworkFailure(): IFailure<NetworkFailure> | undefined {
        if (!this.isFailingNext) {
            return undefined;
        }
        this.isFailingNext = false;
        return fail(NetworkFailure.Unavailable);
    }

    wasResetForUnreadableData(): boolean {
        return this.hasResetUnreadableData;
    }

    /**
     * Calls `listener` after each reset, and after unreadable data has made the fake backend go
     * back to its sample data, until it is called off.
     */
    afterReset(listener: () => void): ISubscription {
        this.resetListeners = [...this.resetListeners, listener];
        return {
            stop: (): void => {
                this.resetListeners = this.resetListeners.filter(
                    (subscribed) => subscribed !== listener,
                );
            },
        };
    }

    /** Closes both databases, as at the end of a test; they open again on next use. */
    async close(): Promise<void> {
        const closes = [...this.databases.values()].map((database) => database.close());
        await Promise.all(closes);
    }

    private databaseOf(name: StorageDatabase): StoreDatabase {
        const database = this.databases.get(name);
        if (database === undefined) {
            throw new Error(`There is no database named ${name}.`);
        }
        return database;
    }

    private notifyReset(): void {
        this.resetListeners.forEach((listener) => {
            listener();
        });
    }
}
