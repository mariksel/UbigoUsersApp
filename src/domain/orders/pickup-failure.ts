/** Why a pickup order cannot be placed or collected (FND-74, FND-100), each a dotted code. */
export const PickupFailure = {
    /** A pickup order holds one restaurant's items only. */
    OneRestaurantOnly: 'order.pickupOneRestaurant',
    /** The place does not offer pickup: Ubigo's products are delivered only (U220). */
    NotOffered: 'order.pickupNotOffered',
    /** The order is delivered, not collected. */
    NotPickup: 'order.notPickup',
    /** The order is not ready for pickup, so it cannot be marked collected. */
    NotReady: 'order.notReadyForPickup',
} as const;

/** One of the values of {@link PickupFailure}. */
export type PickupFailure = (typeof PickupFailure)[keyof typeof PickupFailure];
