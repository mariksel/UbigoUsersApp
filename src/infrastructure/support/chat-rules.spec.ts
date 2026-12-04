import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { toCustomerId } from '../../domain/account/customer-id';
import { toConversationId } from '../../domain/support/conversation-id';
import { Duration } from '../../domain/system/time/duration';
import type { IChat } from './chat';
import { nextReplyDue, withRepliesDueNow } from './chat-rules';

const NOW = MANUAL_CLOCK_START;
const A_MINUTE = Duration.ofMinutes(1);
const EARLIER = NOW.minus(A_MINUTE);
const LATER = NOW.plus(A_MINUTE);

const CHAT: IChat = {
    conversationId: toConversationId('conversation-1'),
    customerId: toCustomerId('customer-1'),
    orderId: null,
    messages: List(),
    pendingReplies: List([
        { text: 'Hello', dueAt: EARLIER },
        { text: 'On the way', dueAt: LATER },
    ]),
};

describe("Demo's send the replies now", () => {
    it('brings every reply still to come to now', () => {
        const due = withRepliesDueNow(CHAT, NOW);

        const times = due.pendingReplies.map((reply) => reply.dueAt).toArray();
        expect(times).toEqual([EARLIER, NOW]);
    });

    it('keeps the replies in their order, the soonest first', () => {
        const due = withRepliesDueNow(CHAT, NOW);

        const texts = due.pendingReplies.map((reply) => reply.text).toArray();
        const soonest = nextReplyDue(due);
        expect(texts).toEqual(['Hello', 'On the way']);
        expect(soonest).toEqual(EARLIER);
    });
});
