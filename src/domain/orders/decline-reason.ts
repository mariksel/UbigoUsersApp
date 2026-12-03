/**
 * Why a restaurant declined an order, as a code the customer sees in words from the text
 * catalogue (docs/design/integrations/fake-backend.md, "Decline and cancel").
 */
export const DeclineReason = {
    /** "The kitchen is too busy right now." */
    KitchenBusy: 'kitchenBusy',
    /** "An item you ordered is no longer available." */
    ItemUnavailable: 'itemUnavailable',
} as const;

/** One of the values of {@link DeclineReason}. */
export type DeclineReason = (typeof DeclineReason)[keyof typeof DeclineReason];
