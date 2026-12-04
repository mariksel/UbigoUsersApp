/**
 * Why a group order could not do what was asked (docs/design/modules/group-orders.md). No one
 * signed in fails as Account's `session.ended`; a restaurant, item or option not found fails as
 * Restaurants' codes do.
 */
export const GroupOrderFailure = {
    /** No such group order or link, or the signed-in customer has not joined it. */
    NotFound: 'groupOrder.notFound',
    /** The item is not on the restaurant's menu. */
    ItemNotFound: 'groupOrder.itemNotFound',
    /** The item's restaurant would be a fourth: a group order has at most three (FND-57). */
    TooManyRestaurants: 'groupOrder.tooManyRestaurants',
    /**
     * The item's restaurant lies more than 2 km, in a straight line, from the group order's first
     * restaurant (FND-57).
     */
    RestaurantTooFar: 'groupOrder.restaurantTooFar',
    /** The group order already has 10 people, the most it can have (FND-100). */
    Full: 'groupOrder.full',
    /**
     * The host placed or cancelled the group order: its link no longer works, and it can no
     * longer be changed (FND-100).
     */
    Closed: 'groupOrder.closed',
    /** Only the host can do this (FND-75, FND-100). */
    NotHost: 'groupOrder.notHost',
    /** The host cannot leave their group order, only cancel it (FND-100, U207). */
    HostCannotLeave: 'groupOrder.hostCannotLeave',
    /** The line is another member's: each person edits only their own items (FND-100). */
    NotYours: 'groupOrder.notYours',
    /** No such line in the shared cart. */
    LineNotFound: 'groupOrder.lineNotFound',
    /** The signed-in customer is not a member of the group order, so cannot follow it (U233). */
    NotMember: 'groupOrder.notMember',
    /** The host has not placed the group order as an order, so it has no status yet (U233). */
    NotPlaced: 'groupOrder.notPlaced',
} as const;

/** Why a member could not follow the order their group order was placed as (U231, U233). */
export type PlacedGroupOrderFailure =
    | typeof GroupOrderFailure.NotFound
    | typeof GroupOrderFailure.NotMember
    | typeof GroupOrderFailure.NotPlaced;

/** One of the values of {@link GroupOrderFailure}. */
export type GroupOrderFailure = (typeof GroupOrderFailure)[keyof typeof GroupOrderFailure];
