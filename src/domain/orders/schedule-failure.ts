/**
 * Why a slot cannot be scheduled (FND-73, FND-100), each a dotted code the UI shows in words from
 * the text catalogue.
 */
export const ScheduleFailure = {
    /** The slot is not later the same day, in Europe/Tirane. */
    NotToday: 'order.slotNotToday',
    /**
     * The slot starts less than 30 minutes from now, or before the kitchen and the driver can
     * have the order there (U208).
     */
    TooSoon: 'order.slotTooSoon',
    /** The slot is not within the opening hours of every restaurant in the order. */
    OutsideOpeningHours: 'order.slotOutsideOpeningHours',
} as const;

/** One of the values of {@link ScheduleFailure}. */
export type ScheduleFailure = (typeof ScheduleFailure)[keyof typeof ScheduleFailure];
