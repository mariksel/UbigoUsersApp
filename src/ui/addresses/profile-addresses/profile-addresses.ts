import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import type { List } from 'immutable';

import { AddressesApi } from '../../../application-core/addresses/addresses-api';
import type { ListAddressesFailure } from '../../../application-core/addresses/addresses-api';
import type { SavedAddress } from '../../../domain/addresses/saved-address';
import type { Result } from '../../../domain/system/results/result';
import { Icon } from '../../system/components/icon/icon';
import { IconName, IconSize } from '../../system/components/icon/icon-shapes';
import { TEXT } from '../../system/text/text';
import { profileAddressesView } from '../profile-addresses-view';
import type { IProfileAddressesView } from '../profile-addresses-view';

/**
 * The profile's saved addresses (REQ-ADDR-7), which Addresses adds to the profile. It shows for a
 * signed-in customer only; adding, editing and removing come in I03.
 */
@Component({
    selector: 'app-profile-addresses',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Icon],
    templateUrl: './profile-addresses.html',
    styleUrl: './profile-addresses.css',
})
export class ProfileAddresses implements OnInit {
    private readonly addresses = inject(AddressesApi);
    private readonly read = signal<Result<List<SavedAddress>, ListAddressesFailure> | undefined>(
        undefined,
    );
    protected readonly text = TEXT.account.profile;
    protected readonly pin = IconName.Pin;
    protected readonly small = IconSize.Small;
    protected readonly view = computed((): IProfileAddressesView => {
        const read = this.read();
        return profileAddressesView(read);
    });

    ngOnInit(): void {
        void this.load();
    }

    private async load(): Promise<void> {
        const read = await this.addresses.listAddresses();
        this.read.set(read);
    }
}
