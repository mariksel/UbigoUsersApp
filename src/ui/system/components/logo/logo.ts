import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { TEXT } from '../../text/text';
import { LOGO_ART, LogoTone } from './logo-art';
import type { ILogoArt } from './logo-art';

/** The Ubigo wordmark, as an image named "Ubigo". Its height is set by whoever holds it. */
@Component({
    selector: 'app-logo',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './logo.html',
    styleUrl: './logo.css',
})
export class Logo {
    protected readonly text = TEXT.app;
    protected readonly art = computed((): ILogoArt => LOGO_ART[this.tone()]);
    /** Full colour on light surfaces; white with orange on the brand green. */
    readonly tone = input<LogoTone>(LogoTone.Colour);
}
