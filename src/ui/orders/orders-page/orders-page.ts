import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    inject,
    signal,
} from '@angular/core';
import type { OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';

import { OrdersApi } from '../../../application-core/orders/orders-api';
import type { IOrderSnapshot } from '../../../application-core/orders/order-snapshot';
import { toCount } from '../../../domain/system/math/math';
import { AppPath, linkTo } from '../../shell/paths';
import { Badge } from '../../system/components/badge/badge';
import { Button } from '../../system/components/button/button';
import { ButtonVariant } from '../../system/components/button/button-look';
import { Icon } from '../../system/components/icon/icon';
import { IconName } from '../../system/components/icon/icon-shapes';
import { TEXT } from '../../system/text/text';
import { LoadState, loadStateOf } from '../load-state';
import { OrderStripFeed } from '../order-strip-feed';
import type { IOrdersListView } from '../orders-view';
import { ordersListView } from '../orders-view';

/** How many orders each page of the list loads. */
const PAGE_SIZE = 20;

/**
 * The orders list, at `/orders` (docs/design/modules/orders.md): the orders in progress first,
 * then the past ones, newest first, a page at a time (REQ-AFT-1), read again as orders change.
 * Each opens its screen. Signed out, it asks the customer to sign in.
 */
@Component({
    selector: 'app-orders-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Badge, Button, Icon, RouterLink],
    templateUrl: './orders-page.html',
    styleUrl: './orders-page.css',
})
export class OrdersPage implements OnInit {
    private readonly orders = inject(OrdersApi);
    private readonly stripFeed = inject(OrderStripFeed);
    private readonly snapshots = signal<readonly IOrderSnapshot[]>([]);
    private readonly totalCount = signal(0);
    private readonly pageNumber = signal(0);
    protected readonly heading = TEXT.pages.orders;
    protected readonly text = TEXT.orderScreens.list;
    protected readonly states = LoadState;
    protected readonly icons = IconName;
    protected readonly secondary = ButtonVariant.Secondary;
    protected readonly signInLink = linkTo(AppPath.SignIn);
    protected readonly homeLink = linkTo(AppPath.Home);
    protected readonly state = signal<LoadState>(LoadState.Loading);
    protected readonly isLoadingMore = signal(false);
    protected readonly view = computed((): IOrdersListView => {
        const snapshots = this.snapshots();
        const totalCount = this.totalCount();
        return ordersListView(snapshots, totalCount);
    });

    constructor() {
        const subscription = this.orders.watchOrders(() => {
            void this.refresh();
        });
        inject(DestroyRef).onDestroy(() => {
            subscription.stop();
        });
    }

    ngOnInit(): void {
        this.stripFeed.start();
        void this.reload();
    }

    /** Loads the first page again, as after a failure. */
    protected async reload(): Promise<void> {
        this.state.set(LoadState.Loading);
        this.snapshots.set([]);
        this.pageNumber.set(0);
        await this.loadNextPage();
    }

    /** Loads the next page of older orders. */
    protected async showMore(): Promise<void> {
        this.isLoadingMore.set(true);
        await this.loadNextPage();
        this.isLoadingMore.set(false);
    }

    /** Reads the pages loaded so far again, as after a change to an order, keeping the list. */
    private async refresh(): Promise<void> {
        const loaded = this.pageNumber();
        const pageCount = Math.max(loaded, 1);
        const page = await this.orders.listOrders({
            pageNumber: toCount(1),
            pageSize: toCount(pageCount * PAGE_SIZE),
        });
        if (page.isOk) {
            this.snapshots.set(page.value.items);
            this.totalCount.set(page.value.totalCount);
            this.state.set(LoadState.Ready);
        }
    }

    private async loadNextPage(): Promise<void> {
        const pageNumber = this.pageNumber() + 1;
        const page = await this.orders.listOrders({
            pageNumber: toCount(pageNumber),
            pageSize: toCount(PAGE_SIZE),
        });
        if (!page.isOk) {
            const state = loadStateOf(page.code);
            this.state.set(state);
            return;
        }
        const loaded = [...this.snapshots(), ...page.value.items];
        this.snapshots.set(loaded);
        this.totalCount.set(page.value.totalCount);
        this.pageNumber.set(pageNumber);
        this.state.set(LoadState.Ready);
    }
}
