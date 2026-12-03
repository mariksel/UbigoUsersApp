import { List } from 'immutable';

import type { IOrderPage, IOrderPageRequest } from '../../application-core/orders/order-page';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import { isActiveStatus, OrderStatus } from '../../domain/orders/order-status';
import { OrderVersion } from '../../domain/orders/order-version';
import type { IStatusChange } from '../../domain/orders/status-change';
import { toCount } from '../../domain/system/math/math';
import type { Instant } from '../../domain/system/time/instant';
import type { IStoredOrder } from './persisted-order';
import type { IOrderTimeline } from './order-timeline';
import { statusAt, statusChangesAt } from './order-timeline';

/** An order's version at a moment, worked out from its timeline. */
export function versionAt(stored: IStoredOrder, now: Instant): OrderVersion {
    const { timeline } = stored;
    const changes = statusChangesAt(timeline, now);
    const status = statusAt(timeline, now);
    const wasAccepted = changes.some((change) => change.status === OrderStatus.Preparing);
    return OrderVersion.create({
        orderId: stored.order.id,
        statusChanges: List(changes),
        preparationTime: wasAccepted ? timeline.preparationTime : null,
        declineReason: status === OrderStatus.Declined ? timeline.declineReason : null,
        cancelledBy: status === OrderStatus.Cancelled ? timeline.cancelledBy : null,
        estimatedDeliveryAt: isActiveStatus(status) ? timeline.deliveredAt : null,
    });
}

/** An order as the backend gives it at a moment. */
export function snapshotAt(stored: IStoredOrder, now: Instant): IOrderSnapshot {
    const version = versionAt(stored, now);
    return Object.freeze({ order: stored.order, version });
}

/**
 * The order's status changes by a moment, after the first so many, which were told already.
 * Its changes are only ever added to, so counting them tells which are new, even several at the
 * same moment.
 */
export function changesAfter(
    timeline: IOrderTimeline,
    toldCount: number,
    now: Instant,
): readonly IStatusChange[] {
    const changes = statusChangesAt(timeline, now);
    return changes.slice(toldCount);
}

/** The history's order: active orders first, then past ones; newest first within each. */
function byHistoryOrder(first: IOrderSnapshot, second: IOrderSnapshot): number {
    const isFirstActive = first.version.isActive();
    const isSecondActive = second.version.isActive();
    if (isFirstActive !== isSecondActive) {
        return isFirstActive ? -1 : 1;
    }
    return second.order.placedAt.epochMilliseconds - first.order.placedAt.epochMilliseconds;
}

/** One page of the history of these orders: active ones first, then past ones, newest first. */
export function historyPage(
    snapshots: readonly IOrderSnapshot[],
    request: IOrderPageRequest,
): IOrderPage {
    const pageSize = Math.max(1, request.pageSize);
    const pageNumber = Math.max(1, request.pageNumber);
    const start = (pageNumber - 1) * pageSize;
    const sorted = snapshots.toSorted(byHistoryOrder);
    const items = sorted.slice(start, start + pageSize);
    return Object.freeze({
        items: Object.freeze(items),
        pageNumber: toCount(pageNumber),
        pageSize: toCount(pageSize),
        totalCount: toCount(snapshots.length),
    });
}
