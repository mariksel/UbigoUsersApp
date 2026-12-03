import { TEXT } from '../system/text/text';
import { IconName } from '../system/components/icon/icon-shapes';
import { AppPath, linkTo } from './paths';

/** An entry of the navigation: where it leads, its label and its icon. */
export interface INavItem {
    readonly link: string;
    readonly label: string;
    readonly icon: IconName;
    /** Whether it is active only on its own page, as Home is, rather than on pages under it. */
    readonly isExact: boolean;
}

/**
 * The four top-level sections, on the bottom bar on a phone and in the side navigation from
 * 600 px: Home, Search, Orders and Profile.
 */
export const SECTIONS: readonly INavItem[] = [
    {
        link: linkTo(AppPath.Home),
        label: TEXT.nav.home,
        icon: IconName.Home,
        isExact: true,
    },
    {
        link: linkTo(AppPath.Search),
        label: TEXT.nav.search,
        icon: IconName.Search,
        isExact: false,
    },
    {
        link: linkTo(AppPath.Orders),
        label: TEXT.nav.orders,
        icon: IconName.Orders,
        isExact: false,
    },
    {
        link: linkTo(AppPath.Profile),
        label: TEXT.nav.profile,
        icon: IconName.Profile,
        isExact: false,
    },
];

/** The side navigation's entry at the bottom: support chat (FND-17). */
export const SUPPORT_CHAT: INavItem = {
    link: linkTo(AppPath.Support),
    label: TEXT.nav.supportChat,
    icon: IconName.Chat,
    isExact: false,
};
