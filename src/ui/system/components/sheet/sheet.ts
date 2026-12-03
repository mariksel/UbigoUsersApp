import { CdkTrapFocus } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { TEXT } from '../../text/text';
import { IconButton } from '../button/icon-button';
import { Icon } from '../icon/icon';
import { IconName } from '../icon/icon-shapes';

/**
 * A sheet over the screen: from the bottom with a handle on a phone, a centred dialog from 600 px.
 * Its body scrolls, with any picture marked `sheetMedia` above the heading, and its footer, the
 * content marked `sheetFooter`, stays fixed. It keeps focus
 * inside while open and gives it back after, and closes on Escape, the scrim, or its close button.
 */
@Component({
    selector: 'app-sheet',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CdkTrapFocus, Icon, IconButton],
    templateUrl: './sheet.html',
    styleUrl: './sheet.css',
    host: {
        '(click)': 'closeFromScrim($event)',
        '(keydown.escape)': 'closed.emit()',
        '[class.is-narrow]': 'isNarrow()',
    },
})
export class Sheet {
    protected readonly closeLabel = TEXT.common.close;
    protected readonly closeIcon = IconName.Close;
    readonly heading = input.required<string>();
    /** 460 px rather than 560 px wide as a dialog, for short forms such as sign-in. */
    readonly isNarrow = input(false);
    readonly closed = output();

    /** Closes when the scrim itself is tapped, not the sheet on it. */
    protected closeFromScrim(event: MouseEvent): void {
        if (event.target === event.currentTarget) {
            this.closed.emit();
        }
    }
}
