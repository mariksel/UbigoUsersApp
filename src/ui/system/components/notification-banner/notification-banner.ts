import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

import { TEXT } from '../../text/text';
import { IconButton } from '../button/icon-button';
import { Icon } from '../icon/icon';
import { IconName, IconSize } from '../icon/icon-shapes';
import { Logo } from '../logo/logo';
import { LogoTone } from '../logo/logo-art';
import { BannerTone } from './banner';
import type { IBanner } from './banner';
import { isSwipeAway } from './swipe';

/**
 * The in-app banner that stands in for a push notification and the fake SMS (FND-27): a card with
 * the app icon, the source, the time, a title and text. Tapping it opens what it is about;
 * swiping it sideways or its close button dismisses it. The shell places it and times it.
 */
@Component({
    selector: 'app-notification-banner',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Icon, IconButton, Logo],
    templateUrl: './notification-banner.html',
    styleUrl: './notification-banner.css',
    host: {
        '[class.is-error]': 'banner().tone === errorTone',
        '(pointerdown)': 'startSwipe($event)',
        '(pointerup)': 'endSwipe($event)',
    },
})
export class NotificationBanner {
    private readonly swipeStartX = signal<number | undefined>(undefined);
    protected readonly errorTone = BannerTone.Error;
    protected readonly dismissLabel = TEXT.banner.dismiss;
    protected readonly icons = IconName;
    protected readonly iconSize = IconSize.Small;
    protected readonly white = LogoTone.White;
    readonly banner = input.required<IBanner>();
    readonly opened = output();
    readonly dismissed = output();

    protected startSwipe(event: PointerEvent): void {
        this.swipeStartX.set(event.clientX);
    }

    protected endSwipe(event: PointerEvent): void {
        const startX = this.swipeStartX();
        this.swipeStartX.set(undefined);
        if (startX !== undefined && isSwipeAway(startX, event.clientX)) {
            this.dismissed.emit();
        }
    }
}
