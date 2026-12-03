import { List } from 'immutable';

import { NotificationSettingsStore } from '../../application-core/notifications/notification-settings-store';
import type { ISubscription } from '../../application-core/system/subscription';
import { Clock } from '../../application-core/system/time/clock';
import { NotificationCentre } from '../../application/notifications/notification-centre';
import { MemoryNotificationSettingsStore } from '../../application/notifications/notification-ports.testing';
import type { Notification } from '../../domain/notifications/notification';
import { Instant } from '../../domain/system/time/instant';

/** An empty notifications list. */
const noNotifications = (): List<Notification> => List();

/** A watch that never calls back. */
const noChanges = (): ISubscription => ({ stop: (): void => undefined });

/** A stopped clock, at the start of time. */
const startOfTime = (): Instant => Instant.ofEpochMilliseconds(0);

/**
 * What the notifications list and the profile's notification settings need to open in a test of
 * the routes: an empty list, a stopped clock and the default settings.
 */
export const NOTIFICATION_SCREEN_PROVIDERS = [
    {
        provide: NotificationCentre,
        useValue: { notifications: noNotifications, watch: noChanges },
    },
    { provide: Clock, useValue: { now: startOfTime } },
    { provide: NotificationSettingsStore, useClass: MemoryNotificationSettingsStore },
] as const;
