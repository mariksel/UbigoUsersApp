import { describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import { MessageAuthor } from '../../domain/support/message-author';
import { toMessageId } from '../../domain/support/message-id';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { fail, succeed } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { ChatAuthor } from '../system/components/chat-bubble/chat-message-view';
import { IconName } from '../system/components/icon/icon-shapes';
import { GENERAL_ENTRY, ORDER_ENTRY } from './support.testing';
import {
    conversationRow,
    conversationView,
    SupportState,
    supportConversationView,
    supportListView,
} from './support-view';

describe('a conversation row', () => {
    it('shows the general chat, empty, with what it is for', () => {
        const row = conversationRow(GENERAL_ENTRY);

        expect(row).toEqual({
            id: 'general-chat',
            title: 'Ubigo support',
            preview: 'Questions about the app or your account',
            when: '',
            link: '/support/general-chat',
            icon: IconName.Chat,
        });
    });

    it("shows an order's chat with its latest message", () => {
        const row = conversationRow(ORDER_ENTRY);

        expect(row.title).toBe('Order UB-1042 · Pizzeria Vesa');
        expect(row.preview).toBe('Sorry, it is already being prepared.');
        expect(row.when).toBe('19:21');
        expect(row.icon).toBe(IconName.Orders);
    });

    it("marks the customer's own latest message", () => {
        const { conversation } = ORDER_ENTRY;
        const answeredAt = conversation.messages.last()!.sentAt;
        const later = Duration.ofMinutes(1);
        const asked = conversation.withMessage({
            id: toMessageId('message-3'),
            author: MessageAuthor.Customer,
            text: 'Thanks!',
            sentAt: answeredAt.plus(later),
            idempotencyKey: null,
        });
        const entry = { ...ORDER_ENTRY, conversation: asked };

        const row = conversationRow(entry);

        expect(row.preview).toBe('You: Thanks!');
    });

    it("says an order's chat has no messages yet", () => {
        const empty = { ...ORDER_ENTRY, conversation: GENERAL_ENTRY.conversation };

        const row = conversationRow(empty);

        expect(row.preview).toBe('No messages yet');
    });
});

describe("a conversation's screen", () => {
    it("opens an order's chat with a note naming the order, then the bubbles", () => {
        const view = conversationView(ORDER_ENTRY);

        expect(view.title).toBe('Order UB-1042 · Pizzeria Vesa');
        expect(view.messages).toEqual([
            { author: ChatAuthor.System, text: 'Chat about order UB-1042', time: '' },
            { author: ChatAuthor.Customer, text: 'Can I add a drink?', time: '19:20' },
            {
                author: ChatAuthor.Support,
                text: 'Sorry, it is already being prepared.',
                time: '19:21',
            },
        ]);
        expect(view.isEmpty).toBe(false);
    });

    it('shows the general chat with no note', () => {
        const view = conversationView(GENERAL_ENTRY);

        expect(view.messages).toEqual([]);
        expect(view.isEmpty).toBe(true);
    });
});

describe('the support chat', () => {
    it.each([
        ['loading', undefined, SupportState.Loading],
        ['signed out', fail(AccountFailure.SessionEnded), SupportState.SignedOut],
        ['failed', fail(NetworkFailure.Unavailable), SupportState.Failed],
    ] as const)('is %s', (_name, read, expected) => {
        const listView = supportListView(read);
        const chatView = supportConversationView(read);

        expect(listView.state).toBe(expected);
        expect(chatView.state).toBe(expected);
    });

    it('lists the chats', () => {
        const read = succeed([GENERAL_ENTRY, ORDER_ENTRY]);

        const view = supportListView(read);

        expect(view.state).toBe(SupportState.List);
        expect(view.rows).toHaveLength(2);
    });

    it('shows a chat', () => {
        const read = succeed(ORDER_ENTRY);

        const view = supportConversationView(read);

        expect(view.state).toBe(SupportState.Conversation);
        expect(view.conversation?.title).toBe('Order UB-1042 · Pizzeria Vesa');
    });

    it('says when a chat is not found', () => {
        const read = succeed(undefined);

        const view = supportConversationView(read);

        expect(view.state).toBe(SupportState.NotFound);
    });
});
