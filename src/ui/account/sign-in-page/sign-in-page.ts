import { ChangeDetectionStrategy, Component } from '@angular/core';

import { PlaceholderPage } from '../../shell/placeholder-page/placeholder-page';
import { TEXT } from '../../system/text/text';

/** Sign-in by phone number and SMS code. Built in I03; until then it shows its title. */
@Component({
    selector: 'app-sign-in-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PlaceholderPage],
    template: '<app-placeholder-page [heading]="heading" />',
})
export class SignInPage {
    protected readonly heading = TEXT.pages.signIn;
}
