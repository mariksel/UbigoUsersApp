import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    output,
    resource,
} from '@angular/core';

import { MapProvider } from '../../application-core/maps/map-provider';
import type { StreetMap } from '../../domain/maps/street-map';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import { TEXT } from '../system/text/text';
import { drawingPointAt, fromDrawing } from './drawing';
import type { IMapContent } from './map-content';
import { MapView } from './map-view';
import type { ISyntheticScene } from './synthetic-scene';
import { labelTransform, sceneOf, translate, viewBoxAttribute } from './synthetic-scene';

/** Drawing units the land reaches past the drawn area on every side, so no edge shows. */
const BLEED = 20;

/**
 * The synthetic map (FND-25), drawn in SVG as in the mockups: the city's street grid from the
 * `MapProvider`, with blocks, parks, the river, main roads and the roundabout, the route solid
 * green ahead and dotted behind, the restaurant white with a green ring, the delivery address a
 * green pin, and the driver orange with a halo. It fills its holder, which sets its size, and fits
 * everything it shows inside it, whatever the holder's shape, with more map around. It is
 * the one drawing surface allowed to read its own element, to turn a tap into a position.
 */
@Component({
    selector: 'app-synthetic-map-view',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './synthetic-map-view.html',
    styleUrl: './synthetic-map-view.css',
})
export class SyntheticMapView extends MapView {
    private readonly maps = inject(MapProvider);
    private readonly focus = computed(() => this.content().focus, {
        equal: (first, second) => first.equals(second),
    });
    private readonly streetMap = resource({
        params: () => this.focus(),
        loader: ({ params }) => this.maps.streetsAround(params),
    });
    private readonly loadedMap = computed((): StreetMap | null => {
        const loaded = this.streetMap.hasValue() ? this.streetMap.value() : undefined;
        return loaded?.isOk === true ? loaded.value : null;
    });
    protected readonly bleed = BLEED;
    protected readonly text = TEXT.map;
    protected readonly viewBoxAttribute = viewBoxAttribute;
    protected readonly translate = translate;
    protected readonly labelTransform = labelTransform;
    protected readonly scene = computed((): ISyntheticScene | null => {
        const map = this.loadedMap();
        const content = this.content();
        return map === null ? null : sceneOf(map, content);
    });
    readonly content = input.required<IMapContent>();
    readonly label = input<string>(TEXT.map.label);
    readonly isPickable = input(false);
    readonly picked = output<GeoPoint>();

    /** Picks the position under a tap, when the map is pickable. */
    protected pickAt(event: MouseEvent): void {
        const map = this.loadedMap();
        const scene = this.scene();
        const target = event.currentTarget;
        if (!this.isPickable() || map === null || scene === null || !(target instanceof Element)) {
            return;
        }
        const box = target.getBoundingClientRect();
        const screen = { x: event.clientX - box.left, y: event.clientY - box.top };
        const point = drawingPointAt(scene.viewBox, box.width, box.height, screen);
        const projection = map.projection();
        const position = fromDrawing(projection, point);
        this.picked.emit(position);
    }

    /** Picks the position at the map's focus, as a key press on the pickable map does. */
    protected pickFocus(): void {
        const focus = this.focus();
        if (this.isPickable()) {
            this.picked.emit(focus);
        }
    }
}
