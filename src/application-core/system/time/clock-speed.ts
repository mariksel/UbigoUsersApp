/**
 * How fast the simulated clock runs against real time: 1× by default, so a demo looks real, and
 * the faster speeds Demo offers
 * (docs/design/integrations/fake-backend.md#simulated-clock-and-speed).
 */
export const ClockSpeed = {
    /** Real time. */
    One: 1,
    /** Twice as fast. */
    Two: 2,
    /** Five times as fast. */
    Five: 5,
    /** Ten times as fast. */
    Ten: 10,
    /** Thirty times as fast. */
    Thirty: 30,
} as const;

/** One of the values of {@link ClockSpeed}. */
export type ClockSpeed = (typeof ClockSpeed)[keyof typeof ClockSpeed];

/** Every clock speed, slowest first. */
export const CLOCK_SPEEDS: readonly ClockSpeed[] = Object.values(ClockSpeed);

/** Whether a number is one of the clock speeds. */
export const isClockSpeed = (value: unknown): value is ClockSpeed =>
    CLOCK_SPEEDS.some((speed) => speed === value);
