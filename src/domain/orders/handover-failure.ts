/**
 * Why an order's handover choices are refused (FND-87, FND-89), or its ID check cannot be made to
 * fail, each a dotted code the UI shows in words from the text catalogue.
 */
export const HandoverFailure = {
    /** "Leave at the door" is not allowed when cash is to be collected. */
    LeaveAtDoorWithCash: 'order.leaveAtDoorWithCash',
    /** "Leave at the door" is not allowed when the order holds 18+ items. */
    LeaveAtDoorAgeRestricted: 'order.leaveAtDoorAgeRestricted',
    /** An order with 18+ items needs the customer's confirmation of being 18 or over. */
    AgeNotConfirmed: 'order.ageNotConfirmed',
    /** The order has no ID check to come: no 18+ items, or it is no longer on its way to them. */
    NoIdCheck: 'order.noIdCheck',
} as const;

/** One of the values of {@link HandoverFailure}. */
export type HandoverFailure = (typeof HandoverFailure)[keyof typeof HandoverFailure];

/** Why the backend refuses an order's handover choices when it is placed. */
export type HandoverChoiceFailure =
    | typeof HandoverFailure.AgeNotConfirmed
    | typeof HandoverFailure.LeaveAtDoorAgeRestricted
    | typeof HandoverFailure.LeaveAtDoorWithCash;
