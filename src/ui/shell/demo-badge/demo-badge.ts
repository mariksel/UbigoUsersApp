import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AppPath, linkTo } from '../paths';
import { demoBadgeText } from './demo-badge-text';

/**
 * The small "Demo" badge in the shell's corner, leading to the demo controls, with the clock's
 * speed when it is not 1× (UI page, "Demo controls"). It shows only while the fakes are bound.
 */
@Component({
    selector: 'app-demo-badge',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink],
    template: '<a [routerLink]="link">{{ text() }}</a>',
    styleUrl: './demo-badge.css',
})
export class DemoBadge {
    protected readonly link = linkTo(AppPath.Demo);
    protected readonly text = computed((): string => {
        const clockSpeed = this.clockSpeed();
        return demoBadgeText(clockSpeed);
    });
    readonly clockSpeed = input(1);
}
