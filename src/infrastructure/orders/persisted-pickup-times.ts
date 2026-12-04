import { fromIsoTime, isIsoTime, toIsoTime } from '../system/time/iso-time';
import { isStoredObject } from '../system/fake-backend/stored-object';
import type { IPickupTimes } from './pickup-times';

/** A pickup order's own times as the `orders` store keeps them, as ISO-8601 UTC. */
export interface IPersistedPickupTimes {
    /** When it is ready for pickup. */
    readonly readyAt: string;
    /** When it was marked collected, or null. */
    readonly collectedAt: string | null;
}

/**
 * Whether a stored timeline's pickup times are well formed: null for a delivery, or absent in a
 * record from before pickup existed, which is a delivery.
 */
export function isPersistedPickupOrAbsent(value: unknown): boolean {
    if (value === undefined || value === null) {
        return true;
    }
    if (!isStoredObject(value)) {
        return false;
    }
    const { collectedAt } = value;
    return isIsoTime(value['readyAt']) && (collectedAt === null || isIsoTime(collectedAt));
}

/** A pickup order's times as stored, or null for a delivery. */
export function persistedPickupTimes(pickup: IPickupTimes | null): IPersistedPickupTimes | null {
    if (pickup === null) {
        return null;
    }
    const { collectedAt } = pickup;
    return {
        readyAt: toIsoTime(pickup.readyAt),
        collectedAt: collectedAt === null ? null : toIsoTime(collectedAt),
    };
}

/** Stored pickup times as the fake reads them: null for a delivery, or a record without them. */
export function pickupTimesOf(
    persisted: IPersistedPickupTimes | null | undefined,
): IPickupTimes | null {
    if (persisted === undefined || persisted === null) {
        return null;
    }
    const { collectedAt } = persisted;
    const times: IPickupTimes = {
        readyAt: fromIsoTime(persisted.readyAt),
        collectedAt: collectedAt === null ? null : fromIsoTime(collectedAt),
    };
    return Object.freeze(times);
}
