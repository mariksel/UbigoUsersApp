import { describe, expect, it } from 'vitest';

import { ChatAuthor, chatMessageView } from './chat-message-view';

describe('chatMessageView', () => {
    it('shows the time under the customer’s message', () => {
        const view = chatMessageView({ author: ChatAuthor.Customer, text: 'Hi', time: '19:20' });

        expect(view).toEqual({ isSystem: false, sender: 'You', meta: '19:20' });
    });

    it('names support under its message', () => {
        const view = chatMessageView({ author: ChatAuthor.Support, text: 'Hello', time: '19:21' });

        expect(view).toEqual({
            isSystem: false,
            sender: 'Ubigo support',
            meta: 'Ubigo support · 19:21',
        });
    });

    it('shows a system note on its own', () => {
        const view = chatMessageView({
            author: ChatAuthor.System,
            text: 'Chat about UB-4821',
            time: '',
        });

        expect(view).toEqual({ isSystem: true, sender: '', meta: '' });
    });
});
