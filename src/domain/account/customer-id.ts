import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A customer's account: the identity the phone number signs in to (FND-9). */
export type CustomerId = BrandedId<'CustomerId'>;
/** Marks text as a customer's ID, which must be well formed. */
export const toCustomerId = (value: string): CustomerId => toBrandedId('CustomerId', value);
