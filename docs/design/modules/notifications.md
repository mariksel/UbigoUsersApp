# Notifications

Owns telling the customer what changed while they look elsewhere: push notifications about their
orders and support replies, shown as in-app banners for now, and the list of past notifications
behind the home bell.

## Version and status

- **Design version:** `D0.2.1`.
- **Status:** The ports, the fake, the list's store and the notification centre are Implemented in
  I02
  ([I02-E04-012](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-012-notifications-as-in-app-banners.md));
  the shell shows the banners ([UI](../ui/README.md#notification-banners)), and the list's screen
  and the profile's notification settings are Implemented read-only in I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations),
  [I02-E06-004](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-004-account-support-and-notifications-screens.md));
  marking a notification read from the list and changing the settings are Planned for I03.
  Push notifications are in the
  first release, approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 7),
  and are banners for now in
  [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now); the
  notifications list in
  [FND-40](../decisions/project-foundation.md#fnd-40--notifications-list); which events notify is
  Approved in
  [FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate).
  The ports, the fake and the list's store are built in the foundations initiative (I02), the
  banners and the list's screen in I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details first
  settled in the I02 code were the builder's call and are marked **Approved (FND-53)**: the user
  approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).

## Current and approved responsibilities

Serves [notifications](../requirements.md#notifications).

- Turning changes to the customer's orders and support replies into notifications.
- Showing each as an in-app banner, which opens the order or chat it is about.
- Keeping the list of past notifications on the device, with unread ones marked, and showing it
  from the bell on the home screen
  ([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list)).
- It leaves the statuses to [Orders](orders.md) and the chat to [Support](support.md).

## Key business rules

- A push notification appears as an in-app banner for now; no push provider or native plugin is
  added before I05
  ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
  [FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)).
- **Approved (FND-44)**, as the
  [requirements](../requirements.md#notifications) say (REQ-NOT-1, REQ-NOT-2, REQ-NOT-4,
  REQ-NOT-5):
  - An order notifies when it is accepted (with the preparation time), declined (with the reason),
    on the way (picked up by the driver), and delivered (inviting a rating). Support notifies on
    each reply. Tapping a notification opens the order or the chat it is about.
  - Notifications follow the profile's two settings, order updates and support messages
    (REQ-PROF-4): a kind that is turned off raises no banner.
- **Approved (FND-44)**, details the requirements leave open:
  - No banner is shown for what the screen in view already shows, such as a status change on that
    order's tracking screen.
  - A banner stays 6 seconds, can be swiped away, and opens its order or chat when tapped. Banners
    queue; at most one is on screen.
  - The two settings belong to this module and are kept on the device; the profile page opens
    them. They are on by default.
  - The fake grants notification permission. Asking the device for it is added with the real
    provider in I05
    ([FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)).
