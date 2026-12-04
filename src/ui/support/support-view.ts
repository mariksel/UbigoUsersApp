import { AccountFailure } from '../../application-core/account/account-failure';
import type { OpenConversationFailure } from '../../application-core/support/support-chat-api';
import type { IConversationEntry } from '../../application/support/support-conversations';
import type { IChatLine } from '../../domain/support/chat-line';
import { MessageAuthor } from '../../domain/support/message-author';
import type { Result } from '../../domain/system/results/result';
import { formatTimeOfDay } from '../../domain/system/time/tirane-time';
import { conversationLink } from '../shell/paths';
import { ChatAuthor } from '../system/components/chat-bubble/chat-message-view';
import type { IChatMessage as IChatBubbleMessage } from '../system/components/chat-bubble/chat-message-view';
import { IconName } from '../system/components/icon/icon-shapes';
import { TEXT } from '../system/text/text';

/** A conversation as the chat list shows it. */
export interface IConversationRow {
    /** Which conversation it is. */
    readonly id: string;
    /** What it is about: `Ubigo support`, or `Order UB-1042 · Pizzeria Vesa`. */
    readonly title: string;
    /** Its latest message, or what an empty one is for. */
    readonly preview: string;
    /** When its latest message was sent: `19:21`; empty with none. */
    readonly when: string;
    /** Its screen: `/support/<id>`. */
    readonly link: string;
    /** Its icon: the chat's, or an order's. */
    readonly icon: IconName;
}

/** A conversation as its screen shows it. */
export interface IConversationView {
    /** What it is about, under the screen's title. */
    readonly title: string;
    /** Its messages as chat bubbles, after a note naming the order it is about. */
    readonly messages: readonly IChatBubbleMessage[];
    /** Whether it has no messages yet. */
    readonly isEmpty: boolean;
}

/** What a conversation is about. */
function titleOf(entry: IConversationEntry): string {
    const { order } = entry;
    return order === null
        ? TEXT.support.general
        : TEXT.support.aboutOrder(order.number, order.restaurantName);
}

/** A conversation's latest message, as its row previews it. */
function previewOf(entry: IConversationEntry, latest: IChatLine | undefined): string {
    if (latest === undefined) {
        return entry.order === null ? TEXT.support.generalText : TEXT.support.noMessages;
    }
    return latest.author === MessageAuthor.Customer
        ? TEXT.support.youWrote(latest.text)
        : latest.text;
}

/** A conversation's row in the chat list. */
export function conversationRow(entry: IConversationEntry): IConversationRow {
    const { conversation, order } = entry;
    const latest = conversation.lines().last();
    return {
        id: conversation.id,
        title: titleOf(entry),
        preview: previewOf(entry, latest),
        when: latest === undefined ? '' : formatTimeOfDay(latest.at),
        link: conversationLink(conversation.id),
        icon: order === null ? IconName.Chat : IconName.Orders,
    };
}

/** A message as a chat bubble shows it. */
export function bubbleOf(line: IChatLine): IChatBubbleMessage {
    const author =
        line.author === MessageAuthor.Customer ? ChatAuthor.Customer : ChatAuthor.Support;
    return { author, text: line.text, time: formatTimeOfDay(line.at) };
}

/** A conversation's screen: an order's opens with a note naming the order (FND-17). */
export function conversationView(entry: IConversationEntry): IConversationView {
    const { conversation, order } = entry;
    const lines = conversation.lines();
    const bubbles = lines.map(bubbleOf).toArray();
    const note: IChatBubbleMessage[] =
        order === null
            ? []
            : [
                  {
                      author: ChatAuthor.System,
                      text: TEXT.support.chatAboutOrder(order.number),
                      time: '',
                  },
              ];
    return {
        title: titleOf(entry),
        messages: [...note, ...bubbles],
        isEmpty: lines.isEmpty(),
    };
}

/** What the support chat shows: loading, signed out, failed, the chat list, a chat, or none. */
export const SupportState = {
    Loading: 'loading',
    SignedOut: 'signedOut',
    Failed: 'failed',
    List: 'list',
    Conversation: 'conversation',
    NotFound: 'notFound',
} as const;

/** One of the support chat's states. */
export type SupportState = (typeof SupportState)[keyof typeof SupportState];

/** What the support chat shows. */
export interface ISupportView {
    /** Which state it is in. */
    readonly state: SupportState;
    /** The chat list's rows; empty unless it shows the list. */
    readonly rows: readonly IConversationRow[];
    /** The chat open; null unless it shows one. */
    readonly conversation: IConversationView | null;
}

const stateView = (state: SupportState): ISupportView => ({ state, rows: [], conversation: null });

/** The state a read that has not succeeded puts the chat in. */
function unreadState(read: { readonly code: OpenConversationFailure } | undefined): ISupportView {
    if (read === undefined) {
        return stateView(SupportState.Loading);
    }
    const isSignedOut = read.code === AccountFailure.SessionEnded;
    return stateView(isSignedOut ? SupportState.SignedOut : SupportState.Failed);
}

/** The chat list, for the conversations read, or undefined while they are read. */
export function supportListView(
    read: Result<readonly IConversationEntry[], OpenConversationFailure> | undefined,
): ISupportView {
    if (read === undefined || !read.isOk) {
        return unreadState(read);
    }
    const rows = read.value.map(conversationRow);
    return { state: SupportState.List, rows, conversation: null };
}

/** A chat's screen, for the conversation found, or undefined while it is looked for. */
export function supportConversationView(
    read: Result<IConversationEntry | undefined, OpenConversationFailure> | undefined,
): ISupportView {
    if (read === undefined || !read.isOk) {
        return unreadState(read);
    }
    const entry = read.value;
    if (entry === undefined) {
        return stateView(SupportState.NotFound);
    }
    const conversation = conversationView(entry);
    return { state: SupportState.Conversation, rows: [], conversation };
}
