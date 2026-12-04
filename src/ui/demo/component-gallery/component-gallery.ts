import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

import { Badge, BadgeTone } from '../../system/components/badge/badge';
import { Button } from '../../system/components/button/button';
import {
    ButtonVariant,
    ButtonWidth,
    IconButtonLook,
} from '../../system/components/button/button-look';
import { IconButton } from '../../system/components/button/icon-button';
import { CartBar } from '../../system/components/cart-bar/cart-bar';
import { CategoryTile } from '../../system/components/category-tile/category-tile';
import { ChatBubble } from '../../system/components/chat-bubble/chat-bubble';
import { Chip } from '../../system/components/chip/chip';
import { CodeInput } from '../../system/components/code-input/code-input';
import { Icon } from '../../system/components/icon/icon';
import { IconName, IconSize } from '../../system/components/icon/icon-shapes';
import { Logo } from '../../system/components/logo/logo';
import { LogoTone } from '../../system/components/logo/logo-art';
import { MenuItemRow } from '../../system/components/menu-item-row/menu-item-row';
import { NotificationBanner } from '../../system/components/notification-banner/notification-banner';
import { OptionSelector } from '../../system/components/option-selector/option-selector';
import { PhoneInput } from '../../system/components/phone-input/phone-input';
import { QuantityStepper } from '../../system/components/quantity-stepper/quantity-stepper';
import { Rating } from '../../system/components/rating/rating';
import { RestaurantCard } from '../../system/components/restaurant-card/restaurant-card';
import { SearchField } from '../../system/components/search-field/search-field';
import { Sheet } from '../../system/components/sheet/sheet';
import { StatusStepper } from '../../system/components/status-stepper/status-stepper';
import { TextField } from '../../system/components/text-field/text-field';
import {
    GALLERY,
    SAMPLE_BANNERS,
    SAMPLE_CART,
    SAMPLE_CHAT,
    SAMPLE_ITEMS,
    SAMPLE_OPTIONS,
    SAMPLE_RESTAURANTS,
    SAMPLE_STEPS,
} from './gallery-samples';
import { DummyMobile, dummyNational } from '../../../domain/system/albania/dummy-phone-numbers';

/** The phone field's dummy number in the gallery (FND-104). */
const GALLERY_PHONE = dummyNational(DummyMobile.Other);

/**
 * Every core component of the design system with its states, on sample data, for developers to
 * compare with the approved mockups (FND-36). It is reached at /demo/components, beside the demo
 * controls. The navigation components are in the shell around it.
 */
@Component({
    selector: 'app-component-gallery',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        Badge,
        Button,
        CartBar,
        CategoryTile,
        ChatBubble,
        Chip,
        CodeInput,
        Icon,
        IconButton,
        Logo,
        MenuItemRow,
        NotificationBanner,
        OptionSelector,
        PhoneInput,
        QuantityStepper,
        Rating,
        RestaurantCard,
        SearchField,
        Sheet,
        StatusStepper,
        TextField,
    ],
    templateUrl: './component-gallery.html',
    styleUrl: './component-gallery.css',
})
export class ComponentGallery {
    protected readonly text = GALLERY;
    protected readonly restaurants = SAMPLE_RESTAURANTS;
    protected readonly items = SAMPLE_ITEMS;
    protected readonly options = SAMPLE_OPTIONS;
    protected readonly cart = SAMPLE_CART;
    protected readonly steps = SAMPLE_STEPS;
    protected readonly chat = SAMPLE_CHAT;
    protected readonly banners = SAMPLE_BANNERS;
    protected readonly variants = ButtonVariant;
    protected readonly widths = ButtonWidth;
    protected readonly looks = IconButtonLook;
    protected readonly tones = BadgeTone;
    protected readonly icons = IconName;
    protected readonly iconSizes = IconSize;
    protected readonly white = LogoTone.White;
    protected readonly phone = signal(GALLERY_PHONE);
    protected readonly code = signal('482');
    protected readonly search = signal('');
    protected readonly apartment = signal('');
    protected readonly quantity = signal(1);
    protected readonly isSheetOpen = signal(false);
}
