import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Where the flat food illustrations are served from, one SVG file per key. */
const ART_FOLDER = '/illustrations';

/** The file that draws an illustration, by its key: `/illustrations/pizza.svg`. */
export const foodArtSource = (art: string): string => `${ART_FOLDER}/${art}.svg`;

/**
 * A flat food illustration on its soft tinted background, standing in for a photo until real
 * photos exist (design system, "Icons and imagery"). It is decorative: the card or row that holds
 * it names the food. It fills its box, centred; a square box crops its sides, as the mockups'
 * tiles and menu rows do.
 */
@Component({
    selector: 'app-food-art',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<img alt="" [src]="source()" />',
    styleUrl: './food-art.css',
    host: { '[class.is-cropped]': 'isCropped()', 'aria-hidden': 'true' },
})
export class FoodArt {
    protected readonly source = computed((): string => {
        const art = this.art();
        return foodArtSource(art);
    });
    /** The illustration's key, such as `pizza`. */
    readonly art = input.required<string>();
    /** Crops the sides to fill a square box rather than showing the whole 4:3 picture. */
    readonly isCropped = input(false);
}
