import { TEXT } from '../../text/text';

/** Who a chat message is from: the customer, support, or the app itself. */
export const ChatAuthor = { Customer: 'customer', Support: 'support', System: 'system' } as const;

/** One of the chat authors. */
export type ChatAuthor = (typeof ChatAuthor)[keyof typeof ChatAuthor];

/** A message in the support chat, as plain data from the conversation (FND-17). */
export interface IChatMessage {
    readonly author: ChatAuthor;
    readonly text: string;
    /** When it was sent, already written: `19:20`. Empty for a system note. */
    readonly time: string;
}

/** A message as shown: who sent it, for screen readers, and the line under it. */
export interface IChatMessageView {
    readonly isSystem: boolean;
    readonly sender: string;
    readonly meta: string;
}

/** The customer's messages show the time; support's add "Ubigo support"; notes show neither. */
export function chatMessageView(message: IChatMessage): IChatMessageView {
    switch (message.author) {
        case ChatAuthor.Customer:
            return { isSystem: false, sender: TEXT.chat.fromCustomer, meta: message.time };
        case ChatAuthor.Support:
            return {
                isSystem: false,
                sender: TEXT.chat.fromSupport,
                meta: TEXT.chat.supportMeta(message.time),
            };
        case ChatAuthor.System:
            return { isSystem: true, sender: '', meta: '' };
        default:
            return message.author satisfies never;
    }
}
