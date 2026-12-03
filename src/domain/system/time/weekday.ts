/** A day of the week, as opening hours are given. */
export const Weekday = {
    Monday: 'Monday',
    Tuesday: 'Tuesday',
    Wednesday: 'Wednesday',
    Thursday: 'Thursday',
    Friday: 'Friday',
    Saturday: 'Saturday',
    Sunday: 'Sunday',
} as const;

/** One of the values of {@link Weekday}. */
export type Weekday = (typeof Weekday)[keyof typeof Weekday];
