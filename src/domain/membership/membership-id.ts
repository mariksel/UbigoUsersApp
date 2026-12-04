import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A customer's membership, from joining until it ends. */
export type MembershipId = BrandedId<'MembershipId'>;
/** Marks text as a membership's ID, which must be well formed. */
export const toMembershipId = (value: string): MembershipId => toBrandedId('MembershipId', value);
