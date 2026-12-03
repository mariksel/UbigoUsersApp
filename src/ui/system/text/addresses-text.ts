/**
 * Addresses' words (docs/design/modules/addresses.md): the address picker and how an address
 * reads. Part of the text catalogue, as `TEXT.addresses`.
 */
export const ADDRESSES_TEXT = {
    /** An address on one line: `Rruga Myslym Shyri 24, Tirana`. */
    line: (street: string, houseNumber: string, city: string): string =>
        `${street} ${houseNumber}, ${city}`,
    picker: {
        back: 'Back',
        hint: 'Tap the map to move the pin to the door.',
        mapLabel: (address: string): string => `Map with the pin at ${address}`,
        mapLabelNoPin: 'Map of the city',
        deliverTo: 'Deliver to',
        finding: 'Finding the street…',
        outsideCities: 'Ubigo does not deliver here yet.',
        useLocation: 'Use my location',
        locationDenied: 'The app may not read your location. Tap the map instead.',
        locationUnavailable: 'Your location could not be found. Tap the map instead.',
        save: 'Deliver here',
    },
} as const;
