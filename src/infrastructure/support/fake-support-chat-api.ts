import { List } from 'immutable';

import type { SessionStore } from '../../application-core/account/session-store';
import { AccountFailure } from '../../application-core/account/account-failure';
import type { OrdersApi } from '../../application-core/orders/orders-api';
import type { ISubscription } from '../../application-core/system/subscription';
import type { IMessageArrival } from '../../application-core/support/message-arrival';
import type { ISendMessageRequest } from '../../application-core/support/send-message-request';
import type {
    OpenConversationFailure,
    SendMessageFailure,
} from '../../application-core/support/support-chat-api';
import { SupportChatApi } from '../../application-core/support/support-chat-api';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { Clock } from '../../application-core/system/time/clock';
import type { Scheduler } from '../../application-core/system/time/scheduler';
import type { IWakeUp } from '../../application-core/system/time/wake-up';
import type { CustomerId } from '../../domain/account/customer-id';
import type { IChatMessage } from '../../domain/support/chat-message';
import { Conversation } from '../../domain/support/conversation';
import type { ConversationId } from '../../domain/support/conversation-id';
import { MessageAuthor } from '../../domain/support/message-author';
import type { IOutgoingMessage } from '../../domain/support/outgoing-message';
import type { MessageId } from '../../domain/support/message-id';
import { checkMessageText } from '../../domain/support/message-text';
import { SupportFailure } from '../../domain/support/support-failure';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { earlierOf } from '../../domain/system/time/instant';
import type { IAccountDeletionHook } from '../account/account-deletion-hook';
import type { IPersistedAccount } from '../account/persisted-account';
import { ACCOUNTS_STORE } from '../account/persisted-account';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { IOrderContext } from './auto-reply-rules';
import { autoReplyTo } from './auto-reply-rules';
import type { IChat } from './chat';
import {
    hasCustomerWritten,
    isChatAbout,
    messageWithKey,
    newChat,
    nextReplyDue,
    repliesDue,
    withCustomerMessage,
    withRepliesDueNow,
    withRepliesSent,
} from './chat-rules';
import { CHATS_STORE, fromPersistedChat, toPersistedChat } from './chats-store';
import type { IPersistedChat } from './persisted-chat';

/** A conversation as the app sees it, its messages oldest first. */
function conversationOf(chat: IChat): Conversation {
    const messages = chat.messages.sortBy((message) => message.sentAt.epochMilliseconds);
    const outbox = List<IOutgoingMessage>();
    return Conversation.create({
        id: chat.conversationId,
        orderId: chat.orderId,
        messages,
        outbox,
    });
}

/** The replies one chat sent, and whose chat it is. */
interface ISentReplies {
    readonly chat: IChat;
    readonly sent: List<IChatMessage>;
}

/**
 * The chat with support while the fakes are bound (docs/design/modules/support.md,
 * docs/design/integrations/fake-backend.md#chat-auto-replies). It keeps each conversation in the
 * fake backend's `chats` store, and answers as a support agent: a greeting 5 seconds after a
 * conversation's first message, and a reply chosen by its words 10 seconds after each later one,
 * on the clock. A pending reply is stored with its due time, so it arrives even if the app was
 * closed meanwhile; it is sent when the Scheduler wakes the fake then, or at the fake's next use.
 */
