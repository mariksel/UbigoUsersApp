import type { List } from 'immutable';

import type { LocalProjection } from '../../domain/maps/local-projection';
import { PlotKind } from '../../domain/maps/plot-kind';
import type { Plot } from '../../domain/maps/plot';
import type { Street } from '../../domain/maps/street';
import { StreetKind } from '../../domain/maps/street-kind';
import type { StreetMap } from '../../domain/maps/street-map';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { IDrawingPoint, IViewBox } from './drawing';
import { toDrawing } from './drawing';
import type { IMapContent } from './map-content';

/** Drawing units around what the map shows, so markers are not cut at its edges. */
const PADDING = 90;
/** The smallest part of the map in view, a phone's map in the mockups. */
const MIN_WIDTH = 390;
const MIN_HEIGHT = 440;
/** How far outside the drawn area plots and streets are still drawn. */
const MARGIN = 40;
/**
 * The most an element showing the map is wider than tall, or taller than wide. The view is shown
 * whole in its element, so the map is drawn far enough around it to fill an element of any shape
 * up to this.
 */
const MAX_ASPECT = 3;
/** The width of the land between two halves of a block. */
const DIVIDER = 3;
/** Where a main road's name sits: off its line, and in from the view's edge. */
const LABEL_OFFSET = 24;
const LABEL_INSET = 30;
const VERTICAL_LABEL_OFFSET = 14;
const VERTICAL_LABEL_AT = 0.55;
const RIVER_LABEL_OFFSET = 4;
const QUARTER_TURN = 90;
/**
 * A label's size in drawing units, for its 11 px Poppins text (`--font-size-2xs`): the font's
 * reach above and below the line, and a letter's width, a little more than its average, so the
 * room a label takes is never too small.
 */
const LABEL_ASCENT = 12;
const LABEL_DESCENT = 4;
const LETTER_WIDTH = 6.8;
/** How far a label moves along its street at each try to clear the markers. */
const LABEL_STEP = 10;
/** How many ways blocks are split, picked by their place in the list. */
const BLOCK_PATTERNS = 4;

/** The edges of a part of the drawing. */
interface IBounds {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
}

/**
 * How far each marker reaches from its point, as the template draws it, with a little room
 * around: the restaurant's ring and shadow, the address's pin and shadow, and the driver's halo.
 */
const RESTAURANT_REACH: IBounds = { left: -24, top: -24, right: 24, bottom: 26 };
const HOME_REACH: IBounds = { left: -20, top: -22, right: 20, bottom: 33 };
const DRIVER_REACH: IBounds = { left: -34, top: -34, right: 34, bottom: 34 };

