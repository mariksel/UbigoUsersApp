import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A saved delivery address, in the account or on the device before sign-in. */
export type AddressId = BrandedId<'AddressId'>;
/** Marks text as an address's ID, which must be well formed. */
export const toAddressId = (value: string): AddressId => toBrandedId('AddressId', value);
