import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A message in a conversation with support, as the backend keeps it. */
export type MessageId = BrandedId<'MessageId'>;
/** Marks text as a message's ID, which must be well formed. */
export const toMessageId = (value: string): MessageId => toBrandedId('MessageId', value);
