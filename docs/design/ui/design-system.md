# Design system

Owns the visual language of the Ubigo Users App: colour, type, spacing, radii, elevation and
breakpoint tokens, and the list of core components that every screen is built from. Which
screens exist and how users move between them is owned by the [UI page](README.md).

## Version and status

- **Design version:** `D0.2.2`.
- **Status:** The design initiative must produce a design system and key screen mockups
  ([FND-23]). The font is Approved in [FND-13]. The brand colours, from the brand assets
  ([O-4]), are Approved in [FND-42]. Light theme only, with every colour a token ([FND-29]).
  Everything else on this page was the builder's call and is **Approved (FND-44)** with the
  mockups ([FND-36], [FND-44]); the person who delivers is the "driver" ([FND-41]). The tokens,
  Poppins and the core components are Implemented in I02-E03, in `src/ui/styles.css` and
  `src/ui/system/components/`. The read-only key screens
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations),
  I02-E06) added the food illustrations, the switch, the shared flow-page styles, the sheet's
  media slot and two icons. Details first settled in the I02 code were the builder's call and are
  marked **Approved (FND-53)**: the user approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).
- **Mockups:** [mockups/README.md](mockups/README.md), with a
  [component gallery](mockups/components.html) that renders every token and component below.

## Sources

| Source | What it gives this page |
| --- | --- |
| [FND-1] | Phone first; tablet and web look roughly like the tablet version |
| [FND-6] | Wolt, Uber Eats and DoorDash as references for layout patterns only |
| [FND-10] | English UI text |
| [FND-11] | Albania: prices in ALL, phone numbers with +355 |
| [FND-12] | A brand exists; screens are designed in this work |
| [FND-13] | Poppins |
| [FND-23] | Design system and key screens on phone and tablet |
| [FND-25] | A synthetic map instead of a real map service |
| [FND-29] | Light theme only; colours are tokens |
| [O-4], [FND-42] | Logo files and the two brand colours |
| [FND-36], [FND-44] | The mockups and the builder's calls on this page, approved at the I01 stage gate |

## Brand assets

Copied from the brand folder described in [O-4], renamed, and otherwise unchanged:

| File | Contents | Use |
| --- | --- | --- |
| [ubigo-logo.svg](../brand/ubigo-logo.svg) | Full-colour wordmark, green `#1E6F4D` and orange `#FF7A00`, on a 2560×1440 page | On white and light surfaces |
| [ubigo-logo-white.svg](../brand/ubigo-logo-white.svg) | White "ub" and orange "igo", tightly cropped; embedded raster images, not vector paths | On the brand green |
| [ubigo-mark.svg](../brand/ubigo-mark.svg) | The full wordmark in the older `#3DB54A` and `#F36A06`, not a single "u" | Not used until recoloured (see open questions) |

- **Approved (FND-44):** the full-colour logo has wide empty margins.
  The mockups crop it by viewing its artwork box (x 624, y 297, 1312×848) instead of editing the
  file.
- **Approved (FND-44):** the logo appears in the phone home header,
  at the top of the tablet side navigation, and inside the notification banner's app icon.
  Other screens show the restaurant or task instead.
- **Approved (FND-53):** the browser's tab icon is `public/favicon.svg`, linked from
  `index.html`: the green "ub" and dot of `ubigo-mark.svg`, recoloured to the brand green
  `#1E6F4D` on a clear square, without the orange "igo". It stands in until the app icon and
  single-letter mark in the open questions exist.

## Colour

Tokens are CSS custom properties, defined once in
[mockups/tokens.css](mockups/tokens.css). Components use only the role tokens
(`--color-primary`, `--color-text` and so on), never the brand tokens or raw values, so a dark
theme can be added later by redefining the roles ([FND-29]).

### Brand

| Token | Value | Status |
| --- | --- | --- |
| `--color-brand-green` | `#1E6F4D` | Approved in [FND-42] |
| `--color-brand-orange` | `#FF7A00` | Approved in [FND-42] |

### Roles

All rows are **Approved (FND-44)**; `--color-primary` and `--color-accent` point at the brand
colours ([FND-42]).

