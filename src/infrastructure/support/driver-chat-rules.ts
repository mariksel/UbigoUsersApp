import type { List } from 'immutable';

import type { IChatMessage } from '../../domain/support/chat-message';
import type { ConversationId } from '../../domain/support/conversation-id';
import { MessageAuthor } from '../../domain/support/message-author';
import type { MessageId } from '../../domain/support/message-id';
import { toMessageId } from '../../domain/support/message-id';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { earlierOf } from '../../domain/system/time/instant';
import type { IChat, IPendingReply } from './chat';
import { messageWithKey, withCustomerMessage, withRepliesSent } from './chat-rules';
import type { IDriverRoute } from './driver-assignments';

/**
 * The fake backend's rules for the chat with the driver, as pure functions: it holds the
 * customer's and the driver's messages, each once, and the fake driver's script (FND-100, U206).
 * When it opens and closes is the domain's `driverChatState`.
 */

const SECONDS_TO_NOTE = 20;

/** What the fake driver writes (FND-100, U206). */
export const DriverLine = {
    /** At the first pick-up. */
    OnMyWay: 'On my way',
    /** On arrival at the customer. */
    Outside: 'I am outside',
    /** About 20 seconds after each of the customer's messages. */
    Noted: 'OK, noted',
} as const;

/** How long the fake driver takes to answer a customer's message: 20 seconds (FND-100). */
export const DRIVER_REPLY_DELAY = Duration.ofSeconds(SECONDS_TO_NOTE);

/** A line of the fake driver's script: its ID's ending, what it says, and when. */
interface IScriptedLine {
    readonly key: string;
    readonly text: string;
    readonly at: Instant;
}

/** The messages a chat gained, and the chat with them. */
export interface IDriverMessagesSent {
    readonly chat: IChat;
    readonly sent: List<IChatMessage>;
}

/**
 * The fake driver's script for a route: "On my way" at the first pick-up and "I am outside" on
 * arrival, each only if the order had not ended undelivered by then.
 */
function scriptOf(route: IDriverRoute): readonly IScriptedLine[] {
    const lines: readonly IScriptedLine[] = [
        { key: 'on-my-way', text: DriverLine.OnMyWay, at: route.firstPickUpAt },
        { key: 'outside', text: DriverLine.Outside, at: route.arrivesAt },
    ];
    const ended = route.endedUndeliveredAt;
    return lines.filter((line) => ended === undefined || line.at.isBefore(ended));
}

/** The ID of a scripted line in a conversation, the same each time, so it is sent once. */
export const scriptedMessageId = (conversationId: ConversationId, key: string): MessageId =>
    toMessageId(`${conversationId}.${key}`);

/** The scripted lines due by a moment that a chat does not have yet, as messages. */
function scriptDue(chat: IChat, route: IDriverRoute, now: Instant): readonly IChatMessage[] {
    return scriptOf(route)
        .filter((line) => !line.at.isAfter(now))
        .map((line): IChatMessage => ({
            id: scriptedMessageId(chat.conversationId, line.key),
            author: MessageAuthor.Driver,
            text: line.text,
            sentAt: line.at,
            idempotencyKey: null,
        }))
        .filter((message) => !chat.messages.some((known) => known.id === message.id));
}

/**
 * The chat with a message added, oldest first; a customer's message whose key it already has,
 * or a message whose ID it already has, changes nothing.
 */
export function withChatMessage(chat: IChat, message: IChatMessage): IChat {
    const key = message.idempotencyKey;
    const isKeyKnown = key !== null && messageWithKey(chat, key) !== undefined;
    const isIdKnown = chat.messages.some((known) => known.id === message.id);
    if (isKeyKnown || isIdKnown) {
        return chat;
    }
    const added = chat.messages.push(message);
    const messages = added.sortBy((kept) => kept.sentAt.epochMilliseconds);
    return { ...chat, messages };
}

/**
 * The chat with a customer's message, and the fake driver's "OK, noted" 20 seconds later; a
 * message whose key it already has changes nothing.
 */
export function withCustomerDriverMessage(chat: IChat, message: IChatMessage): IChat {
    const key = message.idempotencyKey;
    if (key !== null && messageWithKey(chat, key) !== undefined) {
        return chat;
    }
    const dueAt = message.sentAt.plus(DRIVER_REPLY_DELAY);
    const reply: IPendingReply = { text: DriverLine.Noted, dueAt };
    return withCustomerMessage(chat, message, reply);
}

/**
 * The chat with the driver's messages due by a moment: the replies whose time has come, with one
 * of the IDs given each, in turn, and the scripted lines of its route, if any; and those
 * messages, oldest first.
 */
export function withDriverMessagesDue(
    chat: IChat,
    route: IDriverRoute | undefined,
    now: Instant,
    ids: List<MessageId>,
): IDriverMessagesSent {
    const replied = withRepliesSent(chat, now, ids, MessageAuthor.Driver);
    const lines = route === undefined ? [] : scriptDue(replied.chat, route, now);
    const sent = replied.sent.concat(lines).sortBy((message) => message.sentAt.epochMilliseconds);
    const messages = replied.chat.messages
        .concat(lines)
        .sortBy((message) => message.sentAt.epochMilliseconds);
    return { chat: { ...replied.chat, messages }, sent };
}

/**
 * The next moment after now a route needs the fake: its driver assigned, which opens the chat,
 * or a scripted line due; undefined when there is none.
 */
export function nextOnRoute(route: IDriverRoute, now: Instant): Instant | undefined {
    const times = [route.assignedAt, ...scriptOf(route).map((line) => line.at)];
    return times
        .filter((at) => at.isAfter(now))
        .reduce<Instant | undefined>(
            (earliest, at) => (earliest === undefined ? at : earlierOf(earliest, at)),
            undefined,
        );
}
