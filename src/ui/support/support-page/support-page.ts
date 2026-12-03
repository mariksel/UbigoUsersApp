import { ChangeDetectionStrategy, Component } from '@angular/core';

import { PlaceholderPage } from '../../shell/placeholder-page/placeholder-page';
import { TEXT } from '../../system/text/text';

/** The support chat (FND-17). Built in I03; until then it shows its title. */
@Component({
    selector: 'app-support-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PlaceholderPage],
    template: '<app-placeholder-page [heading]="heading" />',
})
export class SupportPage {
    protected readonly heading = TEXT.pages.supportChat;
}
