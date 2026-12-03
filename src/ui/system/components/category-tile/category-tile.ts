import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * A square illustrated category tile with its label, which says whether it is the category
 * chosen; the chosen tile has a green ring. The illustration is the tile's content.
 */
@Component({
    selector: 'app-category-tile',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './category-tile.html',
    styleUrl: './category-tile.css',
})
export class CategoryTile {
    readonly label = input.required<string>();
    readonly isSelected = input(false);
    readonly chosen = output();
}
