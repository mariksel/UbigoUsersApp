/** The button styles of the design system. */
export const ButtonVariant = {
    Primary: 'primary',
    Secondary: 'secondary',
    Outline: 'outline',
    Danger: 'danger',
    Text: 'text',
} as const;

/** One of the button styles. */
export type ButtonVariant = (typeof ButtonVariant)[keyof typeof ButtonVariant];

/** How wide a button is: as its label, the whole row, or the whole row with a price at the end. */
export const ButtonWidth = { Auto: 'auto', Block: 'block', Split: 'split' } as const;

/** One of the button widths. */
export type ButtonWidth = (typeof ButtonWidth)[keyof typeof ButtonWidth];

/** How an icon button sits: on the page, floating over an image or the map, or on a tint. */
export const IconButtonLook = { Plain: 'plain', Floating: 'floating', Muted: 'muted' } as const;

/** One of the icon button looks. */
export type IconButtonLook = (typeof IconButtonLook)[keyof typeof IconButtonLook];
