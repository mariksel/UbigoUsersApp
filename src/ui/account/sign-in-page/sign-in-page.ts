import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
    linkedSignal,
    signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { AppPath, linkTo } from '../../shell/paths';
import { Button } from '../../system/components/button/button';
import { ButtonWidth, IconButtonLook } from '../../system/components/button/button-look';
import { IconButton } from '../../system/components/button/icon-button';
import { CodeInput } from '../../system/components/code-input/code-input';
import { Icon } from '../../system/components/icon/icon';
import { IconName, IconSize } from '../../system/components/icon/icon-shapes';
import { PhoneInput } from '../../system/components/phone-input/phone-input';
import { TEXT } from '../../system/text/text';
import { signInView } from '../sign-in-view';
import type { ISignInView } from '../sign-in-view';

/**
 * Sign-in by phone number and SMS code (FND-9), as the approved mockups show it: the phone step,
 * then the code step. The address chooses the step, `/sign-in?step=code&phone=6xxxxxxxx`, until
 * I03 makes "Send code" and "Verify and continue" work; both are shown but inactive.
 */
@Component({
    selector: 'app-sign-in-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, CodeInput, Icon, IconButton, PhoneInput, RouterLink],
    templateUrl: './sign-in-page.html',
    styleUrl: './sign-in-page.css',
})
export class SignInPage {
    protected readonly text = TEXT.account.signIn;
    protected readonly common = TEXT.common;
    protected readonly icons = IconName;
    protected readonly small = IconSize.Small;
    protected readonly muted = IconButtonLook.Muted;
    protected readonly block = ButtonWidth.Block;
    protected readonly homeLink = linkTo(AppPath.Home);
    protected readonly signInLink = linkTo(AppPath.SignIn);
    protected readonly code = signal('');
    /** The national digits typed, starting from the address's `phone`. */
    protected readonly digits = linkedSignal(() => this.phone() ?? '');
    protected readonly view = computed((): ISignInView => {
        const step = this.step();
        const digits = this.digits();
        return signInView(step, digits);
    });
    /** The phone step's query parameters, keeping the number typed. */
    protected readonly phoneStepParams = computed(() => ({ phone: this.digits() }));
    /** The step, from the address's `step` query parameter. */
    readonly step = input<string>();
    /** The national number, from the address's `phone` query parameter. */
    readonly phone = input<string>();
}
