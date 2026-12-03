import type { Instant } from '../../../domain/system/time/instant';
import type { IWakeUp } from './wake-up';

/**
 * Wakes code when a moment comes on the Clock, so the fakes' state moves on and the screens
 * update. Nothing in the app starts its own timers (docs/design/architecture/layers.md).
 */
export abstract class Scheduler {
    /**
     * Calls `wake` once, when the Clock reaches `at`. A moment that has already come wakes it soon
     * after, never during this call.
     */
    abstract wakeAt(at: Instant, wake: () => void): IWakeUp;
}
