import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AppPath, linkTo } from '../../shell/paths';
import { PlaceholderPage } from '../../shell/placeholder-page/placeholder-page';
import { TEXT } from '../../system/text/text';

/**
 * Profile: account, addresses, notification settings and help. Built in I03; until then it shows
 * its title and a link to the demo controls, which the profile keeps while the fakes are bound
 * (docs/design/modules/demo.md).
 */
@Component({
    selector: 'app-profile-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PlaceholderPage, RouterLink],
    templateUrl: './profile-page.html',
    styleUrl: './profile-page.css',
})
export class ProfilePage {
    protected readonly heading = TEXT.pages.profile;
    protected readonly demoLabel = TEXT.profile.demoControls;
    protected readonly demoLink = linkTo(AppPath.Demo);
}
