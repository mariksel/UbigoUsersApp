import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/**
 * A notification. It is made from what it is about, such as an order's status change or a
 * support reply's ID, so the same news is never listed twice.
 */
export type NotificationId = BrandedId<'NotificationId'>;
/** Marks text as a notification's ID, which must be well formed. */
export const toNotificationId = (value: string): NotificationId =>
    toBrandedId('NotificationId', value);
