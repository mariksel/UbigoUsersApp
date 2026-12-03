import { List, Range } from 'immutable';

import { LocalProjection } from '../../domain/maps/local-projection';
import { MapPoint } from '../../domain/maps/map-point';
import { Plot } from '../../domain/maps/plot';
import { PlotKind } from '../../domain/maps/plot-kind';
import { Street } from '../../domain/maps/street';
import { StreetKind } from '../../domain/maps/street-kind';
import { StreetMap } from '../../domain/maps/street-map';
import { Water } from '../../domain/maps/water';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import { required } from '../../domain/system/validation/required';
import type { ICityPlan, IDiagonalPlan, IGridCell, IRiverPlan } from './city-plans';
import { COLUMN_SPACING_METRES, ROW_SPACING_METRES } from './city-plans';

/** Metres from a street's middle to the plots beside it: half the gap between two plots. */
const PLOT_INSET_METRES = 15;
/** How far the river waves to each side of its line, and how far along one wave runs. */
const RIVER_WAVE_METRES = 20;
const RIVER_WAVELENGTH_METRES = 800;
const RIVER_STEP_METRES = 100;
/** One plot in so many becomes a park, chosen by its place in the grid. */
const PARK_EVERY = 17;
const PARK_COLUMN_FACTOR = 7;
const PARK_ROW_FACTOR = 13;

/** The plan's grid edges, in metres from its centre: half its width and half its height. */
function halfSize(plan: ICityPlan): { readonly east: number; readonly south: number } {
    return {
        east: plan.columns * COLUMN_SPACING_METRES,
        south: plan.rows * ROW_SPACING_METRES,
    };
}

/** The indexes of the side streets on each side of the main one, outward from it. */
const sideIndexes = (count: number): List<number> =>
    Range(-count, count + 1)
        .filter((index) => index !== 0)
        .toList();

/** A side street's name: the plan's names in turn, from west to east or north to south. */
function sideName(names: readonly string[], count: number, index: number): string {
    const position = index < 0 ? index + count : index + count - 1;
    return required(names[position % names.length], 'a side street name');
}

function streetBetween(
    projection: LocalProjection,
    name: string,
    kind: StreetKind,
    from: MapPoint,
    to: MapPoint,
): Street {
    const start = projection.toGeoPoint(from);
    const end = projection.toGeoPoint(to);
    return Street.create({ name, kind, start, end });
}

/** A slanting main road, from the edge of the grid in to the central crossing. */
function diagonalOf(projection: LocalProjection, diagonal: IDiagonalPlan): Street {
    const from = MapPoint.at(diagonal.endEastMetres, diagonal.endSouthMetres);
    const to = MapPoint.at(0, 0);
    return streetBetween(projection, diagonal.name, StreetKind.Main, from, to);
}

/** The grid's streets: the main roads first, then the side streets. */
function streetsOf(plan: ICityPlan, projection: LocalProjection): List<Street> {
    const { east, south } = halfSize(plan);
    const northSouth = (x: number, name: string, kind: StreetKind): Street => {
        const from = MapPoint.at(x, -south);
        const to = MapPoint.at(x, south);
        return streetBetween(projection, name, kind, from, to);
    };
    const eastWest = (y: number, name: string, kind: StreetKind): Street => {
        const from = MapPoint.at(-east, y);
        const to = MapPoint.at(east, y);
        return streetBetween(projection, name, kind, from, to);
    };
    const mainNorthSouth = northSouth(0, plan.mainNorthSouth, StreetKind.Main);
    const mainEastWest = eastWest(0, plan.mainEastWest, StreetKind.Main);
    const mains = List.of(mainNorthSouth, mainEastWest);
    const diagonal = plan.diagonal === null ? undefined : diagonalOf(projection, plan.diagonal);
    const withDiagonal = diagonal === undefined ? mains : mains.push(diagonal);
    const columns = sideIndexes(plan.columns).map((index) => {
        const name = sideName(plan.northSouthNames, plan.columns, index);
        return northSouth(index * COLUMN_SPACING_METRES, name, StreetKind.Side);
    });
    const rows = sideIndexes(plan.rows).map((index) => {
        const name = sideName(plan.eastWestNames, plan.rows, index);
        return eastWest(index * ROW_SPACING_METRES, name, StreetKind.Side);
    });
    return withDiagonal.concat(columns, rows);
}

