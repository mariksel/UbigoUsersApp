import { Instant } from '../../../domain/system/time/instant';

/** ISO-8601 UTC to the millisecond, as `Date.prototype.toISOString` writes it. */
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/**
 * A moment as stored and sent: ISO-8601 UTC text, such as `2026-12-03T12:00:00.000Z`
 * (docs/design/data/persistence.md#persisted-records).
 */
export function toIsoTime(moment: Instant): string {
    const date = new Date(moment.epochMilliseconds);
    return date.toISOString();
}

/** Whether text is a moment as `toIsoTime` writes it. */
export function isIsoTime(value: unknown): value is string {
    if (typeof value !== 'string' || !ISO_UTC.test(value)) {
        return false;
    }
    const milliseconds = Date.parse(value);
    if (!Number.isSafeInteger(milliseconds) || milliseconds < 0) {
        return false;
    }
    const date = new Date(milliseconds);
    return date.toISOString() === value;
}

/** The moment ISO-8601 UTC text stands for, which must be as `toIsoTime` writes it. */
export function fromIsoTime(text: string): Instant {
    if (!isIsoTime(text)) {
        throw new RangeError('A stored time is not ISO-8601 UTC text.');
    }
    const milliseconds = Date.parse(text);
    return Instant.ofEpochMilliseconds(milliseconds);
}
