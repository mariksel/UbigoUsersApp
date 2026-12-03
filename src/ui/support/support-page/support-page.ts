import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { OrdersApi } from '../../../application-core/orders/orders-api';
import { SupportChatApi } from '../../../application-core/support/support-chat-api';
import { SupportConversations } from '../../../application/support/support-conversations';
import { SignInPrompt } from '../../account/sign-in-prompt/sign-in-prompt';
import { AppPath, linkTo } from '../../shell/paths';
import { IconButtonLook } from '../../system/components/button/button-look';
import { IconButton } from '../../system/components/button/icon-button';
import { ChatBubble } from '../../system/components/chat-bubble/chat-bubble';
import { Icon } from '../../system/components/icon/icon';
import { IconName, IconSize } from '../../system/components/icon/icon-shapes';
import { TEXT } from '../../system/text/text';
import { SupportState, supportConversationView, supportListView } from '../support-view';
import type { ISupportView } from '../support-view';

/**
 * The support chat (FND-17), at `/support` and `/support/:conversationId`: the customer's chats,
 * the general one and their orders', then a chat's messages as bubbles, with the composer shown
 * but inactive until I03 adds sending. The chat needs sign-in, so a signed-out customer is asked
 * to sign in.
 */
@Component({
    selector: 'app-support-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ChatBubble, Icon, IconButton, RouterLink, SignInPrompt],
    templateUrl: './support-page.html',
    styleUrl: './support-page.css',
    providers: [
        {
            provide: SupportConversations,
            useFactory: (): SupportConversations => {
                const chat = inject(SupportChatApi);
                const orders = inject(OrdersApi);
                return new SupportConversations(chat, orders);
            },
        },
    ],
})
export class SupportPage {
    private readonly conversations = inject(SupportConversations);
    private readonly shown = signal<ISupportView | undefined>(undefined);
    protected readonly heading = TEXT.pages.supportChat;
    protected readonly text = TEXT.support;
    protected readonly back = TEXT.common.back;
    protected readonly states = SupportState;
    protected readonly icons = IconName;
    protected readonly small = IconSize.Small;
    protected readonly muted = IconButtonLook.Muted;
    protected readonly supportLink = linkTo(AppPath.Support);
    protected readonly view = computed((): ISupportView => {
        const shown = this.shown();
        return shown ?? supportListView(undefined);
    });
    /** The chat to show, from the address; the chat list without one. */
    readonly conversationId = input<string>();

    constructor() {
        effect(() => {
            const conversationId = this.conversationId();
            void this.load(conversationId);
        });
    }

    private async load(conversationId: string | undefined): Promise<void> {
        this.shown.set(undefined);
        const view =
            conversationId === undefined
                ? await this.listView()
                : await this.conversationView(conversationId);
        if (this.conversationId() === conversationId) {
            this.shown.set(view);
        }
    }

    private async listView(): Promise<ISupportView> {
        const read = await this.conversations.list();
        return supportListView(read);
    }

    private async conversationView(conversationId: string): Promise<ISupportView> {
        const read = await this.conversations.find(conversationId);
        return supportConversationView(read);
    }
}
