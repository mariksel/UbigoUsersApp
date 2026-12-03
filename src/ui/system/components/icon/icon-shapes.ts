/**
 * The app's icons: outline icons on a 24 px grid with a 2 px stroke and round caps, filled only
 * for the rating star (design system, "Icons and imagery"). Drawn from the mockups.
 */
export const IconName = {
    Home: 'home',
    Search: 'search',
    Orders: 'orders',
    Profile: 'profile',
    Chat: 'chat',
    Bell: 'bell',
    Back: 'back',
    Close: 'close',
    ChevronDown: 'chevron-down',
    ChevronRight: 'chevron-right',
    Plus: 'plus',
    Minus: 'minus',
    Trash: 'trash',
    Clock: 'clock',
    Bike: 'bike',
    Star: 'star',
    Check: 'check',
    Info: 'info',
    Pin: 'pin',
    Filters: 'filters',
    Send: 'send',
    Phone: 'phone',
    Cash: 'cash',
} as const;

/** One of the app's icons. */
export type IconName = (typeof IconName)[keyof typeof IconName];

/** How an icon is drawn: its paths, and whether they are filled rather than stroked. */
export interface IIconShape {
    readonly paths: readonly string[];
    readonly isFilled: boolean;
}

const outline = (...paths: string[]): IIconShape => ({ paths, isFilled: false });

/** Every icon's shape. */
export const ICON_SHAPES: Readonly<Record<IconName, IIconShape>> = {
    [IconName.Home]: outline('M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'),
    [IconName.Search]: outline('M4 11a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', 'm16.5 16.5 4.5 4.5'),
    [IconName.Orders]: outline('M6 3h12v18l-3-2-3 2-3-2-3 2z', 'M9 8h6M9 12h6M9 16h3'),
    [IconName.Profile]: outline(
        'M8 8a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
        'M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5',
    ),
    [IconName.Chat]: outline('M4 5h16v11H9l-5 4z', 'M8 9.5h8M8 12.5h5'),
    [IconName.Bell]: outline('M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z', 'M10 20.5a2 2 0 0 0 4 0'),
    [IconName.Back]: outline('M19 12H5M11 18l-6-6 6-6'),
    [IconName.Close]: outline('M6 6l12 12M18 6 6 18'),
    [IconName.ChevronDown]: outline('m6 9 6 6 6-6'),
    [IconName.ChevronRight]: outline('m9 6 6 6-6 6'),
    [IconName.Plus]: outline('M12 5v14M5 12h14'),
    [IconName.Minus]: outline('M5 12h14'),
    [IconName.Trash]: outline('M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v6M14 11v6'),
    [IconName.Clock]: outline('M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M12 7v5l3 2'),
    [IconName.Bike]: outline(
        'M2.5 17a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
        'M15.5 17a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
        'M5.5 17h6l3.5-8h3M8 9h4M15 9l3.5 8',
    ),
    [IconName.Star]: {
        paths: ['M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z'],
        isFilled: true,
    },
    [IconName.Check]: outline('m5 12.5 4.5 4.5L19 7'),
    [IconName.Info]: outline('M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M12 11v5M12 8h.01'),
    [IconName.Pin]: outline(
        'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z',
        'M9.5 9.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0',
    ),
    [IconName.Filters]: outline(
        'M4 7h10M18 7h2M4 17h4M12 17h8',
        'M14 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
        'M8 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
    ),
    [IconName.Send]: outline('M4 12 20 4l-6 16-3-7z'),
    [IconName.Phone]: outline(
        'M9 2.5h6a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2z',
        'M11 18.5h2',
    ),
    [IconName.Cash]: outline(
        'M4.5 6h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z',
        'M9.2 12a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0',
        'M6 9.5v5M18 9.5v5',
    ),
};

/** How large an icon is drawn: 24 px, or 20 and 16 px where the mockups draw it smaller. */
export const IconSize = { Medium: 'md', Small: 'sm', ExtraSmall: 'xs' } as const;

/** One of the icon sizes. */
export type IconSize = (typeof IconSize)[keyof typeof IconSize];
