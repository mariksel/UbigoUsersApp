import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AppPath, linkTo } from '../../shell/paths';
import { Button } from '../../system/components/button/button';
import { ButtonWidth } from '../../system/components/button/button-look';
import { Icon } from '../../system/components/icon/icon';
import { IconName } from '../../system/components/icon/icon-shapes';
import { TEXT } from '../../system/text/text';

/**
 * What a screen that needs sign-in shows a signed-out customer: why, and a button to sign in by
 * phone number and SMS code (FND-14). The sign-in guard replaces it on the routes in I03.
 */
@Component({
    selector: 'app-sign-in-prompt',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, Icon, RouterLink],
    templateUrl: './sign-in-prompt.html',
    styleUrl: './sign-in-prompt.css',
})
export class SignInPrompt {
    protected readonly phone = IconName.Phone;
    protected readonly block = ButtonWidth.Block;
    protected readonly signInLink = linkTo(AppPath.SignIn);
    protected readonly action = TEXT.account.prompt.action;
    readonly title = input<string>(TEXT.account.prompt.title);
    readonly text = input<string>(TEXT.account.prompt.text);
}