- The notifications list
  ([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list),
  [REQ-NOT-6](../requirements.md#notifications)):
  - The bell on the home screen opens a list of past notifications, order updates and support
    replies, newest first. Banners still appear as notifications arrive.
  - The list is kept on the device, in the `ubigo-device` database, not in the fake backend,
    because it is what the device received and stays when the real backend arrives
    ([persistence](../data/persistence.md#data-ownership)). It is cleared at sign-out, account
    deletion and reset.
  - A notification is unread until it is tapped, in the list or as a banner. Unread ones are
    marked in the list, and the bell shows a marker while any is unread.
  - Every notification the settings allow is added to the list, including those that arrive
    while the app is closed or while the screen in view already shows the change; those raise no
    banner.
- **Approved (FND-53):**
  - An order raises no notification when it is placed (waiting for the restaurant) or cancelled.
    Whether a cancellation by support should notify is still
    [open](../governance/open-decisions.md#product).
  - Support notifications cover only the signed-in customer's chats. A reply that falls due while
    the customer is signed out is stored with the chat, not announced.
  - A change that happened while the app was closed is added to the list on the next start, with
    no banner.
  - A banner's 6 seconds run on the simulated clock, so at 30× it shows for about 0.2 seconds of
    real time.
  - A notification's ID is made from the order and the event, or from the message, so the same
    change is never listed twice. The list is emptied, and the banners taken away, at sign-out,
    account deletion and reset.
- **Approved (FND-53)**, the read-only screens of I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)):
  - The notifications list has no mockup. It is built from the design system's cards and list
    rows, newest first, with the unread ones marked; signed out, it is empty.
  - Opening a notification from the list opens its order or chat but does not mark it read yet;
    that comes in I03. Tapping a banner does mark it read.
  - The two settings are a section in `src/ui/notifications/notification-settings-section/`,
    which the profile route gives the profile page
    ([UI](../ui/README.md#parts-from-other-modules)), since Account may not use Notifications.
    Each setting is a switch, shown but inactive until I03.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Orders](orders.md) (order status changes), [Support](support.md) (support replies),
  and [System](system.md).
- **Used by:** no other module. The banner area is part of the [UI
  shell](../ui/README.md#notification-banners).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `PushNotifications` | The device receiving push notifications: permission, and notifications as they arrive; registering the device with the backend is added with the real provider in I05 | `FakePushNotifications`: watches the Orders and Support fakes and raises a notification for each change listed above ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)) | Decided in I05 ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now), [FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)); the backend sends pushes through FCM today ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)) |
| `NotificationSettingsStore` | The two notification settings, on the device | `IndexedDbNotificationSettingsStore` | The same; it is device data |
| `NotificationListStore` | The list of past notifications and which are unread, on the device ([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list)) | `IndexedDbNotificationListStore` | The same; it is device data |

The port names and fakes are **Approved (FND-44)**. The SMS code banner
is [Account](account.md)'s, shown in the same banner area. The ports' methods, as built in I02
(Implemented):

```ts
abstract class PushNotifications {
    requestPermission(): Promise<PushPermission>;
    watch(listener: (received: IReceivedNotification) => void): ISubscription;
}
abstract class NotificationSettingsStore {
    read(): Promise<NotificationSettings>;
    save(settings: NotificationSettings): Promise<void>;
}
abstract class NotificationListStore {
    readAll(): Promise<List<Notification>>;
    put(notification: Notification): Promise<void>;
    clear(): Promise<void>;
}
// IReceivedNotification: notification (unread) and didArriveWhileClosed.
```

Application's `NotificationCentre` receives every notification and decides what to do with it:
a kind the settings turn off is dropped; the rest go into the list, unread, and raise a banner
unless they came while the app was closed or the screen in view shows what they are about. One
banner shows at a time and the rest wait their turn. The shell reads it:

```ts
class NotificationCentre {
    start(): Promise<void>;
    stop(): void;
    banner(): Notification | undefined;
    notifications(): List<Notification>; // newest first
    unreadCount(): Count;
    hasUnread(): boolean;
    watch(listener: () => void): ISubscription;
    showing(target: NotificationTarget | undefined): void; // what the screen in view shows
    openBanner(): Promise<NotificationTarget | undefined>;
    dismissBanner(): void;
    open(id: NotificationId): Promise<NotificationTarget | undefined>;
    clear(): Promise<void>; // at sign-out, account deletion and reset
}
```

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/notifications/` | A notification, its kind and event, what it opens, whether it is read, and the settings | Implemented |
| `src/application-core/notifications/` | The `PushNotifications`, `NotificationSettingsStore` and `NotificationListStore` ports, and the banner queue and list as pure steps | Implemented |
| `src/application/notifications/` | `NotificationCentre`: receives notifications, decides which to show, and keeps the list | Implemented |
| `src/infrastructure/notifications/` | `FakePushNotifications` and its rules, `IndexedDbNotificationSettingsStore`, `IndexedDbNotificationListStore`, and their persisted records | Implemented |
| `src/ui/system/components/notification-banner/` | The banner, with swipe to dismiss | Implemented |
| `src/ui/notifications/` | Read-only: the notifications list behind the bell at `/notifications`, and the profile's notification settings section | Implemented read-only; marking read and changing settings Planned for I03 |
| `src/ui/system/text/notification-list-text.ts` | The notifications list's words, one of the text catalogue's per-module files | Implemented |
