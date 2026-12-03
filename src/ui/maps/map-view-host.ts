import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    inject,
    input,
    inputBinding,
    output,
    outputBinding,
    viewChild,
    ViewContainerRef,
} from '@angular/core';

import type { GeoPoint } from '../../domain/system/places/geo-point';
import { TEXT } from '../system/text/text';
import type { IMapContent } from './map-content';
import { MapViewKind } from './map-view';

/**
 * Where a feature shows a map: `<app-map-view>` draws it with the map view component the
 * composition root binds, the synthetic map now (FND-25), so a provider's map replaces it in I05
 * without the features changing (docs/design/modules/maps.md).
 */
@Component({
    selector: 'app-map-view',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<ng-container #view />',
    // A one-cell grid, so the map view it creates fills it: the view is created at run time, so it
    // has none of this component's style scoping, and a `:host > *` rule would not reach it.
    styles: ':host { display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); }',
})
export class MapViewHost {
    private readonly kind = inject(MapViewKind);
    private readonly view = viewChild.required('view', { read: ViewContainerRef });
    readonly content = input.required<IMapContent>();
    readonly label = input<string>(TEXT.map.label);
    readonly isPickable = input(false);
    readonly picked = output<GeoPoint>();

    constructor() {
        afterNextRender(() => {
            const container = this.view();
            container.createComponent(this.kind.component, {
                bindings: [
                    inputBinding('content', this.content),
                    inputBinding('label', this.label),
                    inputBinding('isPickable', this.isPickable),
                    outputBinding<GeoPoint>('picked', (position) => {
                        this.picked.emit(position);
                    }),
                ],
            });
        });
    }
}
