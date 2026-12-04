# Support

Owns the only way a customer gets help: the in-app chat with Ubigo support; and, for the
extended features, the text chat with the driver.

## Version and status

- **Design version:** `D0.4.3`.
- **Status:** The port and its fake with auto-replies are Implemented in I02
  ([I02-E04-011](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-011-support-chat-fake-with-auto-replies.md));
  the chat screen, read-only, and the service that lists the customer's chats are Implemented in
  I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations),
  [I02-E06-004](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-004-account-support-and-notifications-screens.md));
  sending, retrying and watching, and the screen's actions, are Planned for I03. The chat is
  approved in
  [FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support), as amended; the
  module's boundary is approved in the [module map](README.md). The port and its fake, with
  auto-replies, are built in the foundations initiative (I02), the screens in I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details first
  settled in the I02 code were the builder's call and are marked **Approved (FND-53)**: the user
  approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).
- **Extended features:** the chat with the driver belongs to this module, **Approved (FND-99)**
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
  Its port and fake are Implemented in I02-E08 (I02-E08-023); its screens are Planned for
  I03-E28
  ([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes),
  [FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).

## Current and approved responsibilities

Serves [support chat](../requirements.md#support-chat).

- The chat with support, about an order or in general, built into the app.
- The text chat with the driver, its fake Implemented in I02-E08 and its screen Planned for I03,
  which reuses this module's chat as a second kind of conversation, tied to the order
  ([FND-90](../decisions/project-foundation.md#fnd-90--chatting-with-the-driver),
  [FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
- It leaves problem reports to [Problem Reports](problem-reports.md); this module stays chat only
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
- It leaves the order to [Orders](orders.md) and the banner for a reply to
  [Notifications](notifications.md).

## Key business rules

- Chat with support is the only way to get help: no call buttons, no driver contact, no restaurant
  contact ([FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)).
  **Superseded** in part by
  [FND-90](../decisions/project-foundation.md#fnd-90--chatting-with-the-driver), which adds a
  text chat with the driver, from the driver's assignment to 1 hour after delivery
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U177),
  and
  [FND-82](../decisions/project-foundation.md#fnd-82--reporting-a-problem-with-an-order-and-refunds),
  which adds problem reports. The driver chat is in this module and problem reports in
  [Problem Reports](problem-reports.md), **Approved (FND-99)**
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
  There are no phone calls with the driver
  ([FND-90](../decisions/project-foundation.md#fnd-90--chatting-with-the-driver)).
- The chat is built into the app, and its messages go through Ubigo's own backend API; the fake
  provides that API until the backend builds it
  ([FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)).
- After the restaurant accepts an order, cancelling it goes through support
  ([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation)).
- **Approved (FND-44):**
  - The chat needs sign-in, since support must know who writes.
  - A conversation can be about one order, opened from that order, which the chat shows at its top;
    or general, opened from the profile.
  - Messages are text only; no photos or files in the first release.
  - A message shows whether it is sending, sent, or failed with a retry; each message carries an
    `idempotencyKey` ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)), so a
    retry cannot send it twice.
  - The fake support agent replies automatically ([fake
    backend](../integrations/fake-backend.md#chat-auto-replies)).
- **Approved (FND-53):**
  - A customer has one conversation per order and one general conversation; opening one that
    does not exist yet starts it empty.
  - A message has no length limit; a blank one is refused.
  - The failure codes are `support.conversationNotFound` and `support.emptyMessage`; Orders'
    `order.notFound` and Account's `session.ended` pass through unchanged. They keep the names the
    code uses
    ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
  - The fake agent's auto-replies follow the rules on the
    [fake backend](../integrations/fake-backend.md#chat-auto-replies) page, including those first
    settled in I02.
- **Approved (FND-53)**, the read-only chat screen of I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)):
  - The port has no call that lists a customer's conversations. `SupportConversations`, an
    application service in `src/application/support/support-conversations.ts`, opens the general
    conversation and one for each of the customer's 20 latest orders, which starts any not
    started yet, empty, as opening does. The list shows the general chat first, then each order's
    chat that has messages, newest order first; empty order chats are hidden.
  - The chat screen has no mockup. It is built from the design system's cards, list rows and chat
    bubbles: the list of chats at `/support`, and a chat's messages at
    `/support/:conversationId`, with the composer shown but inactive until I03.
  - A signed-out customer sees Account's sign-in prompt
    ([Account](account.md#key-business-rules)) until the sign-in guard comes in I03.

- The driver chat ([FND-90](../decisions/project-foundation.md#fnd-90--chatting-with-the-driver),
  [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)):
  - It opens when a driver is assigned, and the customer can write until 1 hour after delivery,
    on the way or delivered; after that it stays readable in the order, and sending is refused
    as `support.driverChatClosed` (U177, U225).
  - Driver messages appear as in-app banners and in the notifications list, following the
    order-updates setting (U192, U193); [Notifications](notifications.md) raises them,
    Implemented in I02-E08.
  - Implemented in the fake: an order that ended undelivered after a driver was assigned keeps its
    chat readable; one that ended before keeps none. The failure codes
    `support.driverNotAssigned` and `support.driverChatClosed` are added; the time a driver is
    assigned comes from Orders' fakes.
  - There is one chat for each delivery, combined or not, opening when its driver is assigned.
    The fake driver writes On my way at the first pick-up and I am outside on arrival, and
    answers OK, noted 20 seconds after each customer message; Demo can make the driver send any
    text (U206). Implemented in the fake.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Account](account.md) (the signed-in customer), [Orders](orders.md) (the order a chat
  is about), and [System](system.md).
- **Used by:** [Notifications](notifications.md) (support replies), and [Demo](demo.md) (sends a
  support reply now).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `SupportChatApi` | The backend's chat: conversations, sending, and new messages as they arrive | `FakeSupportChatApi`: stores chats in IndexedDB ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)) and replies as a support agent after a delay on the clock | The messages through the Ubigo backend's API in I04 ([FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support), [FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)); live delivery decided in I05 ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now), [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)) |

The port name and fake are **Approved (FND-44)**. The port's methods, as built in I02
(Implemented):

```ts
abstract class SupportChatApi {
    openConversation(orderId: OrderId | null): Promise<Result<Conversation, OpenConversationFailure>>;
    sendMessage(request: ISendMessageRequest): Promise<Result<IChatMessage, SendMessageFailure>>;
    watchMessages(listener: (arrival: IMessageArrival) => void): ISubscription;
}
// ISendMessageRequest: conversationId, idempotencyKey, text.
// IMessageArrival: conversationId, orderId (or null), message, isCatchUp.

abstract class DriverChatApi {
    openDriverConversation(orderId: OrderId): Promise<Result<IDriverConversation, OpenDriverConversationFailure>>;
    sendDriverMessage(request: ISendMessageRequest): Promise<Result<IChatMessage, SendDriverMessageFailure>>;
    watchDriverMessages(listener: (arrival: IMessageArrival) => void): ISubscription;
}
// IDriverConversation: conversation, isWritable.
```

`FakeDriverChatApi` (Implemented in I02-E08) keeps driver chats in the `driver-chats` store,
follows the fake driver's script from the delivery plan (`driver-chat-rules.ts`,
`OrdersDriverAssignments`), wakes through the Scheduler for each line and reply, and has a hook
for Demo, `addDriverMessage`, that stands for the driver writing any text.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/support/` | Conversations, messages, their authors and delivery states, and the failure codes | Implemented |
| `src/application-core/support/` | The `SupportChatApi` port, its request and `IMessageArrival` | Implemented |
| `src/application/support/` | `SupportConversations`: the customer's chats, listed and found by ID | Implemented |
| `src/application/support/` | Use cases: send, retry, watch | Planned for I03 |
| `src/infrastructure/support/` | `FakeSupportChatApi`, the chat and auto-reply rules, the `chats` store and the persisted chat | Implemented |
| `src/ui/support/` | The chat screen, read-only: the list of chats and a chat's messages. The chat bubble is a design-system component | Implemented read-only; sending Planned for I03 |
| `src/ui/system/text/support-text.ts` | The chat screen's words, one of the text catalogue's per-module files | Implemented |
| `src/domain/support/`, `src/application-core/support/`, `src/infrastructure/support/` | The driver chat as a second kind of conversation: its window, the `DriverChatApi` port, `FakeDriverChatApi` and the `driver-chats` store | Implemented |
| `src/application/support/`, `src/ui/support/` | The driver chat's use cases and screen | Planned for I03-E28 |
