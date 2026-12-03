# Support

Owns the only way a customer gets help: the in-app chat with Ubigo support.

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Planned: no source exists. The chat is approved in
  [FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support), as amended; the
  module's boundary is approved in the [module map](README.md). The port and its fake, with
  auto-replies, are built in the foundations initiative (I02), the screens in I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)).

## Current and approved responsibilities

Serves [support chat](../requirements.md#support-chat).

- The chat with support, about an order or in general, built into the app.
- It leaves the order to [Orders](orders.md) and the banner for a reply to
  [Notifications](notifications.md).

## Key business rules

- Chat with support is the only way to get help: no call buttons, no driver contact, no restaurant
  contact ([FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)).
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

The port name and fake are **Approved (FND-44)**.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/support/` | Conversations and messages | Planned |
| `src/application-core/support/` | The `SupportChatApi` port | Planned |
| `src/application/support/` | Use cases: open a conversation, send, retry, watch | Planned |
| `src/infrastructure/support/` | `FakeSupportChatApi`, the auto-reply rules, and the persisted chat | Planned |
| `src/ui/support/` | The chat screen and the help entry points | Planned |
