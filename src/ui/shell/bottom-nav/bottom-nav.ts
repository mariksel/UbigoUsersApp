import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { Icon } from '../../system/components/icon/icon';
import { TEXT } from '../../system/text/text';
import type { INavItem } from '../sections';

/**
 * The phone's bottom bar, on the four top-level sections only: an icon over a label each, the
 * active one in a green pill and marked as the current page.
 */
@Component({
    selector: 'app-bottom-nav',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Icon, RouterLink, RouterLinkActive],
    templateUrl: './bottom-nav.html',
    styleUrl: './bottom-nav.css',
})
export class BottomNav {
    protected readonly label = TEXT.nav.label;
    readonly items = input.required<readonly INavItem[]>();
}
