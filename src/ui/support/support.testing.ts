import { AccountFailure } from '../../application-core/account/account-failure';
import { OrdersApi } from '../../application-core/orders/orders-api';
import { SupportChatApi } from '../../application-core/support/support-chat-api';
import type { OpenConversationFailure } from '../../application-core/support/support-chat-api';
import type { IConversationEntry } from '../../application/support/support-conversations';
import { toOrderNumber } from '../../domain/orders/numbers';
import { Conversation } from '../../domain/support/conversation';
import { toConversationId } from '../../domain/support/conversation-id';
import { MessageAuthor } from '../../domain/support/message-author';
import { toMessageId } from '../../domain/support/message-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { fail } from '../../domain/system/results/result';
import type { Result } from '../../domain/system/results/result';
import { Instant } from '../../domain/system/time/instant';

/** 2026-12-03 at 19:20 in Tirana. */
const ASKED_EPOCH_MILLISECONDS = 1_796_322_000_000;
/** A minute later. */
const ANSWERED_EPOCH_MILLISECONDS = 1_796_322_060_000;
const ORDER_NUMBER = 1042;

const ORDER_ID = toOrderId('order-1');
const GENERAL_ID = toConversationId('general-chat');
const ORDER_CHAT_ID = toConversationId('order-chat');

/** The general conversation, empty. */
export const GENERAL_ENTRY: IConversationEntry = {
    conversation: Conversation.createNew(GENERAL_ID, null),
    order: null,
};

/** A conversation about an order, with a question and support's answer. */
function orderEntry(): IConversationEntry {
    const empty = Conversation.createNew(ORDER_CHAT_ID, ORDER_ID);
    const asked = empty.withMessage({
        id: toMessageId('message-1'),
        author: MessageAuthor.Customer,
        text: 'Can I add a drink?',
        sentAt: Instant.ofEpochMilliseconds(ASKED_EPOCH_MILLISECONDS),
        idempotencyKey: null,
    });
    const answered = asked.withMessage({
        id: toMessageId('message-2'),
        author: MessageAuthor.Support,
        text: 'Sorry, it is already being prepared.',
        sentAt: Instant.ofEpochMilliseconds(ANSWERED_EPOCH_MILLISECONDS),
        idempotencyKey: null,
    });
    const number = toOrderNumber(ORDER_NUMBER);
    return {
        conversation: answered,
        order: { id: ORDER_ID, number, restaurantName: 'Pizzeria Vesa' },
    };
}

/** A conversation about order UB-1042 from Pizzeria Vesa, asked at 19:20 and answered at 19:21. */
export const ORDER_ENTRY = orderEntry();

/** A chat backend with no one signed in. */
function signedOutChat(): Promise<Result<Conversation, OpenConversationFailure>> {
    const signedOut = fail(AccountFailure.SessionEnded);
    return Promise.resolve(signedOut);
}

/**
 * What the support chat needs to open in a test of the routes: no one signed in, so it reads no
 * orders.
 */
export const SUPPORT_SCREEN_PROVIDERS = [
    { provide: OrdersApi, useValue: {} },
    { provide: SupportChatApi, useValue: { openConversation: signedOutChat } },
] as const;
