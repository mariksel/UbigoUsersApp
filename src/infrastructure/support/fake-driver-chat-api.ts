import { List } from 'immutable';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { OrdersApi, ReadOrderFailure } from '../../application-core/orders/orders-api';
import type {
    OpenDriverConversationFailure,
    SendDriverMessageFailure,
} from '../../application-core/support/driver-chat-api';
import { DriverChatApi } from '../../application-core/support/driver-chat-api';
import type { IDriverConversation } from '../../application-core/support/driver-conversation';
import type { IMessageArrival } from '../../application-core/support/message-arrival';
import type { ISendMessageRequest } from '../../application-core/support/send-message-request';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { ISubscription } from '../../application-core/system/subscription';
import type { Clock } from '../../application-core/system/time/clock';
import type { Scheduler } from '../../application-core/system/time/scheduler';
import type { IWakeUp } from '../../application-core/system/time/wake-up';
import type { CustomerId } from '../../domain/account/customer-id';
import { OrderStatus } from '../../domain/orders/order-status';
import type { IChatMessage } from '../../domain/support/chat-message';
import type { IDriverChatTimes } from '../../domain/support/driver-chat-window';
import {
    DriverChatState,
    driverChatState,
    WRITING_AFTER_DELIVERY,
} from '../../domain/support/driver-chat-window';
import { MessageAuthor } from '../../domain/support/message-author';
import { checkMessageText } from '../../domain/support/message-text';
import { SupportFailure } from '../../domain/support/support-failure';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { earlierOf } from '../../domain/system/time/instant';
import { fail, succeed } from '../../domain/system/results/result';
import { required } from '../../domain/system/validation/required';
import type { IAccountDeletionHook } from '../account/account-deletion-hook';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { IChat } from './chat';
import {
    conversationOf,
    isChatAbout,
    messageWithKey,
    newChat,
    nextReplyDue,
    repliesDue,
} from './chat-rules';
import { fromPersistedChat, toPersistedChat } from './chats-store';
import type { IDriverAssignments, IDriverRoute } from './driver-assignments';
import type { IDriverMessagesSent } from './driver-chat-rules';
import {
    nextOnRoute,
    withChatMessage,
    withCustomerDriverMessage,
    withDriverMessagesDue,
} from './driver-chat-rules';
import { DRIVER_CHATS_STORE } from './driver-chats-store';
import type { IPersistedChat } from './persisted-chat';

/** Why the driver's message could not be added by the fake's hook. */
export type DriverMessageFailure =
    | typeof SupportFailure.EmptyMessage
    | typeof SupportFailure.DriverNotAssigned
    | typeof SupportFailure.DriverChatClosed
    | ReadOrderFailure;

/** Why an order's driver chat cannot be written in now. */
type ClosedFailure =
    | typeof SupportFailure.DriverNotAssigned
    | typeof SupportFailure.DriverChatClosed
    | ReadOrderFailure;

/** Why the chat cannot be written in, in each state but writable. */
const CLOSED_FAILURES = {
    [DriverChatState.NotOpen]: SupportFailure.DriverNotAssigned,
    [DriverChatState.ReadOnly]: SupportFailure.DriverChatClosed,
    [DriverChatState.Writable]: undefined,
} as const;

/** Whether a route's chat can be written in at a moment, as far as its plan tells. */
function isWritableNow(route: IDriverRoute, now: Instant): boolean {
    const writingEnds = route.arrivesAt.plus(WRITING_AFTER_DELIVERY);
    return (
        route.endedUndeliveredAt === undefined &&
        !now.isBefore(route.assignedAt) &&
        !now.isAfter(writingEnds)
    );
}

