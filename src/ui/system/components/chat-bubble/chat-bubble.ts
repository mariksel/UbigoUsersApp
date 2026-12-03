import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { chatMessageView } from './chat-message-view';
import type { IChatMessage, IChatMessageView } from './chat-message-view';

/**
 * A support chat message (FND-17): the customer's on the right in green, support's on the left in
 * grey, and the app's notes as a centred pill. A list of them is a column with a small gap.
 */
@Component({
    selector: 'app-chat-bubble',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './chat-bubble.html',
    styleUrl: './chat-bubble.css',
    host: { '[class]': 'message().author' },
})
export class ChatBubble {
    protected readonly view = computed((): IChatMessageView => {
        const message = this.message();
        return chatMessageView(message);
    });
    readonly message = input.required<IChatMessage>();
}
