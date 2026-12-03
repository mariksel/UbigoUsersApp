import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { ChatBubble } from './chat-bubble';
import { ChatAuthor } from './chat-message-view';
import type { IChatMessage } from './chat-message-view';

async function render(message: IChatMessage): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(ChatBubble);
    fixture.componentRef.setInput('message', message);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

describe('a chat bubble', () => {
    it('puts the customer’s message on the right, with its time', async () => {
        const element = await render({
            author: ChatAuthor.Customer,
            text: 'Can I add a drink?',
            time: '19:20',
        });

        expect(element.classList).toContain('customer');
        expect(element.querySelector('p')?.textContent).toBe('Can I add a drink?');
        expect(element.querySelector('.meta')?.textContent).toBe('19:20');
    });

    it('says who sent a message to screen readers', async () => {
        const element = await render({
            author: ChatAuthor.Support,
            text: 'Hello!',
            time: '19:21',
        });

        expect(element.classList).toContain('support');
        expect(element.querySelector('.visually-hidden')?.textContent.trim()).toBe(
            'Ubigo support:',
        );
    });

    it('shows a system note as a pill', async () => {
        const element = await render({
            author: ChatAuthor.System,
            text: 'Chat about order UB-4821',
            time: '',
        });

        expect(element.querySelector('.note')?.textContent).toBe('Chat about order UB-4821');
        const bubble = element.querySelector('.bubble');
        expect(bubble).toBeNull();
    });
});
