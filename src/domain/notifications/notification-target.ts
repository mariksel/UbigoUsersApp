import type { GroupOrderId } from '../group-orders/group-order-id';
import type { OrderId } from '../system/ids/order-id';
import type { ConversationId } from '../support/conversation-id';
import { unreachable } from '../system/validation/unreachable';

/** What a notification opens when tapped, and what a screen in view shows. */
export const TargetKind = {
    /** An order: its tracking screen, or its page once it has ended. */
    Order: 'order',
    /** A conversation with support. */
    Chat: 'chat',
    /** The customer's credits wallet (FND-72). */
    Wallet: 'wallet',
    /** The customer's membership (FND-78). */
    Membership: 'membership',
    /** A group order's shared cart (FND-75). */
    GroupOrder: 'groupOrder',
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

/** The credits wallet, or the membership: one of each per customer. */
export interface IAccountPageTarget {
    /** The wallet or the membership. */
    readonly kind: typeof TargetKind.Wallet | typeof TargetKind.Membership;
}

/** A group order, as a notification opens it. */
export interface IGroupOrderTarget {
    /** Always a group order. */
    readonly kind: typeof TargetKind.GroupOrder;
    /** Which group order. */
    readonly groupOrderId: GroupOrderId;
}

/** What a notification opens when tapped (REQ-NOT-4), and what a screen in view shows. */
export type NotificationTarget =
    IOrderTarget | IChatTarget | IAccountPageTarget | IGroupOrderTarget;

/** An order as a target. */
export const orderTarget = (orderId: OrderId): IOrderTarget =>
    Object.freeze({ kind: TargetKind.Order, orderId });

/** A conversation as a target. */
export const chatTarget = (conversationId: ConversationId): IChatTarget =>
    Object.freeze({ kind: TargetKind.Chat, conversationId });

/** The credits wallet as a target. */
export const WALLET_TARGET: IAccountPageTarget = Object.freeze({ kind: TargetKind.Wallet });

/** The membership as a target. */
export const MEMBERSHIP_TARGET: IAccountPageTarget = Object.freeze({
    kind: TargetKind.Membership,
});

/** A group order as a target. */
export const groupOrderTarget = (groupOrderId: GroupOrderId): IGroupOrderTarget =>
    Object.freeze({ kind: TargetKind.GroupOrder, groupOrderId });

/** What a target names besides its kind: its ID, or nothing for the wallet and the membership. */
function idOf(target: NotificationTarget): string | undefined {
    switch (target.kind) {
        case TargetKind.Order:
            return target.orderId;
        case TargetKind.Chat:
            return target.conversationId;
        case TargetKind.GroupOrder:
            return target.groupOrderId;
        case TargetKind.Wallet:
        case TargetKind.Membership:
            return undefined;
        default:
            return unreachable(target);
    }
}

/** Whether two targets are the same order, conversation, group order, wallet or membership. */
export function isSameTarget(first: NotificationTarget, second: NotificationTarget): boolean {
    if (first.kind !== second.kind) {
        return false;
    }
    const firstId = idOf(first);
    const secondId = idOf(second);
    return firstId === secondId;
}
