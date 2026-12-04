import type { Instant } from '../../domain/system/time/instant';

/** A restaurant that is open now, and when it closes ("Open until 23:00"). */
export interface IOpenNow {
    /** Always true: it is open. */
    readonly isOpen: true;
    /** When it next closes, or null when it is open around the clock (U197). */
    readonly closesAt: Instant | null;
}

/**
 * A restaurant that is closed now, and when it opens ("Opens tomorrow at 08:00"). Its menu can be
 * read but not ordered from (REQ-DISC-5).
 */
export interface IClosedNow {
    /** Always false: it is closed. */
    readonly isOpen: false;
    /** When it next opens. */
    readonly opensAt: Instant;
}

/** Whether a restaurant is open now, on the simulated clock, and when that changes. */
export type Openness = IOpenNow | IClosedNow;