/** A rectangle of the drawing: a block, a park, or the land splitting a block. */
export interface ISceneRect {
    readonly id: string;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/** A plot of the drawing. */
export interface IScenePlot extends ISceneRect {
    /** Whether it is a park, drawn green, rather than a block. */
    readonly isPark: boolean;
}

/** A name written on the map. */
export interface ISceneLabel {
    readonly id: string;
    readonly text: string;
    readonly at: IDrawingPoint;
    /** Turned clockwise, in degrees: 90 for a street running down. */
    readonly angle: number;
}

/**
 * What the synthetic map draws (FND-25), worked out from the city's street map and what the view
 * shows, in drawing units: as in the mockups, blocks with the land splitting them, parks, rivers,
 * side streets, main roads and roundabouts, the main roads' names, the route, and the markers.
 */
export interface ISyntheticScene {
    /** What must show: everything on the map, with padding. The element shows it whole. */
    readonly viewBox: IViewBox;
    /**
     * The part of the map drawn: the view and more around it, which shows where the element's
     * shape differs from the view's.
     */
    readonly drawnArea: IViewBox;
    readonly plots: readonly IScenePlot[];
    readonly dividers: readonly ISceneRect[];
    /** SVG path data, one for each river. */
    readonly waters: readonly string[];
    /** SVG path data of every side street in view. */
    readonly streets: string;
    /** SVG path data of every main road in view. */
    readonly mainRoads: string;
    readonly roundabouts: readonly IDrawingPoint[];
    readonly labels: readonly ISceneLabel[];
    /** The part of the route ridden, drawn dotted; empty for none. */
    readonly travelledRoute: string;
    /** The part of the route to go, drawn solid green; empty for none. */
    readonly remainingRoute: string;
    readonly restaurant: IDrawingPoint | null;
    readonly home: IDrawingPoint | null;
    readonly driver: IDrawingPoint | null;
}

/** Drawing coordinates are kept to a tenth of a unit. */
const TENTHS = 10;

const rounded = (value: number): number => Math.round(value * TENTHS) / TENTHS;

/** SVG path data through drawing points. */
function pathThrough(points: readonly IDrawingPoint[]): string {
    return points
        .map((point, index) => `${index === 0 ? 'M' : 'L'}${rounded(point.x)} ${rounded(point.y)}`)
        .join('');
}

/** The view: everything shown, with padding, and no smaller than a phone's map, centred. */
function viewBoxAround(points: readonly IDrawingPoint[]): IViewBox {
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const left = Math.min(...xs) - PADDING;
    const top = Math.min(...ys) - PADDING;
    const right = Math.max(...xs) + PADDING;
    const bottom = Math.max(...ys) + PADDING;
    const width = Math.max(right - left, MIN_WIDTH);
    const height = Math.max(bottom - top, MIN_HEIGHT);
    return {
        x: rounded((left + right - width) / 2),
        y: rounded((top + bottom - height) / 2),
        width: rounded(width),
        height: rounded(height),
    };
}

/** The view, made wide and tall enough to fill an element of any shape it is shown in. */
function drawnAround(view: IViewBox): IViewBox {
    const width = Math.max(view.width, view.height * MAX_ASPECT);
    const height = Math.max(view.height, view.width * MAX_ASPECT);
    return {
        x: rounded(view.x - (width - view.width) / 2),
        y: rounded(view.y - (height - view.height) / 2),
        width: rounded(width),
        height: rounded(height),
    };
}

const isOverlapping = (rect: ISceneRect, view: IViewBox): boolean =>
    rect.x < view.x + view.width + MARGIN &&
    rect.x + rect.width > view.x - MARGIN &&
    rect.y < view.y + view.height + MARGIN &&
    rect.y + rect.height > view.y - MARGIN;

function plotRect(projection: LocalProjection, plot: Plot, index: number): IScenePlot {
    const northWest = toDrawing(projection, plot.northWest);
    const southEast = toDrawing(projection, plot.southEast);
    return {
        id: `plot-${index}`,
        x: rounded(northWest.x),
        y: rounded(northWest.y),
        width: rounded(southEast.x - northWest.x),
        height: rounded(southEast.y - northWest.y),
        isPark: plot.kind === PlotKind.Park,
    };
}

/** The land splitting a block in two, or in four, or not at all, by its place in the list. */
function dividersOf(plot: IScenePlot, index: number): readonly ISceneRect[] {
    const pattern = index % BLOCK_PATTERNS;
    const across: ISceneRect = {
        id: `${plot.id}-across`,
        x: plot.x,
        y: rounded(plot.y + (plot.height - DIVIDER) / 2),
        width: plot.width,
        height: DIVIDER,
    };
    const down: ISceneRect = {
        id: `${plot.id}-down`,
        x: rounded(plot.x + (plot.width - DIVIDER) / 2),
        y: plot.y,
        width: DIVIDER,
        height: plot.height,
    };
    const patterns: readonly (readonly ISceneRect[])[] = [[down], [across], [down, across], []];
    return plot.isPark ? [] : (patterns[pattern] ?? []);
}

function streetLine(projection: LocalProjection, street: Street): readonly IDrawingPoint[] {
    const start = toDrawing(projection, street.start);
    const end = toDrawing(projection, street.end);
    return [start, end];
}

function isLineInView(line: readonly IDrawingPoint[], view: IViewBox): boolean {
    const xs = line.map((point) => point.x);
    const ys = line.map((point) => point.y);
    const box: ISceneRect = {
        id: 'line',
        x: Math.min(...xs),
        y: Math.min(...ys),
        width: Math.max(...xs) - Math.min(...xs),
        height: Math.max(...ys) - Math.min(...ys),
    };
    return isOverlapping(box, view);
}

/** The path data of the streets of a kind in view. */
function streetsPath(
    projection: LocalProjection,
    streets: List<Street>,
    kind: StreetKind,
    view: IViewBox,
): string {
    return streets
        .filter((street) => street.kind === kind)
        .map((street) => streetLine(projection, street))
        .filter((line) => isLineInView(line, view))
        .map(pathThrough)
        .join('');
}

const boundsAround = (point: IDrawingPoint, reach: IBounds): IBounds => ({
    left: point.x + reach.left,
    top: point.y + reach.top,
    right: point.x + reach.right,
    bottom: point.y + reach.bottom,
});

/** What the markers cover: the restaurant, the address and the driver, each when shown. */
function markerBounds(
    restaurant: IDrawingPoint | null,
    home: IDrawingPoint | null,
    driver: IDrawingPoint | null,
): readonly IBounds[] {
    const markers: readonly [IDrawingPoint | null, IBounds][] = [
        [restaurant, RESTAURANT_REACH],
        [home, HOME_REACH],
        [driver, DRIVER_REACH],
    ];
    return markers.flatMap(([point, reach]) =>
        point === null ? [] : [boundsAround(point, reach)],
    );
}

/** Whether a part of the drawing is clear of every marker. */
const isClearOf = (bounds: IBounds, markers: readonly IBounds[]): boolean =>
    markers.every(
        (marker) =>
            bounds.right <= marker.left ||
            bounds.left >= marker.right ||
            bounds.bottom <= marker.top ||
            bounds.top >= marker.bottom,
    );

const labelLength = (text: string): number => text.length * LETTER_WIDTH;

/** What a label written across covers, from the start of its line. */
const acrossBounds = (at: IDrawingPoint, length: number): IBounds => ({
    left: at.x,
    top: at.y - LABEL_ASCENT,
    right: at.x + length,
    bottom: at.y + LABEL_DESCENT,
});

/** What a label turned to run down covers: its letters' tops face right. */
const downBounds = (at: IDrawingPoint, length: number): IBounds => ({
    left: at.x - LABEL_DESCENT,
    top: at.y,
    right: at.x + LABEL_ASCENT,
    bottom: at.y + length,
});

/** Where along a road its name may start: inside the view, on the road, with room for the name. */
function stretchFor(
    viewStart: number,
    viewLength: number,
    roadEnds: readonly [number, number],
    length: number,
): { readonly from: number; readonly to: number } {
    const roadStart = Math.min(...roadEnds);
    const roadEnd = Math.max(...roadEnds);
    const from = Math.max(viewStart + LABEL_INSET, roadStart);
    const last = Math.min(viewStart + viewLength - LABEL_INSET, roadEnd);
    return { from, to: last - length };
}

/** The places from one point to another a step apart, the nearest to the preferred one first. */
function placesBetween(from: number, to: number, preferred: number): readonly number[] {
    if (to < from) {
        return [];
    }
    const count = Math.floor((to - from) / LABEL_STEP) + 1;
    const notBefore = Math.max(preferred, from);
    const best = Math.min(notBefore, to);
    const steps = Array.from({ length: count }, (_, index) => from + index * LABEL_STEP);
    return [best, ...steps].toSorted(
        (first, second) => Math.abs(first - best) - Math.abs(second - best),
    );
}

/** A name written at a point, kept to a tenth of a unit, turned by an angle. */
const labelOf = (text: string, at: IDrawingPoint, angle: number): ISceneLabel => ({
    id: text,
    text,
    at: { x: rounded(at.x), y: rounded(at.y) },
    angle,
});

/**
 * A main road's name, written along it inside the view: below a road running across, starting
 * near the view's left edge, and beside a road running down, a little below the view's middle.
 * When a marker is in the way, the name moves along the road to the nearest clear place; with
 * none, it is left out, so a name never hides under a marker.
 */
function mainRoadLabel(
    projection: LocalProjection,
    street: Street,
    view: IViewBox,
    markers: readonly IBounds[],
): ISceneLabel | undefined {
    const [start, end] = streetLine(projection, street);
    if (start === undefined || end === undefined || !isLineInView([start, end], view)) {
        return undefined;
    }
    const length = labelLength(street.name);
    if (start.y === end.y) {
        const y = start.y + LABEL_OFFSET;
        const { from, to } = stretchFor(view.x, view.width, [start.x, end.x], length);
        const x = placesBetween(from, to, from).find((place) => {
            const bounds = acrossBounds({ x: place, y }, length);
            return isClearOf(bounds, markers);
        });
        return x === undefined ? undefined : labelOf(street.name, { x, y }, 0);
    }
    if (start.x === end.x) {
        const x = start.x + VERTICAL_LABEL_OFFSET;
        const { from, to } = stretchFor(view.y, view.height, [start.y, end.y], length);
        const preferred = view.y + view.height * VERTICAL_LABEL_AT;
        const y = placesBetween(from, to, preferred).find((place) => {
            const bounds = downBounds({ x, y: place }, length);
            return isClearOf(bounds, markers);
        });
        return y === undefined ? undefined : labelOf(street.name, { x, y }, QUARTER_TURN);
    }
    return undefined;
}

/** A river's name, written on it near the view's left edge, and left out under a marker. */
function riverLabel(
    name: string,
    course: readonly IDrawingPoint[],
    view: IViewBox,
    markers: readonly IBounds[],
): ISceneLabel | undefined {
    const first = course.find((point) => point.x >= view.x + LABEL_INSET);
    if (first === undefined || first.y < view.y || first.y > view.y + view.height) {
        return undefined;
    }
    const at = { x: first.x, y: first.y + RIVER_LABEL_OFFSET };
    const length = labelLength(name);
    const bounds = acrossBounds(at, length);
    return isClearOf(bounds, markers) ? labelOf(name, at, 0) : undefined;
}

function markerAt(projection: LocalProjection, position: GeoPoint | null): IDrawingPoint | null {
    return position === null ? null : toDrawing(projection, position);
}

/** The route ridden and to go, as path data. */
function routePaths(
    projection: LocalProjection,
    content: IMapContent,
): { readonly travelled: string; readonly remaining: string } {
    if (content.route === null) {
        return { travelled: '', remaining: '' };
    }
    const { travelled, remaining } = content.route.split(content.travelled);
    const draw = (points: List<GeoPoint>): string => {
        const drawn = points.map((point) => toDrawing(projection, point)).toArray();
        return drawn.length < 2 ? '' : pathThrough(drawn);
    };
    return { travelled: draw(travelled), remaining: draw(remaining) };
}

/** What the synthetic map draws of a city's map for what a view shows. */
export function sceneOf(map: StreetMap, content: IMapContent): ISyntheticScene {
    const projection = map.projection();
    const route = content.route?.points.toArray() ?? [];
    const shown = [content.restaurant, content.home, content.driver]
        .filter((position) => position !== null)
        .concat(route);
    const focus = shown.length === 0 ? [content.focus] : shown;
    const drawn = focus.map((position) => toDrawing(projection, position));
    const viewBox = viewBoxAround(drawn);
    const drawnArea = drawnAround(viewBox);
    const plots = map.plots
        .toArray()
        .map((plot, index) => plotRect(projection, plot, index))
        .filter((plot) => isOverlapping(plot, drawnArea));
    const waters = map.waters.toArray().map((water) => ({
        name: water.name,
        course: water.course.toArray().map((point) => toDrawing(projection, point)),
    }));
    const restaurant = markerAt(projection, content.restaurant);
    const home = markerAt(projection, content.home);
    const driver = markerAt(projection, content.driver);
    const markers = markerBounds(restaurant, home, driver);
    const labels = [
        ...map.streets
            .toArray()
            .filter((street) => street.kind === StreetKind.Main)
            .map((street) => mainRoadLabel(projection, street, viewBox, markers)),
        ...waters.map((water) => riverLabel(water.name, water.course, viewBox, markers)),
    ].filter((label) => label !== undefined);
    const { travelled, remaining } = routePaths(projection, content);
    return {
        viewBox,
        drawnArea,
        plots,
        dividers: plots.flatMap(dividersOf),
        waters: waters.map((water) => pathThrough(water.course)),
        streets: streetsPath(projection, map.streets, StreetKind.Side, drawnArea),
        mainRoads: streetsPath(projection, map.streets, StreetKind.Main, drawnArea),
        roundabouts: map.roundabouts.toArray().map((point) => toDrawing(projection, point)),
        labels,
        travelledRoute: travelled,
        remainingRoute: remaining,
        restaurant,
        home,
        driver,
    };
}

/** A view box as SVG's `viewBox` attribute takes it. */
export const viewBoxAttribute = (box: IViewBox): string =>
    `${box.x} ${box.y} ${box.width} ${box.height}`;

/** A point as an SVG move: `translate(165 52)`. */
export const translate = (point: IDrawingPoint): string =>
    `translate(${rounded(point.x)} ${rounded(point.y)})`;

/** A label's turn about its point: `rotate(90 509 125)`. */
export const labelTransform = (label: ISceneLabel): string =>
    `rotate(${label.angle} ${rounded(label.at.x)} ${rounded(label.at.y)})`;
