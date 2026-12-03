import type { Instant } from '../../../domain/system/time/instant';

/**
 * Where the time comes from. The whole app reads the time from this port, never from the device:
 * with the fakes it is a simulated clock whose speed Demo sets, and in tests a manual clock
 * (docs/design/modules/system.md).
 */
export abstract class Clock {
    /** The moment it is now. */
    abstract now(): Instant;
}
