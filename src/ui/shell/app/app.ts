import { BreakpointObserver } from '@angular/cdk/layout';
import type { BreakpointState } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import type { Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import type { Event } from '@angular/router';
import { filter, map } from 'rxjs';

import { OrderStripFeed } from '../../orders/order-strip-feed';
import { NotificationBanner } from '../../system/components/notification-banner/notification-banner';
import { TEXT } from '../../system/text/text';
import { BannerFeed } from '../banner-feed';
import { BottomNav } from '../bottom-nav/bottom-nav';
import { DemoBadge } from '../demo-badge/demo-badge';
import { BadgePlace, shellView, StripPlace, TABLET_MEDIA_QUERY } from '../layout';
import type { IShellView } from '../layout';
import { OrderStrip } from '../order-strip/order-strip';
import { SECTIONS, SUPPORT_CHAT } from '../sections';
import { ShellSlots } from '../shell-slots';
import { SideNav } from '../side-nav/side-nav';

/**
 * The app's shell: the bottom bar on a phone or the side navigation from 600 px, capped and
 * centred at 1440 px; the banner area at the top, which the banner feed fills; the
 * order-in-progress strip, which the order strip feed fills from the start; the demo badge; and
 * the current screen.
 */
@Component({
    selector: 'app-root',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [BottomNav, DemoBadge, NotificationBanner, OrderStrip, RouterOutlet, SideNav],
    templateUrl: './app.html',
    styleUrl: './app.css',
    host: { '[class]': 'view().layout' },
})
export class App {
    private readonly router = inject(Router);
    private readonly breakpoints = inject(BreakpointObserver);
    private readonly feed = inject(BannerFeed);
    private readonly isTabletWidth = this.tabletWidth();
    private readonly url = this.currentUrl();
    protected readonly slots = inject(ShellSlots);
    protected readonly text = TEXT.shell;
    protected readonly sections = SECTIONS;
    protected readonly footItems = [SUPPORT_CHAT];
    protected readonly stripPlace = StripPlace;
    protected readonly badgePlace = BadgePlace;
    protected readonly view = computed((): IShellView => {
        const isTabletWidth = this.isTabletWidth();
        const url = this.url();
        const hasOrder = this.slots.orderInProgress() !== undefined;
        return shellView(isTabletWidth, url, hasOrder);
    });

    constructor() {
        inject(OrderStripFeed).start();
        effect(() => {
            const url = this.url();
            this.feed.follow(url);
        });
    }

    /** Opens what the banner is about, and takes the banner away. */
    protected openBanner(link: string): void {
        this.slots.banner.set(undefined);
        this.feed.opened();
        if (link !== '') {
            void this.router.navigateByUrl(link);
        }
    }

    protected dismissBanner(): void {
        this.slots.banner.set(undefined);
        this.feed.dismissed();
    }

    /** Whether the screen is 600 px or wider, as it changes. */
    private tabletWidth(): Signal<boolean> {
        const changes = this.breakpoints.observe(TABLET_MEDIA_QUERY);
        const toMatches = map((state: BreakpointState) => state.matches);
        const matches = changes.pipe(toMatches);
        const isTablet = this.breakpoints.isMatched(TABLET_MEDIA_QUERY);
        return toSignal(matches, { initialValue: isTablet });
    }

    /** The address shown, as each navigation ends. */
    private currentUrl(): Signal<string> {
        const isEnd = filter(
            (event: Event): event is NavigationEnd => event instanceof NavigationEnd,
        );
        const toUrl = map((event: NavigationEnd) => event.urlAfterRedirects);
        const urls = this.router.events.pipe(isEnd, toUrl);
        return toSignal(urls, { initialValue: this.router.url });
    }
}
