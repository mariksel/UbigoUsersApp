import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';

import { DeviceLocation } from '../../../application-core/addresses/device-location';
import { LocationPermission } from '../../../application-core/addresses/location-permission';
import { MapProvider } from '../../../application-core/maps/map-provider';
import type { GeoPoint } from '../../../domain/system/places/geo-point';
import { MapViewHost } from '../../maps/map-view-host';
import { AppPath, linkTo } from '../../shell/paths';
import { Button } from '../../system/components/button/button';
import { ButtonVariant, ButtonWidth } from '../../system/components/button/button-look';
import { IconButton } from '../../system/components/button/icon-button';
import { Icon } from '../../system/components/icon/icon';
import { IconName, IconSize } from '../../system/components/icon/icon-shapes';
import { TEXT } from '../../system/text/text';
import { addressLine } from '../address-line';
import { CurrentAddress } from '../current-address';
import { PinPlace, pickerView } from '../picker-view';
import type { IPickerView, IPin } from '../picker-view';

/**
 * The address picker (REQ-ADDR-2, REQ-ADDR-3, REQ-ADDR-5): the synthetic map with the pin at the
 * current address, or where the device is; tapping the map or "Use my location" moves the pin,
 * and the street found under it shows below. "Deliver here" is shown but saves nothing until
 * the address form comes in I03.
 */
@Component({
    selector: 'app-address-picker-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, Icon, IconButton, MapViewHost, RouterLink],
    templateUrl: './address-picker-page.html',
    styleUrl: './address-picker-page.css',
})
export class AddressPickerPage implements OnInit {
    private readonly current = inject(CurrentAddress);
    private readonly location = inject(DeviceLocation);
    private readonly maps = inject(MapProvider);
    private readonly focus = signal<GeoPoint | undefined>(undefined);
    private readonly pin = signal<IPin | null>(null);
    protected readonly text = TEXT.addresses.picker;
    protected readonly title = TEXT.pages.addressPicker;
    protected readonly icons = IconName;
    protected readonly smallIcon = IconSize.Small;
    protected readonly outline = ButtonVariant.Outline;
    protected readonly block = ButtonWidth.Block;
    protected readonly home = linkTo(AppPath.Home);
    protected readonly notice = signal('');
    /** What shows before the map: the notice, or that the address is being found. */
    protected readonly waiting = computed((): string => {
        const notice = this.notice();
        return notice === '' ? this.text.finding : notice;
    });
    protected readonly view = computed((): IPickerView | undefined => {
        const focus = this.focus();
        const pin = this.pin();
        return focus === undefined ? undefined : pickerView(focus, pin);
    });

    ngOnInit(): void {
        void this.pinCurrentAddress();
    }

    /** Moves the pin where the map was tapped, and finds the street there. */
    protected async placePin(position: GeoPoint): Promise<void> {
        this.focus.update((focus) => focus ?? position);
        this.pin.set({ position, place: PinPlace.Finding, found: null });
        const place = await this.maps.placeAt(position);
        if (!place.isOk) {
            this.pin.set({ position, place: PinPlace.OutsideCities, found: null });
            return;
        }
        const found = addressLine(place.value);
        this.pin.set({ position: found.position, place: PinPlace.Found, found });
    }

    /** Moves the pin to the device's location, if the app may read it. */
    protected async useLocation(): Promise<void> {
        this.notice.set('');
        const permission = await this.location.requestPermission();
        if (permission === LocationPermission.Denied) {
            this.notice.set(this.text.locationDenied);
            return;
        }
        const position = await this.location.currentPosition();
        if (!position.isOk) {
            this.notice.set(this.text.locationUnavailable);
            return;
        }
        await this.placePin(position.value);
    }

    /** Puts the pin at the current address, or where the device is. */
    private async pinCurrentAddress(): Promise<void> {
        const found = await this.current.current();
        if (found === undefined) {
            this.notice.set(this.text.locationUnavailable);
            return;
        }
        this.focus.set(found.position);
        this.pin.set({ position: found.position, place: PinPlace.Found, found });
    }
}
