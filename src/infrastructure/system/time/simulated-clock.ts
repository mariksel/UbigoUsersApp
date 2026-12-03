import { Clock } from '../../../application-core/system/time/clock';
import type { ClockSpeed } from '../../../application-core/system/time/clock-speed';
import type { Instant } from '../../../domain/system/time/instant';
import type { FakeStore } from '../fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../fake-backend/indexed-db-fake-backend-data';
import type { ISubscription } from '../../../application-core/system/subscription';
import type { IClockAnchor } from './clock-anchor';
import { realTimeAnchor, reanchored, simulatedNow } from './clock-anchor';
import type { DeviceTime } from './device-time';
import type { IPersistedClockAnchor } from './persisted-clock-anchor';
import {
    CLOCK_ANCHOR_KEY,
    CLOCK_STORE,
    fromPersistedClockAnchor,
    toPersistedClockAnchor,
} from './persisted-clock-anchor';

/**
 * System's Clock while the fakes are bound (docs/design/modules/system.md): the device's time from
 * a stored anchor, at a speed Demo sets. Changing the speed sets a new anchor, so the time never
 * jumps; a reset sets it back to the device's time at 1×. The anchor is read once, by `load`, as
 * the app starts, and the time is the device's at 1× until then.
 */
export class SimulatedClock extends Clock {
    private readonly store: FakeStore<IPersistedClockAnchor>;
    private anchor: IClockAnchor;
    private listeners: readonly (() => void)[] = [];

    /** How fast the clock runs. */
    get speed(): ClockSpeed {
        return this.anchor.speed;
    }

    constructor(
        private readonly deviceTime: DeviceTime,
        backend: IndexedDbFakeBackendData,
    ) {
        super();
        this.store = backend.store(CLOCK_STORE);
        const deviceNow = deviceTime.now();
        this.anchor = realTimeAnchor(deviceNow);
        backend.afterReset(() => {
            this.resetToRealTime();
        });
    }

    now(): Instant {
        const deviceNow = this.deviceTime.now();
        return simulatedNow(this.anchor, deviceNow);
    }

    /** Reads the stored anchor, so the time goes on from where it was before the app closed. */
    async load(): Promise<void> {
        const stored = await this.store.get(CLOCK_ANCHOR_KEY);
        if (stored !== undefined) {
            this.anchor = fromPersistedClockAnchor(stored);
            this.notifyChange();
        }
    }

    /** Runs the clock at a new speed from now, keeping the time, and stores the new anchor. */
    async setSpeed(speed: ClockSpeed): Promise<void> {
        const deviceNow = this.deviceTime.now();
        this.anchor = reanchored(this.anchor, deviceNow, speed);
        this.notifyChange();
        const persisted = toPersistedClockAnchor(this.anchor);
        await this.store.put(persisted);
    }

    /** The anchor the time is worked out from now. */
    currentAnchor(): IClockAnchor {
        return this.anchor;
    }

    /**
     * Calls `listener` whenever the anchor changes, by a speed change, loading or a reset, so the
     * scheduler can time its next wake-up again.
     */
    onChange(listener: () => void): ISubscription {
        this.listeners = [...this.listeners, listener];
        return {
            stop: (): void => {
                this.listeners = this.listeners.filter((subscribed) => subscribed !== listener);
            },
        };
    }

    private resetToRealTime(): void {
        const deviceNow = this.deviceTime.now();
        this.anchor = realTimeAnchor(deviceNow);
        this.notifyChange();
    }

    private notifyChange(): void {
        this.listeners.forEach((listener) => {
            listener();
        });
    }
}
