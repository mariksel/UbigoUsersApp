/**
 * Whether the customer the fake backend answers for is a member now, as the backend knows from
 * their session: a member's delivery is free through the membership, so the "free delivery"
 * filter shows them every place (FND-78, FND-100). Restaurants may not use Membership, so the
 * composition root gives the Restaurants fake this check. It goes away with the fakes.
 */
export abstract class MemberCheck {
    /** Whether the signed-in customer is a member now; a guest is not. */
    abstract isSignedInMember(): Promise<boolean>;
}
