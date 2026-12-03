import { Injectable, inject } from '@angular/core';

import { OrdersApi } from '../../application-core/orders/orders-api';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { ISubscription } from '../../application-core/system/subscription';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { orderLink } from '../shell/paths';
import type { IOrderStrip } from '../shell/shell-slots';
import { ShellSlots } from '../shell/shell-slots';
import { statusText } from './order-format';

/** The first page holds the newest order in progress, since active orders come first. */
const NEWEST = { pageNumber: toCount(1), pageSize: toCount(1) };

/**
 * The strip an order in progress shows in the shell: its status, leading to its screen; none when
 * no order is in progress, or when its own screen is open.
 */
export function orderStripOf(
    snapshot: IOrderSnapshot | undefined,
    inView: OrderId | undefined,
): IOrderStrip | undefined {
    if (snapshot?.version.isActive() !== true || snapshot.order.id === inView) {
        return undefined;
    }
    const status = snapshot.version.status();
    return { status: statusText(status), link: orderLink(snapshot.order.id) };
}

/**
 * Fills the shell's order-in-progress strip (docs/design/ui/README.md#shell-and-navigation) with
 * the newest order in progress, and keeps it up to date as the customer's orders change. It does
 * nothing while no Orders backend is bound.
 */
@Injectable({ providedIn: 'root' })
export class OrderStripFeed {
    private readonly slots = inject(ShellSlots);
    private readonly orders = inject(OrdersApi, { optional: true });
    private subscription: ISubscription | undefined = undefined;
    private newest: IOrderSnapshot | undefined = undefined;
    private inView: OrderId | undefined = undefined;

    /** Starts filling the strip. Starting again does nothing. */
    start(): void {
        if (this.subscription !== undefined || this.orders === null) {
            return;
        }
        this.subscription = this.orders.watchOrders(() => {
            void this.refresh();
        });
        void this.refresh();
    }

    /** Tells the feed which order's screen is open, which the strip leaves out. */
    showing(orderId: OrderId | undefined): void {
        this.inView = orderId;
        this.show();
    }

    /** Reads the newest order again, as after a change. */
    async refresh(): Promise<void> {
        const page = await this.orders?.listOrders(NEWEST);
        this.newest = page?.isOk === true ? page.value.items[0] : undefined;
        this.show();
    }

    private show(): void {
        const strip = orderStripOf(this.newest, this.inView);
        this.slots.orderInProgress.set(strip);
    }
}
