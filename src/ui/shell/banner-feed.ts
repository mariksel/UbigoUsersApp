import { DestroyRef, Injectable, inject } from '@angular/core';

import type { ISmsMessage } from '../../application-core/account/sms-message';
import { SmsInbox } from '../../application-core/account/sms-inbox';
import { FakeBackendData } from '../../application-core/system/fake-backend/fake-backend-data';
import { NotificationCentre } from '../../application/notifications/notification-centre';
import { DEMO_DATA_RESET_BANNER, notificationBanner, smsBanner, targetOfUrl } from './banners';
import type { IShellBanner } from './shell-slots';
import { ShellSlots } from './shell-slots';

/** Where the banner on screen comes from. */
const BannerSource = {
    None: 'none',
    DemoDataReset: 'demoDataReset',
    Sms: 'sms',
    Notification: 'notification',
} as const;

/** One of the values of {@link BannerSource}. */
type BannerSource = (typeof BannerSource)[keyof typeof BannerSource];

/** A banner and where it comes from. */
interface ISourcedBanner {
    readonly source: BannerSource;
    readonly banner: IShellBanner | undefined;
}

/**
 * Fills the shell's banner slot, one banner at a time: first the notice that the demo data was
 * reset because it could not be read, then the sign-in code the fake SMS brought (FND-27), then
 * the notification centre's banner, red for a declined order
 * (docs/design/modules/notifications.md).
 * It tells the centre what the screen in view shows, and passes taps and dismissals back to where
 * the banner came from. Each source is optional, so the shell runs without the fakes bound.
 */
@Injectable({ providedIn: 'root' })
export class BannerFeed {
    private readonly slots = inject(ShellSlots);
    private readonly centre = inject(NotificationCentre, { optional: true });
    private readonly smsInbox = inject(SmsInbox, { optional: true });
    private readonly backend = inject(FakeBackendData, { optional: true });
    private isResetNoticePending = false;
    private pendingSms: ISmsMessage | undefined = undefined;
    private shown: BannerSource = BannerSource.None;

    constructor() {
        this.isResetNoticePending = this.backend?.wasResetForUnreadableData() === true;
        const sms = this.smsInbox?.watch((message) => {
            this.receiveSms(message);
        });
        const notifications = this.centre?.watch(() => {
            this.show();
        });
        inject(DestroyRef).onDestroy(() => {
            sms?.stop();
            notifications?.stop();
        });
        if (this.isResetNoticePending) {
            this.show();
        }
    }

    /** Tells the notification centre what the screen at an address shows. */
    follow(url: string): void {
        const target = targetOfUrl(url);
        this.centre?.showing(target);
    }

    /** The banner on screen was tapped: it goes, and a notification's is read. */
    opened(): void {
        if (this.shown === BannerSource.Notification) {
            void this.centre?.openBanner();
        }
        this.takeAway();
    }

    /** The banner on screen was dismissed: it goes, and the next one shows. */
    dismissed(): void {
        if (this.shown === BannerSource.Notification) {
            this.centre?.dismissBanner();
        }
        this.takeAway();
    }

    private receiveSms(message: ISmsMessage): void {
        if (message.isSimulated) {
            this.pendingSms = message;
            this.show();
        }
    }

    /** Forgets the banner shown, unless the notification centre keeps it, and shows the next. */
    private takeAway(): void {
        if (this.shown === BannerSource.DemoDataReset) {
            this.isResetNoticePending = false;
        }
        if (this.shown === BannerSource.Sms) {
            this.pendingSms = undefined;
        }
        this.show();
    }

    private show(): void {
        const next = this.next();
        this.shown = next.source;
        this.slots.banner.set(next.banner);
    }

    /** The banner to show now, by its source's turn. */
    private next(): ISourcedBanner {
        if (this.isResetNoticePending) {
            return { source: BannerSource.DemoDataReset, banner: DEMO_DATA_RESET_BANNER };
        }
        if (this.pendingSms !== undefined) {
            const banner = smsBanner(this.pendingSms);
            return { source: BannerSource.Sms, banner };
        }
        const notification = this.centre?.banner();
        if (notification !== undefined) {
            const banner = notificationBanner(notification);
            return { source: BannerSource.Notification, banner };
        }
        return { source: BannerSource.None, banner: undefined };
    }
}
