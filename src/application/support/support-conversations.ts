import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { OrdersApi } from '../../application-core/orders/orders-api';
import type { OpenConversationFailure } from '../../application-core/support/support-chat-api';
import type { SupportChatApi } from '../../application-core/support/support-chat-api';
import type { Order } from '../../domain/orders/order';
import type { Conversation } from '../../domain/support/conversation';
import { toCount } from '../../domain/system/math/math';
import type { IFailure, Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';

/** How many of the latest orders the chat list looks at for their conversations. */
const ORDERS_LOOKED_AT = 20;

/** What the chat shows of the order a conversation is about. */
export type ConversationOrder = Pick<Order, 'id' | 'number' | 'restaurantName'>;

/** A conversation with support, and the order it is about. */
export interface IConversationEntry {
    /** The conversation, with its messages. */
    readonly conversation: Conversation;
    /** The order it is about; `null` for the general conversation. */
    readonly order: ConversationOrder | null;
}

/** An order's conversation, opened, or why it could not be. */
type OpenedEntry = Result<IConversationEntry, OpenConversationFailure>;

const isFailure = (opened: OpenedEntry): opened is IFailure<OpenConversationFailure> =>
    !opened.isOk;

/**
 * The signed-in customer's conversations with support (docs/design/modules/support.md): the
 * general one, and one for each of their latest orders. The backend has no list of conversations,
 * so they are opened one by one, which starts any that do not exist yet, empty, as opening does.
 * Sending, retrying and watching come with the chat's use cases in I03.
 */
export class SupportConversations {
    constructor(
        private readonly chat: SupportChatApi,
        private readonly orders: OrdersApi,
    ) {}

    /**
     * The chats to list: the general one first, then each order's that has messages, the newest
     * order first. Signed out, it fails with `session.ended`.
     */
    async list(): Promise<Result<readonly IConversationEntry[], OpenConversationFailure>> {
        const opened = await this.openAll();
        if (!opened.isOk) {
            return opened;
        }
        const listed = opened.value.filter(
            (entry) => entry.order === null || !entry.conversation.lines().isEmpty(),
        );
        return succeed(listed);
    }

    /** One of the customer's conversations, by its ID; undefined when they have none with it. */
    async find(
        conversationId: string,
    ): Promise<Result<IConversationEntry | undefined, OpenConversationFailure>> {
        const opened = await this.openAll();
        if (!opened.isOk) {
            return opened;
        }
        const found = opened.value.find((entry) => entry.conversation.id === conversationId);
        return succeed(found);
    }

    /** Every conversation: the general one, then each of the latest orders'. */
    private async openAll(): Promise<
        Result<readonly IConversationEntry[], OpenConversationFailure>
    > {
        const general = await this.chat.openConversation(null);
        if (!general.isOk) {
            return general;
        }
        const page = await this.orders.listOrders({
            pageNumber: toCount(1),
            pageSize: toCount(ORDERS_LOOKED_AT),
        });
        if (!page.isOk) {
            return page;
        }
        const opening = page.value.items.map((snapshot) => this.openAbout(snapshot));
        const opened = await Promise.all(opening);
        const failed = opened.find(isFailure);
        if (failed !== undefined) {
            return failed;
        }
        const entries = opened.flatMap((entry) => (entry.isOk ? [entry.value] : []));
        const generalEntry: IConversationEntry = { conversation: general.value, order: null };
        return succeed([generalEntry, ...entries]);
    }

    private async openAbout(snapshot: IOrderSnapshot): Promise<OpenedEntry> {
        const { order } = snapshot;
        const opened = await this.chat.openConversation(order.id);
        return opened.isOk ? succeed({ conversation: opened.value, order }) : opened;
    }
}
