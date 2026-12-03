import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { BadgeTone } from '../system/components/badge/badge';
import { orderLink } from '../shell/paths';
import { TEXT } from '../system/text/text';
import {
    dateText,
    orderNumberText,
    orderSummaryText,
    statusText,
    statusTone,
} from './order-format';

/** One order in the list, as shown. */
export interface IOrderRowView {
    readonly id: OrderId;
    /** Its screen: tracking while in progress, the receipt after. */
    readonly link: string;
    readonly restaurant: string;
    readonly status: string;
    readonly tone: BadgeTone;
    /** When it was placed and its number: `3 Dec, 19:12 · UB-4821`. */
    readonly placed: string;
    /** Its items and total: `3 items · 3,400 ALL`. */
    readonly summary: string;
    /** What a screen reader hears for the row. */
    readonly label: string;
}

/** The orders list as shown: those in progress first, then the past ones. */
export interface IOrdersListView {
    readonly inProgress: readonly IOrderRowView[];
    readonly past: readonly IOrderRowView[];
    readonly isEmpty: boolean;
    /** Whether the backend has more pages of orders. */
    readonly hasMore: boolean;
}

/** An order as a row of the list. */
export function orderRowView(snapshot: IOrderSnapshot): IOrderRowView {
    const { order, version } = snapshot;
    const status = version.status();
    const number = orderNumberText(order);
    const placedDate = dateText(order.placedAt);
    const statusLabel = statusText(status);
    return {
        id: order.id,
        link: orderLink(order.id),
        restaurant: order.restaurantName,
        status: statusLabel,
        tone: statusTone(status),
        placed: TEXT.orderScreens.summary(placedDate, number),
        summary: orderSummaryText(order),
        label: TEXT.orderScreens.list.rowLabel(order.restaurantName, number, statusLabel),
    };
}

/**
 * The orders loaded so far, in the backend's order, split into those in progress and the past
 * ones (REQ-AFT-1), and whether there are more to load.
 */
export function ordersListView(
    snapshots: readonly IOrderSnapshot[],
    totalCount: number,
): IOrdersListView {
    const active = snapshots.filter((snapshot) => snapshot.version.isActive());
    const past = snapshots.filter((snapshot) => !snapshot.version.isActive());
    return {
        inProgress: active.map(orderRowView),
        past: past.map(orderRowView),
        isEmpty: snapshots.length === 0,
        hasMore: snapshots.length < totalCount,
    };
}
