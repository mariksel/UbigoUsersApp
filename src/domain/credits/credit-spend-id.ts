import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A spend of credits on an order (FND-67). */
export type CreditSpendId = BrandedId<'CreditSpendId'>;
/** Marks text as a credit spend's ID, which must be well formed. */
export const toCreditSpendId = (value: string): CreditSpendId =>
    toBrandedId('CreditSpendId', value);