| Token | Value | Use |
| --- | --- | --- |
| `--color-primary` | brand green | Main actions, selection, links, the active navigation item |
| `--color-primary-hover` | `#185C40` | Hover on primary |
| `--color-primary-pressed` | `#134A33` | Pressed primary; the count box in the cart bar |
| `--color-primary-soft` | `#E8F3EE` | Secondary buttons, selected navigation, notices |
| `--color-on-primary` | `#FFFFFF` | Text and icons on primary |
| `--color-accent` | brand orange | Highlights only: rating stars, the current status step, the driver on the map, count badges |
| `--color-accent-soft` | `#FFF1E3` | Accent backgrounds; halo of the current status step |
| `--color-accent-text` | `#A84B00` | Orange text on light surfaces, such as "Opens tomorrow at 08:00" |
| `--color-on-accent` | `#17201B` | Text and icons on the orange |
| `--color-surface` | `#FFFFFF` | Page and card background |
| `--color-surface-muted` | `#F5F7F6` | Search field, steppers, fact tiles, gallery background |
| `--color-surface-sunken` | `#EDF1EE` | Disabled buttons, empty progress segments |
| `--color-scrim` | `#17201B` at 48% | Behind sheets and dialogs |
| `--color-text` | `#17201B` | Body text and headings (a green-tinted near-black) |
| `--color-text-muted` | `#5B6660` | Secondary text, captions, placeholders |
| `--color-text-disabled` | `#8C9690` | Disabled controls only, never information |
| `--color-text-inverse` | `#FFFFFF` | Text on dark chips |
| `--color-text-link` | primary | Links |
| `--color-border` | `#DDE3DF` | Dividers and card outlines (decorative) |
| `--color-border-strong` | `#8A9690` | Input outlines, radio and checkbox rings |
| `--color-focus` | primary | Focus ring, 2 px with a 2 px gap |
| `--color-success`, `-soft` | `#1B7A43`, `#E7F4EC` | "Open until 23:00", success notices |
| `--color-warning`, `-soft` | `#8A5300`, `#FFF4DB` | "Required" badges, warnings |
| `--color-error`, `-soft` | `#C62828`, `#FDECEC` | Cancel order, field errors, declined orders |
| `--color-info`, `-soft` | `#1F5FA8`, `#E8F0FA` | Neutral information |
| `--color-rating` | accent | Rating stars |
| `--color-map-*` | see [tokens.css](mockups/tokens.css) | Land, blocks, parks, water, roads, route and driver (`--color-map-driver`) on the synthetic map |

### Contrast checks

WCAG 2.2 AA needs 4.5:1 for normal text, 3:1 for large text and for the outlines of controls.
Ratios computed with the WCAG relative-luminance formula.

| Foreground on background | Ratio | Result |
| --- | --- | --- |
| White on `--color-primary` `#1E6F4D` | 6.11:1 | AA text |
| `--color-primary` on white | 6.11:1 | AA text (links, selected tabs) |
| `--color-primary` on `--color-primary-soft` | 5.38:1 | AA text |
| White on `--color-primary-hover` | 7.94:1 | AA text |
| White on brand orange `#FF7A00` | 2.61:1 | **Fails**: never put white text on the orange |
| Brand orange on white | 2.61:1 | **Fails** for text: orange is a fill, not a text colour |
| `--color-on-accent` `#17201B` on brand orange | 6.38:1 | AA text |
| `--color-accent-text` `#A84B00` on white | 5.72:1 | AA text |
| `--color-accent-text` on `--color-accent-soft` | 5.16:1 | AA text |
| `--color-text` on white | 16.68:1 | AAA text |
| `--color-text-muted` on white | 5.98:1 | AA text |
| `--color-text-muted` on `--color-surface-muted` | 5.55:1 | AA text |
| `--color-text-muted` on `--color-surface-sunken` | 5.24:1 | AA text |
| `--color-border-strong` on white | 3.07:1 | AA for control outlines |
| `--color-success` on white | 5.37:1 | AA text |
| `--color-warning` on `--color-warning-soft` | 5.79:1 | AA text |
| `--color-error` on white | 5.62:1 | AA text |
| White on `--color-error` | 5.62:1 | AA text |
| `--color-info` on `--color-info-soft` | 5.61:1 | AA text |
| `--color-text-disabled` on white | 3.05:1 | Disabled only (exempt from AA) |

