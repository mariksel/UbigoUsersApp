/** The two logos of the brand folder (O-4): full colour, and white with orange for the green. */
export const LogoTone = { Colour: 'colour', White: 'white' } as const;

/** One of the logos. */
export type LogoTone = (typeof LogoTone)[keyof typeof LogoTone];

/** Where a logo's file is and which part of it to show. */
export interface ILogoArt {
    readonly href: string;
    readonly viewBox: string;
    readonly width: number;
    readonly height: number;
}

/**
 * The logo files, served from public/brand/ as copied from docs/design/brand/. The full-colour
 * file has wide empty margins, so it is shown through its artwork box (x 624, y 297, 1312×848)
 * rather than edited (design system, "Brand assets").
 */
export const LOGO_ART: Readonly<Record<LogoTone, ILogoArt>> = {
    [LogoTone.Colour]: {
        href: '/brand/ubigo-logo.svg',
        viewBox: '624 297 1312 848',
        width: 2560,
        height: 1440,
    },
    [LogoTone.White]: {
        href: '/brand/ubigo-logo-white.svg',
        viewBox: '0 0 4102 2650',
        width: 4102,
        height: 2650,
    },
};
