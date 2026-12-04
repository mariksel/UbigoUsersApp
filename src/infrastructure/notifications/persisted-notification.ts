import { DeclineReason } from '../../domain/orders/decline-reason';
import { RefundMethod } from '../../domain/problem-reports/refund-method';
import { required } from '../../domain/system/validation/required';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import type { IPersistedRecord, IStoreMigration } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';

/**
 * The schema version this release writes notifications at. Version 2 added the details of the
 * extended features' events: an amount, a due time, a person's name, a group order and a refund
 * method.
 */
export const NOTIFICATION_SCHEMA_VERSION = 2;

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
    /** The order's or the part's restaurant, or null. */
    readonly restaurantName: string | null;
    /** An accepted order's preparation time, in whole milliseconds, or null. */
    readonly preparationMilliseconds: number | null;
    /** A declined order's or part's reason, as a `DeclineReason` value, or null. */
    readonly reason: string | null;
    /** A support reply's or a driver message's text, or null. */
    readonly message: string | null;
    /** The credits, refund or charge, in whole lek, or null. */
    readonly amount: number | null;
    /** When the credits expire or the trial ends, as ISO-8601 UTC, or null. */
    readonly dueAt: string | null;
    /** The friend's or the host's first name, or null. */
    readonly personName: string | null;
    /** The group order a friend joined, or null. */
    readonly groupOrderId: string | null;
    /** How a refund was given, as a `RefundMethod` value, or null. */
    readonly refundMethod: string | null;
    /** Whether it has been tapped. */
    readonly isRead: boolean;
}

const EVENTS: readonly NotificationEvent[] = Object.values(NotificationEvent);
const REASONS: readonly DeclineReason[] = Object.values(DeclineReason);
const REFUND_METHODS: readonly RefundMethod[] = Object.values(RefundMethod);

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

/** A kept refund method as its value, or null; an unknown one is a bug, as for events. */
export function refundMethodOf(text: string | null): RefundMethod | null {
    if (text === null) {
        return null;
    }
    const method = REFUND_METHODS.find((known) => known === text);
    return required(method, `a refund method named ${text}`);
}

const isOneOf = (values: readonly string[], value: unknown): boolean =>
    values.some((known) => known === value);

const isTextOrNull = (value: unknown): boolean => value === null || typeof value === 'string';

/** Whether a kept value is null, or a whole number from a lowest one. */
const isWholeOrNull = (value: unknown, from: number): boolean =>
    value === null || isWholeFrom(value, from);

/** Whether a kept value is null, or one of some values. */
const isOneOfOrNull = (values: readonly string[], value: unknown): boolean =>
    value === null || isOneOf(values, value);

/** Whether a stored notification's details are each null or of their kind. */
function hasDetails(value: StoredObject): boolean {
    const texts = [
        value['orderId'],
        value['conversationId'],
        value['restaurantName'],
        value['message'],
        value['personName'],
        value['groupOrderId'],
    ];
    const dueAt = value['dueAt'];
    return (
        texts.every(isTextOrNull) &&
        isWholeOrNull(value['preparationMilliseconds'], 0) &&
        isWholeOrNull(value['amount'], 0) &&
        (dueAt === null || isIsoTime(dueAt)) &&
        isOneOfOrNull(REASONS, value['reason']) &&
        isOneOfOrNull(REFUND_METHODS, value['refundMethod'])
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

/**
 * Reads a version 1 notification, an order update or a support reply, as version 2: it has none
 * of the details the extended features' events added.
 */
const fromVersionOne = (record: StoredObject): StoredObject => ({
    ...record,
    amount: null,
    dueAt: null,
    personName: null,
    groupOrderId: null,
    refundMethod: null,
});

/** The notifications store's migration chain, from version 1. */
export const NOTIFICATION_MIGRATIONS: readonly IStoreMigration[] = [
    { fromVersion: 1, migrate: fromVersionOne },
];
