import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { AccountFailure } from '../../../application-core/account/account-failure';
import { OrdersApi } from '../../../application-core/orders/orders-api';
import { SupportChatApi } from '../../../application-core/support/support-chat-api';
import type { OrderId } from '../../../domain/system/ids/order-id';
import { fail, succeed } from '../../../domain/system/results/result';
import { GENERAL_ENTRY, ORDER_ENTRY } from '../support.testing';
import { SupportPage } from './support-page';

/** The chat backend and orders of a signed-in customer with one order, or of no one. */
function providersFor(isSignedIn: boolean): unknown[] {
    const order = ORDER_ENTRY.order!;
    const signedOut = fail(AccountFailure.SessionEnded);
    const chat = {
        openConversation: (orderId: OrderId | null): Promise<unknown> => {
            const entry = orderId === null ? GENERAL_ENTRY : ORDER_ENTRY;
            const opened = succeed(entry.conversation);
            return Promise.resolve(isSignedIn ? opened : signedOut);
        },
    };
    const page = succeed({ items: [{ order }] });
    const orders = { listOrders: (): Promise<unknown> => Promise.resolve(page) };
    return [
        provideRouter([]),
        { provide: SupportChatApi, useValue: chat },
        { provide: OrdersApi, useValue: orders },
    ];
}

async function rendered(isSignedIn: boolean, conversationId?: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: providersFor(isSignedIn) as never[] });
    const fixture = TestBed.createComponent(SupportPage);
    fixture.componentRef.setInput('conversationId', conversationId);
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

describe('the support chat list', () => {
    it("lists the customer's chats, opening each", async () => {
        const element = await rendered(true);

        const rows = [...element.querySelectorAll('a.row')];
        const links = rows.map((row) => row.getAttribute('href'));
        expect(element.querySelector('h1')?.textContent).toBe('Support chat');
        expect(links).toEqual(['/support/general-chat', '/support/order-chat']);
    });

    it('asks a signed-out customer to sign in', async () => {
        const element = await rendered(false);

        const prompt = element.querySelector('app-sign-in-prompt .title');
        expect(prompt?.textContent).toBe('Sign in to chat with support');
    });
});

describe('a support chat', () => {
    it('shows its messages as bubbles, after the note naming the order', async () => {
        const element = await rendered(true, 'order-chat');

        const bubbles = element.querySelectorAll('app-chat-bubble');
        expect(element.querySelector('.subtitle')?.textContent).toBe(
            'Order UB-1042 · Pizzeria Vesa',
        );
        expect(bubbles).toHaveLength(3);
        expect(bubbles[0]?.textContent).toContain('Chat about order UB-1042');
    });

    it('shows the composer, inactive', async () => {
        const element = await rendered(true, 'order-chat');

        const field = element.querySelector<HTMLInputElement>('.composer input')!;
        const send = element.querySelector<HTMLButtonElement>('.composer button')!;
        expect(field.disabled).toBe(true);
        expect(send.disabled).toBe(true);
        const name = send.getAttribute('aria-label');
        expect(name).toBe('Send');
    });

    it('says what an empty chat is for', async () => {
        const element = await rendered(true, 'general-chat');

        expect(element.querySelector('.empty')?.textContent).toBe(
            'Write to us and Ubigo support will reply here.',
        );
    });

    it('says when the chat is not found, linking back to the list', async () => {
        const element = await rendered(true, 'no-such-chat');

        const back = element.querySelector('.note a');
        expect(element.querySelector('.note p')?.textContent).toBe('This chat was not found.');
        expect(back?.getAttribute('href')).toBe('/support');
    });
});
