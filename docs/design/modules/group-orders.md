# Group Orders

Owns a group order: the shared cart a host starts, the link friends join through, and their
labelled items, until the host checks it out.

## Version and status

- **Design version:** `D0.3.3`.
- **Status:** **Approved (FND-99)**: the module, its boundary and its edges, proposed on
  2026-12-04 as the builder's call, were approved by the user
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
  The rules below are Approved by the records they cite; the port's name and calls were the
  builder's call and are **Approved (FND-102)**: the user approved them at the second I02 stage
  gate ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).
  Its domain, port and fake are Implemented in I02-E08
  (I02-E08-018); its screens are Planned for I03-E16
  ([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes),
  [FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).

## Current and approved responsibilities

Serves the group orders section of the [requirements](../requirements.md) (REQ-GRP).

- Starting a group order, its share link, joining, and each participant's items in the shared
  cart, labelled with their name.
- It reuses the lines and the combined-delivery limits of [Cart](cart.md), and leaves checkout,
  placing and paying to [Orders](orders.md).
- A separate module, because [Cart](cart.md) is kept on the device only (Approved (FND-44)),
  while a shared cart has to go through the backend so friends can add to it.

## Key business rules

- A host can start a group order and share a link; friends add their own items to one shared
  cart, each labelled with their name; the host places the order and pays
  ([FND-75](../decisions/project-foundation.md#fnd-75--group-orders)).
- Only signed-in app users can join through the link
  ([FND-75](../decisions/project-foundation.md#fnd-75--group-orders)).
- A group order may include up to three restaurants under the combined-delivery rules
  ([FND-75](../decisions/project-foundation.md#fnd-75--group-orders),
  [FND-55](../decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants)
  to [FND-63](../decisions/project-foundation.md#fnd-63--rating-a-combined-delivery)).
- A group order needs a signed-in host; friends join by the link, signed in, up to 10 people in
  all. Each person edits only their own items, and the host can remove anyone's; each line shows
  whose it is. The link works until the host places or cancels the order; friends then see its
  status, read-only
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- A hosted group order counts toward the limit of five orders in progress, which
  [Orders](orders.md) enforces
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- Implemented in the fake: the failure codes `groupOrder.notFound`, `groupOrder.itemNotFound`,
  `groupOrder.tooManyRestaurants`, `groupOrder.restaurantTooFar`, `groupOrder.full`,
  `groupOrder.closed`, `groupOrder.notHost`, `groupOrder.notYours`,
  `groupOrder.lineNotFound`, and, when a member follows the placed order,
  `groupOrder.notMember` and `groupOrder.notPlaced`. A member is listed once; joining again is
  harmless. A restaurant left with no lines leaves the group order.
- A friend can leave a group order, which removes their items; the host cannot leave, only
  cancel (`groupOrder.hostCannotLeave`). The invite is an app link with a random code, such as
  `/group/7K2M-QX9P`, shared through the phone's share sheet
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U207).
  Implemented in the fake: `JoinToken` is the code, `joinLinkPath` makes the link's path and
  `readJoinToken` reads a code from a link or typed text; the share sheet is for I03.
- Demo's controls stand for friends on other devices, through the fake's hooks, **Approved
  (FND-99)** ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features), U200).
  The sample data holds one open group order from Pizzeria Vesa that the demo customer hosts,
  with the invite code `7K2M-QX9P`, which the sample friend Ana has joined
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U212;
  [fake backend](../integrations/fake-backend.md#sample-data)).
- Members follow the placed order through Orders, over the approved Orders → Group Orders
  edge, with no change to the graph (U231, U233, the builder's call, **Approved (FND-102)**):
  `DeliveryPartsApi.getGroupOrderProgress(groupOrderId)` gives the order's status, its arrival
  time and each part with its status, read only. The Orders fake asks Group Orders, read only,
  for the order the group order was placed as, for the signed-in member
  (`FakeGroupOrdersApi.placedOrderFor`), and refuses a customer not in it
  (`groupOrder.notMember`), a group order not placed yet (`groupOrder.notPlaced`) or none
  (`groupOrder.notFound`).

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Account](account.md) (the host and the friends who join),
  [Restaurants](restaurants.md) (items, options and prices), [Cart](cart.md) (the lines and
  limits of a cart), and [System](system.md).
- **Used by:** [Orders](orders.md) (the shared cart the host checks out),
  [Notifications](notifications.md) (friends joining and the host placing) and [Demo](demo.md)
  (a friend joins and edits), the last two **Approved (FND-99)** (U199, U200).

**Approved (FND-99):** group orders are their own module, with their own backend port for the
shared cart; Orders uses it when the host places the order, and the personal cart stays on the
device ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
Keeping group orders in Cart, which would then use Account, was the other choice.

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `GroupOrdersApi` (Approved (FND-102)) | The backend's shared carts: start, join by link, add and change items, and changes as friends add them | `FakeGroupOrdersApi` (Implemented in I02-E08): keeps shared carts in the `group-orders` store ([fake backend](../integrations/fake-backend.md#group-orders)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)); how the link opens the native app is settled in I05 ([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)) |

The port's calls, as built in I02-E08 (Implemented; their names **Approved (FND-102)**):

```ts
abstract class GroupOrdersApi {
    startGroupOrder(request); joinGroupOrder(joinToken); getGroupOrder(groupOrderId);
    addItem(request); changeLineQuantity(request); removeLine(request);
    markPlaced(groupOrderId, orderId); // Orders calls it when the host places the order
    cancelGroupOrder(groupOrderId); leaveGroupOrder(groupOrderId);
    watchGroupOrder(groupOrderId, listener);
}
```

`FakeGroupOrdersApi` also has hooks for Demo that stand for a friend on another device:
`joinAs`, `addItemAs`, `changeLineQuantityAs`, `removeLineAs` and `leaveAs`; and
`checkPlacingAs` and `markPlacedAs`, through which the Checkout fake checks, before charging,
that the host can place the group order as this order, and then marks it placed; a refusal
(`groupOrder.notFound`, `groupOrder.notHost` or `groupOrder.closed`) stops the placing.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/group-orders/` | The group order, its status, its members and their labelled lines, and the failure codes | Implemented |
| `src/application-core/group-orders/` | The `GroupOrdersApi` port | Implemented |
| `src/infrastructure/group-orders/` | `FakeGroupOrdersApi`, its Demo hooks and the `group-orders` store | Implemented |
| `src/composition/fakes/group-orders.providers.ts` | Binds the port to its fake and adds it to Account's deletion hooks | Implemented |
| `src/application/group-orders/`, `src/ui/group-orders/` | Use cases and screens: start, share, join, the shared cart | Planned for I03-E16 |