export class FakeSupportChatApi extends SupportChatApi implements IAccountDeletionHook {
    private readonly store: FakeStore<IPersistedChat>;
    private readonly accounts: FakeStore<IPersistedAccount>;
    private listeners: readonly ((arrival: IMessageArrival) => void)[] = [];
    private watchingSince: Instant | undefined = undefined;
    private wakeUp: IWakeUp | undefined = undefined;

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly sessions: SessionStore,
        private readonly orders: OrdersApi,
        private readonly clock: Clock,
        private readonly scheduler: Scheduler,
        private readonly random: RandomSource,
    ) {
        super();
        this.store = backend.store(CHATS_STORE);
        this.accounts = backend.store(ACCOUNTS_STORE);
        backend.afterReset(() => {
            this.wakeUp?.cancel();
            this.wakeUp = undefined;
        });
    }

    async openConversation(
        orderId: OrderId | null,
    ): Promise<Result<Conversation, OpenConversationFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const customerId = await this.signedInCustomer();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        if (orderId !== null) {
            const order = await this.orders.getOrder(orderId);
            if (!order.isOk) {
                return order;
            }
        }
        await this.sendRepliesDue();
        const chats = await this.allChats();
        const found = chats.find((chat) => isChatAbout(chat, customerId, orderId));
        if (found !== undefined) {
            const conversation = conversationOf(found);
            return succeed(conversation);
        }
        const conversationId = this.random.newId('ConversationId');
        const chat = newChat(conversationId, customerId, orderId);
        const record = toPersistedChat(chat);
        await this.store.put(record);
        const conversation = conversationOf(chat);
        return succeed(conversation);
    }

    async sendMessage(
        request: ISendMessageRequest,
    ): Promise<Result<IChatMessage, SendMessageFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const text = checkMessageText(request.text);
        if (!text.isOk) {
            return text;
        }
        const customerId = await this.signedInCustomer();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        await this.sendRepliesDue();
        const chat = await this.chatOf(request.conversationId);
        if (chat?.customerId !== customerId) {
            return fail(SupportFailure.ConversationNotFound);
        }
        const sent = messageWithKey(chat, request.idempotencyKey);
        if (sent !== undefined) {
            return succeed(sent);
        }
        const message = await this.addCustomerMessage(chat, request, text.value);
        await this.scheduleNextReply();
        return succeed(message);
    }

    watchMessages(listener: (arrival: IMessageArrival) => void): ISubscription {
        this.watchingSince ??= this.clock.now();
        this.listeners = [...this.listeners, listener];
        void this.sendRepliesDue();
        return {
            stop: (): void => {
                this.listeners = this.listeners.filter((known) => known !== listener);
            },
        };
    }

    /**
     * Sends every reply still to come now, in every conversation, as Demo's "send the support
     * reply now" does (docs/design/modules/demo.md).
     */
    async sendPendingRepliesNow(): Promise<void> {
        const now = this.clock.now();
        const chats = await this.allChats();
        const waiting = chats.filter((chat) => !chat.pendingReplies.isEmpty());
        const updates = waiting.map(async (chat) => {
            await this.store.update(chat.conversationId, (current) => {
                if (current === undefined) {
                    return undefined;
                }
                const stored = fromPersistedChat(current);
                const due = withRepliesDueNow(stored, now);
                return toPersistedChat(due);
            });
        });
        await Promise.all(updates);
        await this.sendRepliesDue();
    }

    /** A customer's chat never stops their account being deleted. */
    hasActiveOrder(): Promise<boolean> {
        return Promise.resolve(false);
    }

    /** Removes a deleted customer's conversations, with their pending replies (REQ-PROF-7). */
    async eraseCustomer(customerId: CustomerId): Promise<void> {
        const chats = await this.allChats();
        const deletes = chats
            .filter((chat) => chat.customerId === customerId)
            .map((chat) => this.store.deleting(chat.conversationId));
        await this.backend.write(deletes);
        await this.scheduleNextReply();
    }

    /**
     * Sends each reply whose time has come, tells the listeners of those in the signed-in
     * customer's conversations, and wakes again for the next.
     */
    private async sendRepliesDue(): Promise<void> {
        const now = this.clock.now();
        const chats = await this.allChats();
        const due = chats.filter((chat) => !repliesDue(chat, now).isEmpty());
        const sending = due.map((chat) => this.sendChatReplies(chat.conversationId, now));
        const sent = await Promise.all(sending);
        const customerId = await this.signedInCustomer();
        sent.forEach((replies) => {
            if (replies !== undefined && replies.chat.customerId === customerId) {
                this.tell(replies);
            }
        });
        await this.scheduleNextReply();
    }

    /**
     * Sends one chat's replies due by a moment, in one transaction, so each is sent once;
     * undefined when the chat has gone.
     */
    private async sendChatReplies(
        conversationId: ConversationId,
        now: Instant,
    ): Promise<ISentReplies | undefined> {
        let result: ISentReplies | undefined;
        await this.store.update(conversationId, (current) => {
            if (current === undefined) {
                return undefined;
            }
            const chat = fromPersistedChat(current);
            const count = repliesDue(chat, now).size;
            const newIds = Array.from({ length: count }, () => this.newMessageId());
            const ids = List(newIds);
            result = withRepliesSent(chat, now, ids);
            return toPersistedChat(result.chat);
        });
        return result;
    }

    private tell({ chat, sent }: ISentReplies): void {
        sent.forEach((message) => {
            const isCatchUp =
                this.watchingSince === undefined || message.sentAt.isBefore(this.watchingSince);
            const arrival: IMessageArrival = {
                conversationId: chat.conversationId,
                orderId: chat.orderId,
                message,
                isCatchUp,
            };
            this.listeners.forEach((listener) => {
                listener(arrival);
            });
        });
    }

    /** Wakes when the earliest reply still to come is due, in place of any wake-up before. */
    private async scheduleNextReply(): Promise<void> {
        const chats = await this.allChats();
        const next = chats.reduce<Instant | undefined>((earliest, chat) => {
            const due = nextReplyDue(chat);
            if (due === undefined) {
                return earliest;
            }
            return earliest === undefined ? due : earlierOf(earliest, due);
        }, undefined);
        this.wakeUp?.cancel();
        this.wakeUp = undefined;
        if (next !== undefined) {
            this.wakeUp = this.scheduler.wakeAt(next, () => {
                this.wakeUp = undefined;
                void this.sendRepliesDue();
            });
        }
    }

    /** Adds a customer's message and its reply to come, once, in one transaction. */
    private async addCustomerMessage(
        chat: IChat,
        request: ISendMessageRequest,
        text: string,
    ): Promise<IChatMessage> {
        const now = this.clock.now();
        const isFirst = !hasCustomerWritten(chat);
        const order = isFirst ? null : await this.orderContext(chat.orderId);
        const reply = autoReplyTo(text, isFirst, order);
        const dueAt = now.plus(reply.delay);
        const message: IChatMessage = {
            id: this.newMessageId(),
            author: MessageAuthor.Customer,
            text,
            sentAt: now,
            idempotencyKey: request.idempotencyKey,
        };
        let kept = message;
        await this.store.update(chat.conversationId, (current) => {
            const stored = current === undefined ? chat : fromPersistedChat(current);
            const earlier = messageWithKey(stored, request.idempotencyKey);
            kept = earlier ?? message;
            const updated =
                earlier === undefined
                    ? withCustomerMessage(stored, message, { text: reply.text, dueAt })
                    : stored;
            return toPersistedChat(updated);
        });
        return kept;
    }

    /** What the fake agent knows of the order a conversation is about; null for none. */
    private async orderContext(orderId: OrderId | null): Promise<IOrderContext | null> {
        if (orderId === null) {
            return null;
        }
        const result = await this.orders.getOrder(orderId);
        if (!result.isOk) {
            return null;
        }
        const { version } = result.value;
        const status = version.status();
        return { status, estimatedDeliveryAt: version.estimatedDeliveryAt };
    }

    /**
     * The customer the backend would answer for: the device's session, while the account still
     * has it, so a session Demo ended is refused as an expired one would be.
     */
    private async signedInCustomer(): Promise<CustomerId | undefined> {
        const session = await this.sessions.readSession();
        if (session === null) {
            return undefined;
        }
        const account = await this.accounts.get(session.customerId);
        const isCurrent = account?.sessionIds.includes(session.sessionId) === true;
        return isCurrent ? session.customerId : undefined;
    }

    private async chatOf(conversationId: ConversationId): Promise<IChat | undefined> {
        const record = await this.store.get(conversationId);
        return record === undefined ? undefined : fromPersistedChat(record);
    }

    private async allChats(): Promise<readonly IChat[]> {
        const records = await this.store.getAll();
        return records.map(fromPersistedChat);
    }

    private newMessageId(): MessageId {
        return this.random.newId('MessageId');
    }
}