/** Whether a plot is a park: one the plan names, or one in so many picked by its place. */
function isPark(plan: ICityPlan, cell: IGridCell): boolean {
    const isNamed = plan.parks.some(
        (park) => park.column === cell.column && park.row === cell.row,
    );
    const pick = Math.abs(cell.column * PARK_COLUMN_FACTOR + cell.row * PARK_ROW_FACTOR);
    return isNamed || pick % PARK_EVERY === 0;
}

function plotOf(plan: ICityPlan, projection: LocalProjection, cell: IGridCell): Plot {
    const west = cell.column * COLUMN_SPACING_METRES + PLOT_INSET_METRES;
    const north = cell.row * ROW_SPACING_METRES + PLOT_INSET_METRES;
    const eastEdge = (cell.column + 1) * COLUMN_SPACING_METRES - PLOT_INSET_METRES;
    const southEdge = (cell.row + 1) * ROW_SPACING_METRES - PLOT_INSET_METRES;
    const northWestPoint = MapPoint.at(west, north);
    const southEastPoint = MapPoint.at(eastEdge, southEdge);
    const kind = isPark(plan, cell) ? PlotKind.Park : PlotKind.Block;
    const northWest = projection.toGeoPoint(northWestPoint);
    const southEast = projection.toGeoPoint(southEastPoint);
    return Plot.create({ kind, northWest, southEast });
}

/** The plots between the streets, row by row from the north-west. */
function plotsOf(plan: ICityPlan, projection: LocalProjection): List<Plot> {
    return Range(-plan.rows, plan.rows)
        .flatMap((row) =>
            Range(-plan.columns, plan.columns).map((column) =>
                plotOf(plan, projection, { column, row }),
            ),
        )
        .toList();
}

/** The river's course: a gentle wave across the whole grid, from west to east. */
function riverOf(plan: ICityPlan, projection: LocalProjection, river: IRiverPlan): Water {
    const { east } = halfSize(plan);
    const course = Range(-east, east + 1, RIVER_STEP_METRES)
        .map((x) => {
            const wave = Math.sin((x * 2 * Math.PI) / RIVER_WAVELENGTH_METRES);
            const point = MapPoint.at(x, river.southMetres + RIVER_WAVE_METRES * wave);
            return projection.toGeoPoint(point);
        })
        .toList();
    return Water.create({ name: river.name, course });
}

/** The map's corner, in metres from the centre. */
function corner(plan: ICityPlan, projection: LocalProjection, sign: number): GeoPoint {
    const { east, south } = halfSize(plan);
    const point = MapPoint.at(sign * east, sign * south);
    return projection.toGeoPoint(point);
}

/**
 * A city's synthetic map (FND-25): a grid of straight streets about its centre, the plots between
 * them, a park here and there, and its river. It is worked out from the plan alone, so it is the
 * same every time.
 */
export function syntheticMapOf(plan: ICityPlan): StreetMap {
    const projection = LocalProjection.create({ origin: plan.centre });
    const river = plan.river === null ? undefined : riverOf(plan, projection, plan.river);
    const waters = river === undefined ? List<Water>() : List.of(river);
    return StreetMap.create({
        city: plan.city,
        centre: plan.centre,
        northWest: corner(plan, projection, -1),
        southEast: corner(plan, projection, 1),
        streets: streetsOf(plan, projection),
        plots: plotsOf(plan, projection),
        waters,
        roundabouts: List.of(plan.centre),
    });
}

/** Whether a position is inside a city's synthetic map, without drawing the whole map. */
export function isInCity(plan: ICityPlan, position: GeoPoint): boolean {
    const projection = LocalProjection.create({ origin: plan.centre });
    const point = projection.toMapPoint(position);
    const { east, south } = halfSize(plan);
    return Math.abs(point.x) <= east && Math.abs(point.y) <= south;
}
