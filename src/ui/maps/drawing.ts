import type { LocalProjection } from '../../domain/maps/local-projection';
import { MapPoint } from '../../domain/maps/map-point';
import type { GeoPoint } from '../../domain/system/places/geo-point';

/**
 * Drawing units for each metre on the ground: blocks of 200 by 170 metres come out 130 by 110
 * units, as in the mockups, where a unit is a CSS pixel at the phone size.
 */
export const UNITS_PER_METRE = 0.65;

/** A point on the drawing, in its units: x to the right, y down. */
export interface IDrawingPoint {
    readonly x: number;
    readonly y: number;
}

/** The part of the drawing in view: its top-left corner and size, in drawing units. */
export interface IViewBox {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/** Where a position falls on the drawing of a map laid flat by a projection. */
export function toDrawing(projection: LocalProjection, position: GeoPoint): IDrawingPoint {
    const point = projection.toMapPoint(position);
    return { x: point.x * UNITS_PER_METRE, y: point.y * UNITS_PER_METRE };
}

/** The position at a point of the drawing. */
export function fromDrawing(projection: LocalProjection, point: IDrawingPoint): GeoPoint {
    const onPlane = MapPoint.at(point.x / UNITS_PER_METRE, point.y / UNITS_PER_METRE);
    return projection.toGeoPoint(onPlane);
}

/**
 * The point of the drawing under a point of the screen, for a view box shown in an element of a
 * size as SVG's `xMidYMid meet` does: scaled to fit the element whole, centred, with more of the
 * drawing around it where the shapes differ. The screen point is in CSS pixels from the element's
 * top-left corner.
 */
export function drawingPointAt(
    viewBox: IViewBox,
    elementWidth: number,
    elementHeight: number,
    screen: IDrawingPoint,
): IDrawingPoint {
    const scale = Math.min(elementWidth / viewBox.width, elementHeight / viewBox.height);
    const left = (elementWidth - viewBox.width * scale) / 2;
    const top = (elementHeight - viewBox.height * scale) / 2;
    return {
        x: viewBox.x + (screen.x - left) / scale,
        y: viewBox.y + (screen.y - top) / scale,
    };
}

/** The point of the screen, from the element's top-left corner, where a drawing point shows. */
export function screenPointOf(
    viewBox: IViewBox,
    elementWidth: number,
    elementHeight: number,
    point: IDrawingPoint,
): IDrawingPoint {
    const scale = Math.min(elementWidth / viewBox.width, elementHeight / viewBox.height);
    const left = (elementWidth - viewBox.width * scale) / 2;
    const top = (elementHeight - viewBox.height * scale) / 2;
    return {
        x: left + (point.x - viewBox.x) * scale,
        y: top + (point.y - viewBox.y) * scale,
    };
}
