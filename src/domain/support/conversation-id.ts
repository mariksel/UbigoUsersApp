import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A conversation with support. */
export type ConversationId = BrandedId<'ConversationId'>;
/** Marks text as a conversation's ID, which must be well formed. */
export const toConversationId = (value: string): ConversationId =>
    toBrandedId('ConversationId', value);
