import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { Icon } from '../../system/components/icon/icon';
import { Logo } from '../../system/components/logo/logo';
import { TEXT } from '../../system/text/text';
import type { INavItem } from '../sections';

/**
 * The tablet and web side navigation: the logo, the four top-level sections, and support chat at
 * the bottom. The active entry is tinted green and marked as the current page.
 */
@Component({
    selector: 'app-side-nav',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Icon, Logo, RouterLink, RouterLinkActive],
    templateUrl: './side-nav.html',
    styleUrl: './side-nav.css',
})
export class SideNav {
    protected readonly label = TEXT.nav.label;
    readonly items = input.required<readonly INavItem[]>();
    /** The entries kept at the bottom: support chat. */
    readonly footItems = input<readonly INavItem[]>([]);
}
