import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Button } from '../../system/components/button/button';
import { ButtonVariant } from '../../system/components/button/button-look';
import { TEXT } from '../../system/text/text';
import { AppPath, linkTo } from '../paths';

/** What an unknown address shows: that the page does not exist, and the way back to Home. */
@Component({
    selector: 'app-not-found-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, RouterLink],
    templateUrl: './not-found-page.html',
    styleUrl: '../placeholder-page/placeholder-page.css',
})
export class NotFoundPage {
    protected readonly heading = TEXT.pages.notFound;
    protected readonly text = TEXT.notFound;
    protected readonly home = linkTo(AppPath.Home);
    protected readonly secondary = ButtonVariant.Secondary;
}
