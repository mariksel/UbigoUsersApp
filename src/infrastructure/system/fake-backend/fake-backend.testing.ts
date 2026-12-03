import { IDBFactory } from 'fake-indexeddb';

import type { Instant } from '../../../domain/system/time/instant';
import { MANUAL_CLOCK_START } from '../../../application-core/system/time/manual-clock.testing';
import { ManualDeviceTime } from '../time/manual-device-time.testing';
import { IndexedDbFakeBackendData } from './indexed-db-fake-backend-data';

/** A fake backend over empty storage, for tests, with the storage and device time behind it. */
export interface ITestFakeBackend {
    /** The fake backend. */
    readonly backend: IndexedDbFakeBackendData;
    /** The storage: give it to a second fake backend to see what survives reloading the app. */
    readonly factory: IDBFactory;
    /** The device's time, which seeds read, and which moves only when the test says so. */
    readonly deviceTime: ManualDeviceTime;
}

/**
 * A fake backend over a fresh, empty `fake-indexeddb`, or over the storage given, as after the
 * app is reloaded. The device's time starts at the manual clock's start unless told otherwise.
 */
export function testFakeBackend(
    factory: IDBFactory = new IDBFactory(),
    start: Instant = MANUAL_CLOCK_START,
): ITestFakeBackend {
    const deviceTime = new ManualDeviceTime(start);
    const backend = new IndexedDbFakeBackendData(factory, deviceTime);
    return { backend, factory, deviceTime };
}