**Approved in [FND-42]:** green carries every action, because white on the brand orange fails
AA. Orange is the brand's second voice: stars, the live driver, the current status step, badges
and the logo's smile, always with dark text on it.

## Type

Poppins for everything ([FND-13]), with the system sans-serif as fallback. The mockups load it
from Google Fonts; the app bundles the font files so it works offline on a device (Approved,
FND-44).

| Token | Value |
| --- | --- |
| `--font-family-base` | `"Poppins", system-ui, -apple-system, "Segoe UI", roboto, sans-serif` |
| `--font-weight-regular`, `-medium`, `-semibold`, `-bold` | 400, 500, 600, 700 |
| `--font-size-2xs` … `--font-size-2xl` | 11, 12, 14, 16, 18, 22, 28 px |
| `--font-line-height-2xs` … `--font-line-height-2xl` | 16, 16, 20, 24, 26, 30, 36 px |

Type styles, all **Approved (FND-44)**:

| Style | Size / line, weight | Used for |
| --- | --- | --- |
| Display | 28/36, 600 | Large tablet titles |
| Title L | 22/30, 600 | Restaurant name, sheet titles, tracking headline |
| Title M | 18/26, 600 | Section headings |
| Title S | 16/24, 600 | Card titles, item names, page titles on phone |
| Body L | 16/24, 400 | Inputs (16 px stops iOS zooming into a field) and buttons |
| Body | 14/20, 400 | Default text |
| Caption | 12/16, 400 | Meta lines: time, fee, cuisine |
| Overline | 11/16, 600, uppercase | Rare labels; bottom navigation labels use 11/16 without caps |

## Spacing

A 4 px base: `--space-0` 0, `--space-1` 4, `--space-2` 8, `--space-3` 12, `--space-4` 16,
`--space-5` 20, `--space-6` 24, `--space-8` 32, `--space-10` 40, `--space-12` 48,
`--space-16` 64 px. Phone pages use 16 px side margins; tablet pages use 32 px.
**Approved (FND-44).**

## Radii

`--radius-xs` 4, `--radius-sm` 8, `--radius-md` 12 (buttons, inputs, thumbnails),
`--radius-lg` 16 (cards, images), `--radius-xl` 24 (sheets, dialogs), `--radius-pill` 999 px
(search, chips, steppers). **Approved (FND-44).**

**Approved (FND-53):** the mockups draw the option selector's checkbox with a 6 px
corner, which has no token; the code uses `--radius-xs`, 4 px, rather than add a token for one
control.

## Elevation

| Token | Use |
| --- | --- |
| `--shadow-1` | Resting cards and stepper buttons |
| `--shadow-2` | Floating buttons over images or the map, the cart bar, banners, tablet dialogs |
| `--shadow-3` | Bottom sheets and the tracking panel, cast upward |

Flat by default: most cards use a 1 px `--color-border` outline instead of a shadow.
**Approved (FND-44).**

## Sizes and motion

| Token | Value | Use |
| --- | --- | --- |
| `--size-touch-target` | 48 px | Minimum height of anything tappable |
| `--size-bottom-nav` | 64 px | Phone bottom navigation |
| `--size-side-nav` | 240 px | Tablet and web side navigation |
| `--size-side-panel` | 380 px | Tablet order panel and tracking panel |
| `--size-content-max` | 1440 px | Web: the tablet layout is centred and capped |
| `--motion-duration-fast`, `-base` | 120, 200 ms | Presses; sheets and banners |
| `--motion-easing-standard` | `cubic-bezier(0.2, 0, 0, 1)` | All movement |

**Approved (FND-44).**

## Breakpoints and layout

Media queries cannot read custom properties, so these widths are written as numbers in the
stylesheets and kept in step with this table. **Approved (FND-44).**

| Range | Width | Layout |
| --- | --- | --- |
| Phone | below 600 px | One column, bottom navigation on the four top-level tabs only, bottom sheets, fixed cart and action bars |
| Tablet | 600 to 1439 px | Side navigation, two columns where useful (menu and order panel, map and status panel, form and summary), sheets become centred dialogs |
| Desktop and web | 1440 px and up | The tablet layout, capped at `--size-content-max` and centred ([FND-1]) |

