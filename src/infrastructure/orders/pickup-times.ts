import type { Instant } from '../../domain/system/time/instant';

/**
 * A pickup order's own times, kept in its timeline (FND-74, FND-100): when it is ready for
 * pickup, and when the restaurant marked it collected.
 */
export interface IPickupTimes {
    /** When it is ready for pickup at the restaurant's counter. */
    readonly readyAt: Instant;
    /** When the restaurant marked it collected on handover, which ends it; null until then. */
    readonly collectedAt: Instant | null;
}
