import { DeclineReason } from '../../domain/orders/decline-reason';
import { required } from '../../domain/system/validation/required';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';

/** The schema version this release writes notifications at. */
export const NOTIFICATION_SCHEMA_VERSION = 1;

/**
 * A notification as the device keeps it, in the `notifications` store of `ubigo-device`, keyed by
 * its ID (FND-40, docs/design/data/persistence.md#data-ownership).
 */
export interface IPersistedNotification extends IPersistedRecord {
    /** Its ID, which is the record's key. */
    readonly id: string;
    /** What it tells, as a `NotificationEvent` value. */
    readonly event: string;
    /** When the device received it, as ISO-8601 UTC. */
    readonly receivedAt: string;
    /** The order it is about, or null. */
    readonly orderId: string | null;
    /** The conversation of a support reply, or null. */
    readonly conversationId: string | null;
    /** The order's restaurant, or null. */
    readonly restaurantName: string | null;
    /** An accepted order's preparation time, in whole milliseconds, or null. */
    readonly preparationMilliseconds: number | null;
    /** A declined order's reason, as a `DeclineReason` value, or null. */
    readonly reason: string | null;
    /** A support reply's text, or null. */
    readonly message: string | null;
    /** Whether it has been tapped. */
    readonly isRead: boolean;
}

const EVENTS: readonly NotificationEvent[] = Object.values(NotificationEvent);
const REASONS: readonly DeclineReason[] = Object.values(DeclineReason);

/** A kept event as its value; one this release does not know is a bug, since it was checked. */
export function eventOf(text: string): NotificationEvent {
    const event = EVENTS.find((known) => known === text);
    return required(event, `a notification event named ${text}`);
}

/** A kept decline reason as its value, or null; an unknown one is a bug, as for events. */
export function reasonOf(text: string | null): DeclineReason | null {
    if (text === null) {
        return null;
    }
    const reason = REASONS.find((known) => known === text);
    return required(reason, `a decline reason named ${text}`);
}

const isOneOf = (values: readonly string[], value: unknown): boolean =>
    values.some((known) => known === value);

const isTextOrNull = (value: unknown): boolean => value === null || typeof value === 'string';

/** Whether a stored notification's details are each null or of their kind. */
function hasDetails(value: StoredObject): boolean {
    const preparation = value['preparationMilliseconds'];
    const reason = value['reason'];
    const texts = [
        value['orderId'],
        value['conversationId'],
        value['restaurantName'],
        value['message'],
    ];
    return (
        texts.every(isTextOrNull) &&
        (preparation === null || isWholeFrom(preparation, 0)) &&
        (reason === null || isOneOf(REASONS, reason))
    );
}

/** Whether a stored value is a notification of this release's schema version. */
export function isPersistedNotification(value: unknown): value is IPersistedNotification {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === NOTIFICATION_SCHEMA_VERSION &&
        typeof value['id'] === 'string' &&
        isOneOf(EVENTS, value['event']) &&
        isIsoTime(value['receivedAt']) &&
        typeof value['isRead'] === 'boolean' &&
        hasDetails(value)
    );
}
