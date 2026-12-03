import type { OrderId } from '../system/ids/order-id';
import type { ConversationId } from '../support/conversation-id';

/** What a notification opens when tapped, and what a screen in view shows. */
export const TargetKind = {
    /** An order: its tracking screen, or its page once it has ended. */
    Order: 'order',
    /** A conversation with support. */
    Chat: 'chat',
} as const;

/** One of the values of {@link TargetKind}. */
export type TargetKind = (typeof TargetKind)[keyof typeof TargetKind];

/** An order, as a notification opens it or a screen shows it. */
export interface IOrderTarget {
    /** Always an order. */
    readonly kind: typeof TargetKind.Order;
    /** Which order. */
    readonly orderId: OrderId;
}

/** A conversation with support, as a notification opens it or a screen shows it. */
export interface IChatTarget {
    /** Always a chat. */
    readonly kind: typeof TargetKind.Chat;
    /** Which conversation. */
    readonly conversationId: ConversationId;
}

/** What a notification opens when tapped (REQ-NOT-4), and what a screen in view shows. */
export type NotificationTarget = IOrderTarget | IChatTarget;

/** An order as a target. */
export const orderTarget = (orderId: OrderId): IOrderTarget =>
    Object.freeze({ kind: TargetKind.Order, orderId });

/** A conversation as a target. */
export const chatTarget = (conversationId: ConversationId): IChatTarget =>
    Object.freeze({ kind: TargetKind.Chat, conversationId });

/** Whether two targets are the same order or the same conversation. */
export function isSameTarget(first: NotificationTarget, second: NotificationTarget): boolean {
    if (first.kind === TargetKind.Order && second.kind === TargetKind.Order) {
        return first.orderId === second.orderId;
    }
    if (first.kind === TargetKind.Chat && second.kind === TargetKind.Chat) {
        return first.conversationId === second.conversationId;
    }
    return false;
}
