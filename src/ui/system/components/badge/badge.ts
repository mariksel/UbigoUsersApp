import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The badge colours: one for each kind of thing a badge says. */
export const BadgeTone = {
    /** Required option groups, warnings. */
    Warning: 'warning',
    /** Optional option groups. */
    Neutral: 'neutral',
    /** Accepted orders, good news. */
    Soft: 'soft',
    /** Declined orders. */
    Error: 'error',
    /** Counts, such as "2 new", on the orange. */
    Accent: 'accent',
    /** On images: the delivery time, "Closed". */
    Surface: 'surface',
} as const;

/** One of the badge colours. */
export type BadgeTone = (typeof BadgeTone)[keyof typeof BadgeTone];

/** A small pill: required, optional, accepted, declined, a count, or a time over an image. */
@Component({
    selector: 'app-badge',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<ng-content />',
    styleUrl: './badge.css',
    host: { '[class]': '"tone-" + tone()' },
})
export class Badge {
    readonly tone = input<BadgeTone>(BadgeTone.Neutral);
}
