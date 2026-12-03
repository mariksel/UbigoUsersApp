/**
 * What a database does with stored data no migration can read
 * (docs/design/data/persistence.md#change-rules).
 */
export const UnreadableData = {
    /** Demo data: the whole database goes back to the sample data, and the app says so. */
    ResetDatabase: 'resetDatabase',
    /** Device data: the unreadable records are dropped, so the app always starts. */
    DropRecords: 'dropRecords',
} as const;

/** One of the values of {@link UnreadableData}. */
export type UnreadableData = (typeof UnreadableData)[keyof typeof UnreadableData];
