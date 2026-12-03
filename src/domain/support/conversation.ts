import { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { OrderId } from '../system/ids/order-id';
import type { Instant } from '../system/time/instant';
import { byTime } from '../system/time/instant';
import type { IChatLine } from './chat-line';
import type { IChatMessage } from './chat-message';
import type { ConversationId } from './conversation-id';
import type { IdempotencyKey } from '../system/ids/idempotency-key';
import { MessageAuthor } from './message-author';
import { MessageDelivery } from './message-delivery';
import type { IOutgoingMessage } from './outgoing-message';

const byTimeSent = (first: IChatMessage, second: IChatMessage): number =>
    byTime(first.sentAt, second.sentAt);

const sentLine = (message: IChatMessage): IChatLine => ({
    key: message.id,
    author: message.author,
    text: message.text,
    at: message.sentAt,
    delivery: MessageDelivery.Sent,
});

const outgoingLine = (message: IOutgoingMessage): IChatLine => ({
    key: message.idempotencyKey,
    author: MessageAuthor.Customer,
    text: message.text,
    at: message.writtenAt,
    delivery: message.delivery,
});

/**
 * A conversation with support: about one order, opened from that order, or general, opened from
 * the profile. It holds the messages the backend has, oldest first, and the customer's messages
 * still sending or failed (docs/design/modules/support.md).
 */
export class Conversation {
    /** A conversation, whose messages must be oldest first and outbox free of sent keys. */
    static create(fields: FieldsOf<Conversation>): Conversation {
        const { messages, outbox } = fields;
        const sorted = messages.sortBy((message) => message.sentAt.epochMilliseconds);
        if (!sorted.equals(messages)) {
            throw new RangeError('A conversation keeps its messages oldest first.');
        }
        const isAnyDelivered = outbox.some(
            (outgoing) => outgoing.delivery === MessageDelivery.Sent,
        );
        if (isAnyDelivered) {
            throw new RangeError('A sent message is kept with the messages, not the outbox.');
        }
        return new Conversation(fields.id, fields.orderId, messages, outbox);
    }

    /** A conversation with no messages yet, about an order or general. */
    static createNew(id: ConversationId, orderId: OrderId | null): Conversation {
        const messages = List<IChatMessage>();
        const outbox = List<IOutgoingMessage>();
        return new Conversation(id, orderId, messages, outbox);
    }

    declare private readonly brand: never;

    private constructor(
        /** The backend's ID for it. */
        readonly id: ConversationId,
        /** The order it is about; `null` for a general conversation. */
        readonly orderId: OrderId | null,
        /** The messages the backend has, oldest first. */
        readonly messages: List<IChatMessage>,
        /** The customer's messages still sending or failed, in the order they were written. */
        readonly outbox: List<IOutgoingMessage>,
    ) {
        Object.freeze(this);
    }

    /** Whether the customer is waiting for support: their message is the latest, or unsent. */
    isAwaitingReply(): boolean {
        const latest = this.messages.last();
        return !this.outbox.isEmpty() || latest?.author === MessageAuthor.Customer;
    }

    /**
     * With a customer's message sending: a new one, or a failed one being retried with its key.
     */
    withSending(idempotencyKey: IdempotencyKey, text: string, writtenAt: Instant): Conversation {
        const index = this.outbox.findIndex(
            (outgoing) => outgoing.idempotencyKey === idempotencyKey,
        );
        if (index !== -1) {
            return this.withOutboxDelivery(index, MessageDelivery.Sending);
        }
        const outgoing: IOutgoingMessage = {
            idempotencyKey,
            text,
            writtenAt,
            delivery: MessageDelivery.Sending,
        };
        const outbox = this.outbox.push(outgoing);
        return new Conversation(this.id, this.orderId, this.messages, outbox);
    }

    /** With a sending message failed, so it can be retried. An unknown key changes nothing. */
    withFailed(idempotencyKey: IdempotencyKey): Conversation {
        const index = this.outbox.findIndex(
            (outgoing) => outgoing.idempotencyKey === idempotencyKey,
        );
        if (index === -1) {
            return this;
        }
        return this.withOutboxDelivery(index, MessageDelivery.Failed);
    }

    /**
     * With a message the backend has: the customer's, which leaves the outbox, or support's.
     * A message it already has changes nothing.
     */
    withMessage(message: IChatMessage): Conversation {
        const outbox = this.outbox.filter(
            (outgoing) =>
                message.idempotencyKey === null ||
                outgoing.idempotencyKey !== message.idempotencyKey,
        );
        const isKnown = this.messages.some((known) => known.id === message.id);
        const added = this.messages.push(message);
        const messages = isKnown ? this.messages : added.sort(byTimeSent);
        return new Conversation(this.id, this.orderId, messages, outbox);
    }

    /** Every message as the chat shows it: those the backend has, then those not sent yet. */
    lines(): List<IChatLine> {
        const sent = this.messages.map(sentLine);
        const outgoing = this.outbox.map(outgoingLine);
        return sent.concat(outgoing);
    }

    private withOutboxDelivery(index: number, delivery: MessageDelivery): Conversation {
        const outbox = this.outbox.update(index, (outgoing) =>
            outgoing === undefined ? outgoing : { ...outgoing, delivery },
        );
        return new Conversation(this.id, this.orderId, this.messages, outbox);
    }
}
