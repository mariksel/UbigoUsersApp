import { AppPath, linkTo } from './paths';
import { SECTIONS } from './sections';

/** The two layouts: phone below 600 px, tablet from 600 px, also used on the web. */
export const Layout = { Phone: 'phone', Tablet: 'tablet' } as const;

/** One of the layouts. */
export type Layout = (typeof Layout)[keyof typeof Layout];

/**
 * Where the tablet layout starts. Media queries cannot read CSS variables, so the stylesheets
 * write 600px too, in step with this and the design system's breakpoints.
 */
export const TABLET_MIN_WIDTH_PX = 600;

/** The media query that matches the tablet layout. */
export const TABLET_MEDIA_QUERY = `(min-width: ${TABLET_MIN_WIDTH_PX}px)`;

/** Where the order-in-progress strip goes: above the bottom bar, at the top, or nowhere. */
export const StripPlace = { Bottom: 'bottom', Top: 'top', None: 'none' } as const;

/** One of the strip's places. */
export type StripPlace = (typeof StripPlace)[keyof typeof StripPlace];

/**
 * Where the demo badge goes: on top of the bottom bar and the strip over it, so it never covers
 * them, or in the corner, above the cart and action bars of screens without the bottom bar.
 */
export const BadgePlace = { AboveBottomBar: 'aboveBottomBar', Corner: 'corner' } as const;

/** One of the demo badge's places. */
export type BadgePlace = (typeof BadgePlace)[keyof typeof BadgePlace];

/** How the shell is laid out for a screen width and an address. */
export interface IShellView {
    readonly layout: Layout;
    readonly isBottomNavShown: boolean;
    readonly isSideNavShown: boolean;
    readonly orderStrip: StripPlace;
    readonly demoBadge: BadgePlace;
}

const SECTION_LINKS = SECTIONS.map((section) => section.link);
const TOP_LEVEL_LINKS = new Set(SECTION_LINKS);

/** The layout for a width: tablet from 600 px, by width rather than by device. */
export const layoutFor = (isTabletWidth: boolean): Layout =>
    isTabletWidth ? Layout.Tablet : Layout.Phone;

/** An address without its query and fragment: `/orders?page=2` is `/orders`. */
export function pathOf(url: string): string {
    const [path] = url.split(/[?#]/);
    return path === undefined || path === '' ? linkTo(AppPath.Home) : path;
}

/**
 * The shell for a width and an address. A phone shows the bottom bar on the four top-level
 * sections only; screens opened over them, such as a restaurant, checkout, tracking and chat,
 * hide it to give themselves the room. The order-in-progress strip sits above the bottom bar on a
 * phone, so only where the bar is, and at the top of the content on a tablet. The demo badge sits
 * on top of the bottom bar and the strip, wherever the bar is, and in the corner elsewhere.
 */
export function shellView(isTabletWidth: boolean, url: string, hasOrder: boolean): IShellView {
    const layout = layoutFor(isTabletWidth);
    const isTablet = layout === Layout.Tablet;
    const path = pathOf(url);
    const isBottomNavShown = !isTablet && TOP_LEVEL_LINKS.has(path);
    return {
        layout,
        isBottomNavShown,
        isSideNavShown: isTablet,
        orderStrip: stripPlace(hasOrder, isTablet, isBottomNavShown),
        demoBadge: isBottomNavShown ? BadgePlace.AboveBottomBar : BadgePlace.Corner,
    };
}

function stripPlace(hasOrder: boolean, isTablet: boolean, isBottomNavShown: boolean): StripPlace {
    if (!hasOrder) {
        return StripPlace.None;
    }
    if (isTablet) {
        return StripPlace.Top;
    }
    return isBottomNavShown ? StripPlace.Bottom : StripPlace.None;
}