The tablet mockups are drawn at 1366×1024 landscape rather than 1024×1366 portrait, because web
uses the tablet layout ([FND-1]) and is landscape, and landscape shows the side panels that most
distinguish tablet from phone. Portrait tablets use the same layout with a narrower main column.

## Prices, numbers and times

- **Approved (FND-44):** prices are whole lek written
  `1,200 ALL`: comma thousands separator for English text ([FND-10]), the ISO code the backend
  uses ([FND-11]), no decimals. Rejected: `1 200 L`, which is local but easy to misread in
  English text.
- **Approved (FND-44):** times use the 24-hour clock (`19:52`);
  ranges use an en dash (`25–35 min`); phone numbers show as `+355 6x xxx xxxx`.

## Icons and imagery

- **Approved (FND-44):** outline icons on a 24 px grid, 2 px stroke,
  round caps, drawn for this project; filled only for the rating star.
- **Approved (FND-44):** restaurant and dish images are 16:9 on cards
  and 1:1 on menu rows. Until real photos exist, flat illustrations on a soft tinted background
  stand in. Where real photos come from is Undecided.
- **Approved (FND-53):** the illustrations are SVG files in `public/illustrations/`, one
  per key, such as `pizza.svg`: 13 taken from the mockups and 6 drawn for the app in the same
  style. `<app-food-art>`, in `src/ui/system/components/food-art/`, shows one by its key, filling
  its box and cropping the sides in a square box; it is decorative, since the card or row that
  holds it names the food. Which key each category and dish uses is Restaurants'
  ([Restaurants](../modules/restaurants.md#key-business-rules)).
- **Approved (FND-53):** the read-only screens added two icons in the same style: Phone,
  for sign-in, and Cash, for paying in cash.

## Core components

Every component below is **Approved (FND-44)** and is shown in the
[component gallery](mockups/components.html). The Angular components are built in I02-E03 with
Angular CDK, as in DeliveriesSimulator, in `src/ui/system/components/`, and shown on sample data
at `/demo/components` ([UI](README.md#routes)). They are Implemented. The map is not one of
them: it is Maps' `<app-map-view>`, in `src/ui/maps/` ([Maps](../modules/maps.md)).

**Approved (FND-53):** the component gallery shows no map, since the gallery is Demo's
and Demo may not use Maps ([module map](../modules/README.md#dependency-graph)). The other
choices were a Demo ──> Maps edge, or moving the gallery to the shell; the user kept the gallery
without a map at the I02 stage gate.

**Approved (FND-53):** the SMS-code input is one field, with the browser's one-time-code
autofill, drawn as six boxes, one digit each, so a pasted or autofilled code fills every box at
once.

**Approved (FND-53)**, added for the read-only key screens of I02
([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)):

- **Switch.** An on-off switch, `button[appSwitch]` in `src/ui/system/components/switch/`: a
  native button with the switch role, a 52 × 32 px track with a 48 px hit area, green when on.
  The profile's notification settings use it; no mockup draws one.
- **Flow-page styles.** `src/ui/system/components/flow-page.css` holds what the flow screens
  opened over a section share, such as the cart and checkout: the top bar with back and a title,
  two columns from 600 px, cards, summary rows, list rows, notices, and the action bar fixed at
  the bottom on a phone.
- **Sheet media.** The bottom sheet has a `[sheetMedia]` slot above its heading, where the item
  sheet puts the dish's illustration.
- **Stepper at 1 in the cart.** The quantity stepper shows a trash icon in place of the minus
  when a tap there removes the line; the cart mockup draws a minus.

| Component | What it is | Notes |
| --- | --- | --- |
| Button | Primary (green), secondary (green tint), outline, danger outline, text, icon button | 48 px tall; disabled uses `--color-surface-sunken`; a price can sit at the right end |
| Text input | Outlined field with label, help and error text | 52 px; 2 px primary outline and soft ring on focus |
| Search field | Filled pill with a search icon | Home and the Search tab |
| Phone input | Fixed `+355` prefix segment and the national number | Albanian mobile numbers only ([FND-9], [FND-11]) |
| SMS-code input | Six separate boxes, one digit each, auto-advancing | The fake code arrives as an in-app banner ([FND-27]) |
| Chip and category tile | Pill filters; square illustrated category tiles with a label | Selected tile has a green ring |
| Badge and rating | Small pills: required, optional, accepted, declined; star and score | Star in `--color-rating` |
| Restaurant card | Image with time badge, name, rating, cuisine, delivery fee | Closed: greyed image, "Closed" badge, next opening time in `--color-accent-text` |
| Menu item row | Name, two-line description, price, square image with an add button | A green count badge shows how many are in the cart |
| Option selector | Option groups with radio (choose one) or checkbox (choose up to n) rows and the extra price | "Required" or "Optional" badge per group |
| Quantity stepper | Minus, value, plus in a pill | Minus disabled at 1 in the options sheet; at 1 in the cart it removes the line |
| Cart bar | Fixed green bar: item count, "View cart", subtotal | Phone only; tablet shows the order panel instead |
| Bottom sheet | Sheet from the bottom with a handle, scrolling body and fixed footer | Centred dialog at tablet width; a media slot above the heading |
| Order-status stepper | Segmented progress bar and a vertical list of steps | Done green with a check, current orange with a halo, upcoming grey ([FND-15]) |
| Chat bubble | Customer messages right in green; support messages left in grey; system pills centred | Support chat only ([FND-17]) |
| Notification banner | Card at the top with the app icon, source, time, title and text | Stands in for push notifications ([FND-27]); top right on tablet |
| Bottom navigation | Home, Search, Orders, Profile; active item in a green pill | Phone, top-level tabs only |
| Side navigation | Logo, the same four items, support chat at the bottom | Tablet and web |
| Synthetic map | Drawn street grid with blocks, parks, a river, a main road and a roundabout | Restaurant: white with green ring; customer: green pin; driver: orange with halo; remaining route solid green, travelled route dotted ([FND-25]). Shows its whole view fitted in its holder, with more map around where the holder's shape differs; street names move clear of the markers or are left out ([Maps](../modules/maps.md#key-business-rules)). Built as Maps' `<app-map-view>` in `src/ui/maps/`, not among the core components |

## Accessibility

**Approved (FND-44):** text meets WCAG 2.2 AA (see the contrast
checks); every tappable target is at least 48 px or has 48 px of hit area; focus is always
visible; state is never shown by colour alone (status steps also have a check, a dot or an
empty ring; closed restaurants also say "Closed"); input text is 16 px.

## Open questions

Everything this page proposed was approved at the I01 stage gate ([FND-42], [FND-44]). Still
open, and listed on the [open-decisions page](../governance/open-decisions.md):

- `ubigo-mark.svg` is the whole wordmark in the older colours, not a "u" mark. An app icon and a
  single-letter mark in the [FND-42] colours are still needed (O-4 found no app icon artwork).
- `ubigo-logo-white.svg` holds raster images; a true vector white logo would scale better.

[FND-1]: ../decisions/project-foundation.md#fnd-1--product-and-platforms
[FND-6]: ../decisions/project-foundation.md#fnd-6--reference-apps-for-the-customer-flow
[FND-9]: ../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method
[FND-10]: ../decisions/project-foundation.md#fnd-10--languages
[FND-11]: ../decisions/project-foundation.md#fnd-11--launch-market
[FND-12]: ../decisions/project-foundation.md#fnd-12--visual-design
[FND-13]: ../decisions/project-foundation.md#fnd-13--font
[FND-15]: ../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines
[FND-17]: ../decisions/project-foundation.md#fnd-17--contact-and-support
[FND-23]: ../decisions/project-foundation.md#fnd-23--visual-design-in-the-design-initiative
[FND-25]: ../decisions/project-foundation.md#fnd-25--maps
[FND-27]: ../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now
[FND-29]: ../decisions/project-foundation.md#fnd-29--theme
[FND-36]: ../decisions/project-foundation.md#fnd-36--key-screen-mockups-approved
[FND-41]: ../decisions/project-foundation.md#fnd-41--driver-not-courier
[FND-42]: ../decisions/project-foundation.md#fnd-42--brand-colours
[FND-44]: ../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate
[O-4]: ../decisions/project-foundation.md#o-4--brand-assets
