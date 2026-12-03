import { Injectable, signal } from '@angular/core';

import type { IBanner } from '../system/components/notification-banner/banner';

/** A banner in the shell's banner area, and what tapping it opens. */
export interface IShellBanner {
    readonly banner: IBanner;
    /** Where tapping it goes, such as the order or the chat; empty to go nowhere. */
    readonly link: string;
}

/** The order in progress, as the strip shows it. */
export interface IOrderStrip {
    /** Its status, already worded: `Preparing`. */
    readonly status: string;
    /** Its tracking screen. */
    readonly link: string;
}

/** What the demo badge shows. */
export interface IDemoBadge {
    /** How fast the simulated clock runs: 1 for real time. */
    readonly clockSpeed: number;
}

/**
 * The places the shell keeps for the features: one banner at a time at the top, the
 * order-in-progress strip, and the demo badge. Features fill them; each is empty until then. The
 * demo badge shows only while the fakes are bound (UI page, "Demo controls").
 */
@Injectable({ providedIn: 'root' })
export class ShellSlots {
    readonly banner = signal<IShellBanner | undefined>(undefined);
    readonly orderInProgress = signal<IOrderStrip | undefined>(undefined);
    readonly demo = signal<IDemoBadge | undefined>(undefined);
}
