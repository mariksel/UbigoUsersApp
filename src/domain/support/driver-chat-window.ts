import { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';

const MINUTES_TO_WRITE_AFTER_DELIVERY = 60;

/** How long after delivery the customer can still write to the driver: 1 hour (FND-100). */
export const WRITING_AFTER_DELIVERY = Duration.ofMinutes(MINUTES_TO_WRITE_AFTER_DELIVERY);

/** Where the chat with an order's driver is (FND-100). */
export const DriverChatState = {
    /** No driver has been assigned yet: there is no chat. */
    NotOpen: 'notOpen',
    /** The customer and the driver can write. */
    Writable: 'writable',
    /** Writing has ended; the chat stays readable in the order. */
    ReadOnly: 'readOnly',
} as const;

/** One of the values of {@link DriverChatState}. */
export type DriverChatState = (typeof DriverChatState)[keyof typeof DriverChatState];

/** The moments of an order that open and close the chat with its driver. */
export interface IDriverChatTimes {
    /** When its driver is assigned, as planned; undefined for an order with no driver. */
    readonly driverAssignedAt: Instant | undefined;
    /** When it was delivered; undefined until then. */
    readonly deliveredAt: Instant | undefined;
    /** When it ended without delivery, declined or cancelled; undefined otherwise. */
    readonly endedUndeliveredAt: Instant | undefined;
}

/** Whether the order's driver had been assigned by a moment, before any end without delivery. */
function isAssigned(times: IDriverChatTimes, now: Instant): boolean {
    const { driverAssignedAt, endedUndeliveredAt } = times;
    if (driverAssignedAt === undefined || now.isBefore(driverAssignedAt)) {
        return false;
    }
    return endedUndeliveredAt === undefined || !endedUndeliveredAt.isBefore(driverAssignedAt);
}

/**
 * Where the chat with an order's driver is at a moment: it opens when a driver is assigned; the
 * customer can write until 1 hour after delivery, and then it stays readable (FND-100). Once an
 * order ends without delivery, its chat is only read.
 */
export function driverChatState(times: IDriverChatTimes, now: Instant): DriverChatState {
    if (!isAssigned(times, now)) {
        return DriverChatState.NotOpen;
    }
    if (times.endedUndeliveredAt !== undefined) {
        return DriverChatState.ReadOnly;
    }
    const writingEnds = times.deliveredAt?.plus(WRITING_AFTER_DELIVERY);
    const isPastWriting = writingEnds !== undefined && now.isAfter(writingEnds);
    return isPastWriting ? DriverChatState.ReadOnly : DriverChatState.Writable;
}
