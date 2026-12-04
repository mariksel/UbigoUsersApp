import type { CustomerId } from '../account/customer-id';
import type { PersonName } from '../account/person-name';
import type { Instant } from '../system/time/instant';

/** A signed-in customer in a group order: the host, or a friend who joined through the link. */
export interface IGroupMember {
    /** Their account. */
    readonly customerId: CustomerId;
    /** Their name when they joined, for labelling their lines; null when they had given none. */
    readonly name: PersonName | null;
    /** When they started or joined it. */
    readonly joinedAt: Instant;
}
