import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    inject,
    signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { List } from 'immutable';

import { Clock } from '../../../application-core/system/time/clock';
import { NotificationCentre } from '../../../application/notifications/notification-centre';
import type { Notification } from '../../../domain/notifications/notification';
import { AppPath, linkTo } from '../../shell/paths';
import { IconButtonLook } from '../../system/components/button/button-look';
import { IconButton } from '../../system/components/button/icon-button';
import { Icon } from '../../system/components/icon/icon';
import { IconName, IconSize } from '../../system/components/icon/icon-shapes';
import { TEXT } from '../../system/text/text';
import { notificationRows } from '../notification-list-view';
import type { INotificationRow } from '../notification-list-view';

/** The list before the notification centre's is read. */
const NO_NOTIFICATIONS: List<Notification> = List();

/**
 * The notifications list, opened from the bell (FND-40): past order updates and support replies,
 * newest first, as the notification centre keeps them, with the unread ones marked. Each opens
 * its order or chat; marking it read as it opens comes in I03. Signed out, the list is empty.
 */
@Component({
    selector: 'app-notifications-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Icon, IconButton, RouterLink],
    templateUrl: './notifications-page.html',
    styleUrl: './notifications-page.css',
})
export class NotificationsPage {
    private readonly centre = inject(NotificationCentre);
    private readonly clock = inject(Clock);
    private readonly list = signal(NO_NOTIFICATIONS);
    protected readonly heading = TEXT.pages.notifications;
    protected readonly text = TEXT.notificationList;
    protected readonly back = IconName.Back;
    protected readonly small = IconSize.Small;
    protected readonly muted = IconButtonLook.Muted;
    protected readonly homeLink = linkTo(AppPath.Home);
    protected readonly rows = computed((): readonly INotificationRow[] => {
        const list = this.list();
        const now = this.clock.now();
        return notificationRows(list, now);
    });

    constructor() {
        const kept = this.centre.notifications();
        this.list.set(kept);
        const watching = this.centre.watch(() => {
            const list = this.centre.notifications();
            this.list.set(list);
        });
        inject(DestroyRef).onDestroy(() => {
            watching.stop();
        });
    }
}
