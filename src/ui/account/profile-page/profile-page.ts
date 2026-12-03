import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { OnInit, Type } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ProfileApi } from '../../../application-core/account/profile-api';
import type { ProfileFailure } from '../../../application-core/account/profile-api';
import type { Profile } from '../../../domain/account/profile';
import type { Result } from '../../../domain/system/results/result';
import { AppPath, linkTo } from '../../shell/paths';
import { Button } from '../../system/components/button/button';
import { ButtonVariant, ButtonWidth } from '../../system/components/button/button-look';
import { Icon } from '../../system/components/icon/icon';
import { IconName, IconSize } from '../../system/components/icon/icon-shapes';
import { TEXT } from '../../system/text/text';
import { profileView, ProfileState } from '../profile-view';
import type { IProfileView } from '../profile-view';
import { SignInPrompt } from '../sign-in-prompt/sign-in-prompt';
import { PROFILE_SECTIONS } from './profile-sections';

/**
 * Profile (docs/design/ui/README.md#routes): the customer's name and phone number, the sections
 * other modules add (saved addresses, notification settings), help, signing out and deleting the
 * account, and the link to the demo controls, which the profile keeps while the fakes are bound
 * (docs/design/modules/demo.md). Signed out, it asks the customer to sign in. Signing out and
 * deleting the account are shown but inactive until I03.
 */
@Component({
    selector: 'app-profile-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, Icon, NgComponentOutlet, RouterLink, SignInPrompt],
    templateUrl: './profile-page.html',
    styleUrl: './profile-page.css',
})
export class ProfilePage implements OnInit {
    private readonly profiles = inject(ProfileApi);
    private readonly sectionLoaders = inject(PROFILE_SECTIONS);
    private readonly read = signal<Result<Profile, ProfileFailure> | undefined>(undefined);
    protected readonly heading = TEXT.pages.profile;
    protected readonly text = TEXT.account.profile;
    protected readonly demoLabel = TEXT.profile.demoControls;
    protected readonly demoLink = linkTo(AppPath.Demo);
    protected readonly supportLink = linkTo(AppPath.Support);
    protected readonly states = ProfileState;
    protected readonly icons = IconName;
    protected readonly small = IconSize.Small;
    protected readonly outline = ButtonVariant.Outline;
    protected readonly danger = ButtonVariant.Danger;
    protected readonly block = ButtonWidth.Block;
    protected readonly sections = signal<readonly Type<unknown>[]>([]);
    protected readonly view = computed((): IProfileView => {
        const read = this.read();
        return profileView(read);
    });

    ngOnInit(): void {
        void this.loadProfile();
        void this.loadSections();
    }

    private async loadProfile(): Promise<void> {
        const read = await this.profiles.readProfile();
        this.read.set(read);
    }

    private async loadSections(): Promise<void> {
        const loading = this.sectionLoaders.map((load) => load());
        const sections = await Promise.all(loading);
        this.sections.set(sections);
    }
}
