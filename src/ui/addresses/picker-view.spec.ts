import { describe, expect, it } from 'vitest';

import { addressLine } from './address-line';
import { DEVICE_POSITION, HOME, SKANDERBEG } from './addresses.testing';
import { PinPlace, pickerView } from './picker-view';
import type { IPin } from './picker-view';

const FOUND: IPin = {
    position: SKANDERBEG.position,
    place: PinPlace.Found,
    found: addressLine(SKANDERBEG),
};

describe("the address picker's view", () => {
    it('centres the map on the focus and asks for a tap before a pin is placed', () => {
        const view = pickerView(DEVICE_POSITION, null);

        expect(view.map.focus).toBe(DEVICE_POSITION);
        expect(view.map.home).toBeNull();
        expect(view.status).toBe('Tap the map to move the pin to the door.');
        expect(view.mapLabel).toBe('Map of the city');
    });

    it('puts the pin on the map and shows the street found', () => {
        const view = pickerView(HOME.address.position, FOUND);

        expect(view.map.home).toBe(SKANDERBEG.position);
        expect(view.map.focus).toBe(SKANDERBEG.position);
        expect(view.status).toBe('Sheshi Skënderbej 1, Tirana');
        expect(view.mapLabel).toBe('Map with the pin at Sheshi Skënderbej 1, Tirana');
        expect(view.isFound).toBe(true);
    });

    it('says the street is being found', () => {
        const pin: IPin = { position: DEVICE_POSITION, place: PinPlace.Finding, found: null };

        const view = pickerView(DEVICE_POSITION, pin);

        expect(view.status).toBe('Finding the street…');
        expect(view.isFound).toBe(false);
    });

    it('says Ubigo does not deliver outside the cities', () => {
        const pin: IPin = {
            position: DEVICE_POSITION,
            place: PinPlace.OutsideCities,
            found: null,
        };

        const view = pickerView(DEVICE_POSITION, pin);

        expect(view.status).toBe('Ubigo does not deliver here yet.');
        expect(view.isOutside).toBe(true);
    });
});
