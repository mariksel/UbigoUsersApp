import type { GeoPoint } from '../../domain/system/places/geo-point';
import { toMetres } from '../../domain/system/places/numbers';
import type { IMapContent } from '../maps/map-content';
import { TEXT } from '../system/text/text';
import type { IAddressLine } from './address-line';

/** What the map has found at the pin so far. */
export const PinPlace = {
    /** The street at the pin is being looked up. */
    Finding: 'finding',
    /** The pin is on a street the map named. */
    Found: 'found',
    /** The pin is outside the 16 cities (REQ-ADDR-5). */
    OutsideCities: 'outside-cities',
} as const;

/** One of the values of {@link PinPlace}. */
export type PinPlace = (typeof PinPlace)[keyof typeof PinPlace];

/** Where the pin is and what the map found there. */
export interface IPin {
    readonly position: GeoPoint;
    readonly place: PinPlace;
    /** The street found, when the place is {@link PinPlace.Found}. */
    readonly found: IAddressLine | null;
}

/** What the address picker shows: the map with the pin, and the street found under it. */
export interface IPickerView {
    readonly map: IMapContent;
    readonly mapLabel: string;
    /** The address found, or what is happening: `Finding the street…`. */
    readonly status: string;
    readonly isFound: boolean;
    readonly isOutside: boolean;
}

const NOTHING_RIDDEN = toMetres(0);

function pinStatus(pin: IPin): string {
    switch (pin.place) {
        case PinPlace.Finding:
            return TEXT.addresses.picker.finding;
        case PinPlace.Found:
            return pin.found?.line ?? TEXT.addresses.picker.finding;
        case PinPlace.OutsideCities:
            return TEXT.addresses.picker.outsideCities;
        default:
            return TEXT.addresses.picker.finding;
    }
}

/** The picker's view: the map centred on the pin, or on the focus before a pin is placed. */
export function pickerView(focus: GeoPoint, pin: IPin | null): IPickerView {
    const map: IMapContent = {
        focus: pin === null ? focus : pin.position,
        restaurant: null,
        home: pin === null ? null : pin.position,
        driver: null,
        route: null,
        travelled: NOTHING_RIDDEN,
    };
    if (pin === null) {
        return {
            map,
            mapLabel: TEXT.addresses.picker.mapLabelNoPin,
            status: TEXT.addresses.picker.hint,
            isFound: false,
            isOutside: false,
        };
    }
    const status = pinStatus(pin);
    return {
        map,
        mapLabel: TEXT.addresses.picker.mapLabel(status),
        status,
        isFound: pin.place === PinPlace.Found,
        isOutside: pin.place === PinPlace.OutsideCities,
    };
}
