/**
 * Whether the customer the fake backend answers for is new: signed in and never ordered, as the
 * Checkout fake counts it for the first-order offer, so a listing's offers count the first-order
 * offer only for them (I02-E08-003). Restaurants may not use Orders, so the composition root
 * gives the Restaurants fake this check. It goes away with the fakes.
 */
export abstract class NewCustomerCheck {
    /** Whether the signed-in customer has never ordered; a guest is not counted as new. */
    abstract isSignedInNewCustomer(): Promise<boolean>;
}
