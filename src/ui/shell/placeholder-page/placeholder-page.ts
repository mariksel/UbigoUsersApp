import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A screen not built yet: its title, and anything the screen puts under it, until its feature
 * comes in I03.
 */
@Component({
    selector: 'app-placeholder-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<h1 class="title">{{ heading() }}</h1><ng-content />',
    styleUrl: './placeholder-page.css',
})
export class PlaceholderPage {
    readonly heading = input.required<string>();
}
