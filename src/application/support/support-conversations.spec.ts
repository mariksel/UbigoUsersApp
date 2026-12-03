import { describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { OrdersApi } from '../../application-core/orders/orders-api';
import type {
    OpenConversationFailure,
    SupportChatApi,
} from '../../application-core/support/support-chat-api';
import { MessageAuthor } from '../../domain/support/message-author';
import { Conversation } from '../../domain/support/conversation';
import { toConversationId } from '../../domain/support/conversation-id';
import { toMessageId } from '../../domain/support/message-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { fail, succeed } from '../../domain/system/results/result';
import type { Result } from '../../domain/system/results/result';
import { Instant } from '../../domain/system/time/instant';
import { SupportConversations } from './support-conversations';

const ORDER_WITH_CHAT = toOrderId('order-1');
const ORDER_WITHOUT_CHAT = toOrderId('order-2');

const snapshotOf = (orderId: OrderId): IOrderSnapshot =>
    ({
        order: { id: orderId, number: 1, restaurantName: 'Pizzeria Vesa' },
    }) as unknown as IOrderSnapshot;

function conversationAbout(orderId: OrderId | null, hasMessages: boolean): Conversation {
    const id = toConversationId(orderId === null ? 'general' : `chat-${orderId}`);
    const empty = Conversation.createNew(id, orderId);
    if (!hasMessages) {
        return empty;
    }
    return empty.withMessage({
        id: toMessageId('message-1'),
        author: MessageAuthor.Support,
        text: 'Hello!',
        sentAt: Instant.ofEpochMilliseconds(1),
        idempotencyKey: null,
    });
}

const SIGNED_OUT = fail(AccountFailure.SessionEnded);
const UNAVAILABLE = fail(NetworkFailure.Unavailable);
const NONE_FOUND = succeed(undefined);

interface IStubs {
    readonly isSignedIn?: boolean;
    readonly canReadOrders?: boolean;
    readonly canOpenOrderChats?: boolean;
}

/** What opening a conversation gives, as the stubs say. */
function answerFor(
    stubs: IStubs,
    orderId: OrderId | null,
    conversation: Conversation,
): Result<Conversation, OpenConversationFailure> {
    if (stubs.isSignedIn === false) {
        return SIGNED_OUT;
    }
    if (orderId !== null && stubs.canOpenOrderChats === false) {
        return UNAVAILABLE;
    }
    return succeed(conversation);
}

function conversations(stubs: IStubs = {}): SupportConversations {
    const chat = {
        openConversation: (
            orderId: OrderId | null,
        ): Promise<Result<Conversation, OpenConversationFailure>> => {
            const conversation = conversationAbout(orderId, orderId !== ORDER_WITHOUT_CHAT);
            const answer = answerFor(stubs, orderId, conversation);
            return Promise.resolve(answer);
        },
    } as unknown as SupportChatApi;
    const items = [snapshotOf(ORDER_WITH_CHAT), snapshotOf(ORDER_WITHOUT_CHAT)];
    const page =
        stubs.canReadOrders === false ? fail(NetworkFailure.Unavailable) : succeed({ items });
    const orders = { listOrders: () => Promise.resolve(page) } as unknown as OrdersApi;
    return new SupportConversations(chat, orders);
}

describe("the customer's conversations", () => {
    it('list the general one first, then the orders that have messages', async () => {
        const support = conversations();

        const listed = await support.list();

        const ids = listed.isOk ? listed.value.map((entry) => entry.conversation.id) : [];
        expect(ids).toEqual(['general', 'chat-order-1']);
    });

    it('keep the order each is about', async () => {
        const support = conversations();

        const listed = await support.list();

        const orders = listed.isOk ? listed.value.map((entry) => entry.order?.id ?? null) : [];
        expect(orders).toEqual([null, ORDER_WITH_CHAT]);
    });

    it('fail for a signed-out customer', async () => {
        const support = conversations({ isSignedIn: false });

        const listed = await support.list();

        expect(listed).toEqual(SIGNED_OUT);
    });

    it('fail when the orders cannot be read', async () => {
        const support = conversations({ canReadOrders: false });

        const listed = await support.list();

        expect(listed).toEqual(UNAVAILABLE);
    });

    it("fail when an order's conversation cannot be opened", async () => {
        const support = conversations({ canOpenOrderChats: false });

        const listed = await support.list();

        expect(listed).toEqual(UNAVAILABLE);
    });
});

describe('finding a conversation', () => {
    it('finds one, even with no messages yet', async () => {
        const support = conversations();

        const found = await support.find('chat-order-2');

        const id = found.isOk ? found.value?.conversation.id : undefined;
        expect(id).toBe('chat-order-2');
    });

    it('finds none with an unknown ID', async () => {
        const support = conversations();

        const found = await support.find('no-such-chat');

        expect(found).toEqual(NONE_FOUND);
    });

    it('fails for a signed-out customer', async () => {
        const support = conversations({ isSignedIn: false });

        const found = await support.find('general');

        expect(found).toEqual(SIGNED_OUT);
    });
});
