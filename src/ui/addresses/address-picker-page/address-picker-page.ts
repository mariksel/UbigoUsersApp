import { ChangeDetectionStrategy, Component } from '@angular/core';

import { PlaceholderPage } from '../../shell/placeholder-page/placeholder-page';
import { TEXT } from '../../system/text/text';

/** The address picker, with the map pin. Built in I03; until then it shows its title. */
@Component({
    selector: 'app-address-picker-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PlaceholderPage],
    template: '<app-placeholder-page [heading]="heading" />',
})
export class AddressPickerPage {
    protected readonly heading = TEXT.pages.addressPicker;
}