/**
 * The chat with the driver while the fakes are bound (docs/design/modules/support.md; the
 * driver chat in docs/design/integrations/fake-backend.md). It keeps each conversation in the
 * fake backend's `driver-chats` store, one for each delivery, combined or not. The chat opens
 * when the driver is assigned, as Orders' fakes plan it; it takes messages until 1 hour after
 * delivery, and stays readable after (FND-100). It adds each customer's message once for its
 * idempotency key (O-3). The fake driver follows a script (U206): "On my way" at the first
 * pick-up, "I am outside" on arrival, and "OK, noted" 20 seconds after each customer's message.
 * A reply to come is stored with its due time, and the script follows the order's plan, so both
 * arrive even if the app was closed meanwhile: when the Scheduler wakes the fake then, or at its
 * next use. `addDriverMessage` is the hook a Demo control calls to make the driver write.
 */
export class FakeDriverChatApi extends DriverChatApi implements IAccountDeletionHook {
    private readonly store: FakeStore<IPersistedChat>;
    private listeners: readonly ((arrival: IMessageArrival) => void)[] = [];
    private watchingSince: Instant | undefined = undefined;
    private wakeUp: IWakeUp | undefined = undefined;
    private tail: Promise<unknown> = Promise.resolve();

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly customers: FakeSignedInCustomer,
        private readonly orders: OrdersApi,
        private readonly assignments: IDriverAssignments,
        private readonly clock: Clock,
        private readonly scheduler: Scheduler,
        private readonly random: RandomSource,
    ) {
        super();
        this.store = backend.store(DRIVER_CHATS_STORE);
        backend.afterReset(() => {
            this.wakeUp?.cancel();
            this.wakeUp = undefined;
        });
    }

    async openDriverConversation(
        orderId: OrderId,
    ): Promise<Result<IDriverConversation, OpenDriverConversationFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const customerId = await this.customers.customerId();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        const state = await this.stateOf(orderId);
        if (!state.isOk) {
            return state;
        }
        if (state.value === DriverChatState.NotOpen) {
            return fail(SupportFailure.DriverNotAssigned);
        }
        const chat = await this.serially(async () => {
            const started = await this.chatFor(customerId, orderId);
            await this.sendDue(customerId);
            const record = await this.store.get(started.conversationId);
            return record === undefined ? started : fromPersistedChat(record);
        });
        const conversation = conversationOf(chat);
        const isWritable = state.value === DriverChatState.Writable;
        return succeed({ conversation, isWritable });
    }

    async sendDriverMessage(
        request: ISendMessageRequest,
    ): Promise<Result<IChatMessage, SendDriverMessageFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const text = checkMessageText(request.text);
        if (!text.isOk) {
            return text;
        }
        const customerId = await this.customers.customerId();
        if (customerId === undefined) {
            return fail(AccountFailure.SessionEnded);
        }
        await this.serially(() => this.sendDue(customerId));
        const record = await this.store.get(request.conversationId);
        const chat = record === undefined ? undefined : fromPersistedChat(record);
        if (chat?.customerId !== customerId) {
            return fail(SupportFailure.ConversationNotFound);
        }
        const sent = messageWithKey(chat, request.idempotencyKey);
        if (sent !== undefined) {
            return succeed(sent);
        }
        return this.sendToOpenChat(chat, request, text.value);
    }

    watchDriverMessages(listener: (arrival: IMessageArrival) => void): ISubscription {
        this.watchingSince ??= this.clock.now();
        this.listeners = [...this.listeners, listener];
        void this.serially(() => this.sendDueToSignedIn());
        return {
            stop: (): void => {
                this.listeners = this.listeners.filter((known) => known !== listener);
            },
        };
    }

    /**
     * The hook for Demo: the driver of the signed-in customer's order writes any text in its
     * chat, now, while it can be written in; the watchers are told at once (U206).
     */
    async addDriverMessage(
        orderId: OrderId,
        text: string,
    ): Promise<Result<IChatMessage, DriverMessageFailure>> {
        const checked = checkMessageText(text);
        if (!checked.isOk) {
            return checked;
        }
        const order = await this.orders.getOrder(orderId);
        if (!order.isOk) {
            return order;
        }
        const closed = await this.closedFailure(orderId);
        if (closed !== undefined) {
            return fail(closed);
        }
        const { customerId } = order.value.order;
        const chat = await this.serially(async () => {
            const started = await this.chatFor(customerId, orderId);
            await this.sendDue(customerId);
            return started;
        });
        const message = this.newMessage(MessageAuthor.Driver, checked.value, null);
        await this.addMessage(chat, message);
        const sent = List([message]);
        this.tell({ chat, sent });
        return succeed(message);
    }

    /** A customer's chats with drivers never stop their account being deleted. */
    hasActiveOrder(): Promise<boolean> {
        return Promise.resolve(false);
    }

    /** Removes a deleted customer's conversations with drivers (REQ-PROF-7). */
    async eraseCustomer(customerId: CustomerId): Promise<void> {
        const chats = await this.allChats();
        const deletes = chats
            .filter((chat) => chat.customerId === customerId)
            .map((chat) => this.store.deleting(chat.conversationId));
        await this.backend.write(deletes);
        await this.serially(() => this.sendDueToSignedIn());
    }

    /** Runs a task once those before it are done, so two never start the same chat. */
    private serially<TResult>(task: () => Promise<TResult>): Promise<TResult> {
        const next = this.tail.then(task, task);
        this.tail = next.catch(() => undefined);
        return next;
    }

    /** Sends what the fake driver has due to the signed-in customer; nothing when signed out. */
    private async sendDueToSignedIn(): Promise<void> {
        const customerId = await this.customers.customerId();
        if (customerId === undefined) {
            this.wakeUp?.cancel();
            this.wakeUp = undefined;
            return;
        }
        await this.sendDue(customerId);
    }

    /**
     * Brings a customer's chats with drivers up to now: starts the chat of each delivery whose
     * driver is assigned and can be written to, sends the replies and scripted lines due, tells
     * the watchers of them, and wakes again for the next.
     */
    private async sendDue(customerId: CustomerId): Promise<void> {
        const now = this.clock.now();
        const routes = await this.assignments.routesOf(customerId, now);
        const writable = routes.filter((route) => isWritableNow(route, now));
        const started: Promise<unknown> = Promise.resolve();
        await writable.reduce<Promise<unknown>>(async (done, route) => {
            await done;
            return this.chatFor(customerId, route.orderId);
        }, started);
        const chats = await this.allChats();
        const theirs = chats.filter((chat) => chat.customerId === customerId);
        const sending = theirs.map((chat) => {
            const route = routes.find((known) => known.orderId === chat.orderId);
            return this.sendChatDue(chat, route, now);
        });
        const sent = await Promise.all(sending);
        sent.forEach((messages) => {
            if (messages !== undefined) {
                this.tell(messages);
            }
        });
        const kept = await this.allChats();
        const keptTheirs = kept.filter((chat) => chat.customerId === customerId);
        this.wakeAtNext(routes, keptTheirs, now);
    }

    /**
     * Sends one chat's driver messages due by a moment, in one transaction, so each is sent once;
     * undefined when the chat has gone.
     */
    private async sendChatDue(
        chat: IChat,
        route: IDriverRoute | undefined,
        now: Instant,
    ): Promise<IDriverMessagesSent | undefined> {
        let result: IDriverMessagesSent | undefined;
        await this.store.update(chat.conversationId, (current) => {
            if (current === undefined) {
                return undefined;
            }
            const stored = fromPersistedChat(current);
            const count = repliesDue(stored, now).size;
            const newIds = Array.from({ length: count }, () => this.random.newId('MessageId'));
            const ids = List(newIds);
            result = withDriverMessagesDue(stored, route, now, ids);
            return toPersistedChat(result.chat);
        });
        return result;
    }

    /** Wakes when the next reply, scripted line or assignment is due, in place of any other. */
    private wakeAtNext(
        routes: readonly IDriverRoute[],
        chats: readonly IChat[],
        now: Instant,
    ): void {
        const onRoutes = routes.map((route) => nextOnRoute(route, now));
        const replies = chats.map(nextReplyDue);
        const next = [...onRoutes, ...replies].reduce<Instant | undefined>((earliest, at) => {
            if (at === undefined) {
                return earliest;
            }
            return earliest === undefined ? at : earlierOf(earliest, at);
        }, undefined);
        this.wakeUp?.cancel();
        this.wakeUp = undefined;
        if (next !== undefined) {
            this.wakeUp = this.scheduler.wakeAt(next, () => {
                this.wakeUp = undefined;
                void this.serially(() => this.sendDueToSignedIn());
            });
        }
    }

    /** Adds a customer's message to a chat that can still be written in. */
    private async sendToOpenChat(
        chat: IChat,
        request: ISendMessageRequest,
        text: string,
    ): Promise<Result<IChatMessage, SendDriverMessageFailure>> {
        const orderId = required(chat.orderId, 'the order of a chat with the driver');
        const closed = await this.closedFailure(orderId);
        if (closed !== undefined) {
            return fail(closed);
        }
        const message = this.newMessage(MessageAuthor.Customer, text, request.idempotencyKey);
        const kept = await this.addMessage(chat, message);
        await this.serially(() => this.sendDue(chat.customerId));
        return succeed(kept);
    }

    /** Why the order's driver chat cannot be written in now; undefined while it can. */
    private async closedFailure(orderId: OrderId): Promise<ClosedFailure | undefined> {
        const state = await this.stateOf(orderId);
        return state.isOk ? CLOSED_FAILURES[state.value] : state.code;
    }

    /** Where the chat with the driver of one of the signed-in customer's orders is now. */
    private async stateOf(orderId: OrderId): Promise<Result<DriverChatState, ReadOrderFailure>> {
        const order = await this.orders.getOrder(orderId);
        if (!order.isOk) {
            return order;
        }
        const { version } = order.value;
        const driverAssignedAt = await this.assignments.driverAssignedAt(orderId);
        const times: IDriverChatTimes = {
            driverAssignedAt,
            deliveredAt: version.changedTo(OrderStatus.Delivered),
            endedUndeliveredAt:
                version.changedTo(OrderStatus.Declined) ??
                version.changedTo(OrderStatus.Cancelled),
        };
        const now = this.clock.now();
        const state = driverChatState(times, now);
        return succeed(state);
    }

    /** The customer's chat with the driver of an order, started empty when there is none. */
    private async chatFor(customerId: CustomerId, orderId: OrderId): Promise<IChat> {
        const chats = await this.allChats();
        const found = chats.find((chat) => isChatAbout(chat, customerId, orderId));
        if (found !== undefined) {
            return found;
        }
        const conversationId = this.random.newId('ConversationId');
        const chat = newChat(conversationId, customerId, orderId);
        const record = toPersistedChat(chat);
        await this.store.put(record);
        return chat;
    }

    /**
     * Adds a message to a chat in one transaction, and gives the message it keeps: one already
     * sent with the same key, as a retry finds, or this one.
     */
    private async addMessage(chat: IChat, message: IChatMessage): Promise<IChatMessage> {
        let kept = message;
        await this.store.update(chat.conversationId, (current) => {
            const stored = current === undefined ? chat : fromPersistedChat(current);
            const key = message.idempotencyKey;
            const earlier = key === null ? undefined : messageWithKey(stored, key);
            kept = earlier ?? message;
            const updated =
                message.author === MessageAuthor.Customer
                    ? withCustomerDriverMessage(stored, message)
                    : withChatMessage(stored, message);
            return toPersistedChat(updated);
        });
        return kept;
    }

    private newMessage(
        author: MessageAuthor,
        text: string,
        idempotencyKey: IChatMessage['idempotencyKey'],
    ): IChatMessage {
        const id = this.random.newId('MessageId');
        const sentAt = this.clock.now();
        return { id, author, text, sentAt, idempotencyKey };
    }

    /** Tells the watchers of the driver's messages; those sent before watching are catch-up. */
    private tell({ chat, sent }: IDriverMessagesSent): void {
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

    private async allChats(): Promise<readonly IChat[]> {
        const records = await this.store.getAll();
        return records.map(fromPersistedChat);
    }
}
