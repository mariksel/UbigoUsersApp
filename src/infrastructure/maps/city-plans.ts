import { City } from '../../domain/system/albania/city';
import { GeoPoint } from '../../domain/system/places/geo-point';

/** A plot of the grid: the column of streets west of it and the row of streets north of it. */
export interface IGridCell {
    /** The street to its west, counted east from the main north-south road, west below 0. */
    readonly column: number;
    /** The street to its north, counted south from the main east-west road, north below 0. */
    readonly row: number;
}

/** A river across the whole grid, east to west, waving about a line. */
export interface IRiverPlan {
    /** Its name, written along it. */
    readonly name: string;
    /** Metres south of the main east-west road its course waves about. */
    readonly southMetres: number;
}

/** A main road from the central crossing out to the edge of the grid, at a slant. */
export interface IDiagonalPlan {
    /** Its name. */
    readonly name: string;
    /** Where it ends, in metres east and south of the central crossing: the grid's edge. */
    readonly endEastMetres: number;
    /** Where it ends, in metres south of the central crossing. */
    readonly endSouthMetres: number;
}

/**
 * How a city's synthetic map is laid out (FND-25): a grid of streets about the crossing of its
 * two main roads, on the city's real position, the same every time it is drawn.
 */
export interface ICityPlan {
    /** The city. */
    readonly city: City;
    /** Where its two main roads cross: the grid's origin. */
    readonly centre: GeoPoint;
    /** How many north-south streets lie on each side of the main one. */
    readonly columns: number;
    /** How many east-west streets lie on each side of the main one. */
    readonly rows: number;
    /** The main north-south road. */
    readonly mainNorthSouth: string;
    /** The main east-west road. */
    readonly mainEastWest: string;
    /** The north-south side streets' names, taken in turn from west to east. */
    readonly northSouthNames: readonly string[];
    /** The east-west side streets' names, taken in turn from north to south. */
    readonly eastWestNames: readonly string[];
    /** The plots that are parks besides those a city's grid picks itself. */
    readonly parks: readonly IGridCell[];
    /** Its river, if the map shows one. */
    readonly river: IRiverPlan | null;
    /** A slanting main road, if the map shows one. */
    readonly diagonal: IDiagonalPlan | null;
}

/** A position as plain degrees, as the plans give them. */
interface IDegrees {
    readonly latitude: number;
    readonly longitude: number;
}

const positionOf = ({ latitude, longitude }: IDegrees): GeoPoint =>
    GeoPoint.at(latitude, longitude);

/** Metres between two north-south streets. */
export const COLUMN_SPACING_METRES = 200;
/** Metres between two east-west streets. */
export const ROW_SPACING_METRES = 170;

const TIRANA_COLUMNS = 10;
const TIRANA_ROWS = 12;
const TOWN_COLUMNS = 8;
const TOWN_ROWS = 8;
const LANA_SOUTH_METRES = 595;
const DURRESIT_EAST_METRES = -2000;
const DURRESIT_SOUTH_METRES = -1200;

/** Real Tirana street names for its north-south side streets, from west to east (FND-48). */
const TIRANA_NORTH_SOUTH_NAMES: readonly string[] = Object.freeze([
    'Rruga Ibrahim Rugova',
    'Rruga Mine Peza',
    'Rruga Pjetër Bogdani',
    'Rruga Sami Frashëri',
    'Rruga Abdyl Frashëri',
    'Rruga Naim Frashëri',
    'Rruga Ismail Qemali',
    'Bulevardi Dëshmorët e Kombit',
    'Bulevardi Zogu I',
    'Rruga Qemal Stafa',
    'Rruga Luigj Gurakuqi',
    'Rruga e Barrikadave',
    'Rruga Fortuzi',
    'Rruga Murat Toptani',
    'Rruga Abdi Toptani',
    'Rruga Sulejman Delvina',
    'Rruga Andon Zako Çajupi',
    'Rruga Themistokli Gërmenji',
    'Rruga Vaso Pasha',
    'Rruga Asim Vokshi',
]);

/** Real Tirana street names for its east-west side streets, from north to south (FND-48). */
const TIRANA_EAST_WEST_NAMES: readonly string[] = Object.freeze([
    'Rruga e Dibrës',
    'Rruga e Kosovarëve',
    'Rruga Bardhok Biba',
    'Rruga Komuna e Parisit',
    'Rruga Kont Urani',
    'Rruga Hoxha Tahsim',
    'Rruga Ded Gjo Luli',
    'Rruga Faik Konica',
    'Rruga Papa Gjon Pali II',
    'Rruga Mustafa Matohiti',
    'Rruga Reshit Collaku',
    'Rruga Brigada VIII',
    'Rruga e Elbasanit',
    'Rruga Tefta Tashko',
    'Rruga Jordan Misja',
    'Rruga Muhamet Gjollesha',
    'Rruga Siri Kodra',
    'Rruga Medar Shtylla',
    'Rruga Artan Lenja',
    'Rruga Petro Nini Luarasi',
    'Rruga Frosina Plaku',
    'Rruga Dritan Hoxha',
    'Rruga Margarita Tutulani',
    'Rruga Mihal Grameno',
]);

/** Made-up names for the towns' north-south side streets, from west to east. */
const NORTH_SOUTH_NAMES: readonly string[] = Object.freeze([
    'Rruga e Ullirit',
    'Rruga e Lisit',
    'Rruga e Pishës',
    'Rruga e Bliut',
    'Rruga e Arrës',
    'Rruga e Fikut',
    'Rruga e Shegës',
    'Rruga e Qershisë',
    'Rruga e Mollës',
    'Rruga e Dardhës',
    'Rruga e Rrushit',
    'Rruga e Limonit',
    'Rruga e Kumbullës',
    'Rruga e Gështenjës',
    'Rruga e Plepit',
    'Rruga e Dafinës',
    'Rruga e Mimozës',
    'Rruga e Manit',
    'Rruga e Bajames',
    'Rruga e Trëndafilit',
]);

/** Made-up names for the towns' east-west side streets, from north to south. */
const EAST_WEST_NAMES: readonly string[] = Object.freeze([
    'Rruga e Lules',
    'Rruga e Zambakut',
    'Rruga e Vjollcës',
    'Rruga e Lavandës',
    'Rruga e Jaseminit',
    'Rruga e Karafilit',
    'Rruga e Lulekuqes',
    'Rruga e Tulipanit',
    'Rruga e Margaritës',
    'Rruga e Diellit',
    'Rruga e Hënës',
    'Rruga e Yjeve',
    'Rruga e Erës',
    'Rruga e Shiut',
    'Rruga e Borës',
    'Rruga e Pranverës',
    'Rruga e Verës',
    'Rruga e Vjeshtës',
    'Rruga e Dimrit',
    'Rruga e Kodrës',
    'Rruga e Burimit',
    'Rruga e Urës',
    'Rruga e Kopshtit',
    'Rruga e Fushës',
]);

/**
 * Tirana, stylised as in the mockups: Rruga e Kavajës and Rruga Myslym Shyri cross at a
 * roundabout, Rruga e Durrësit runs off to the north-west, the Lana flows east to west to the
 * south, and the Grand Park lies to the south-west. Every street and the river carry real Tirana
 * names (FND-48), used as labels; the side streets are placed by the grid, not where they really
 * run (docs/design/modules/maps.md).
 */
const TIRANA: ICityPlan = {
    city: City.Tirana,
    centre: positionOf({ latitude: 41.3265, longitude: 19.8125 }),
    columns: TIRANA_COLUMNS,
    rows: TIRANA_ROWS,
    mainNorthSouth: 'Rruga Myslym Shyri',
    mainEastWest: 'Rruga e Kavajës',
    northSouthNames: TIRANA_NORTH_SOUTH_NAMES,
    eastWestNames: TIRANA_EAST_WEST_NAMES,
    parks: [
        { column: -1, row: 0 },
        { column: -3, row: 6 },
        { column: -2, row: 6 },
        { column: -1, row: 6 },
        { column: -3, row: 7 },
        { column: -2, row: 7 },
        { column: -1, row: 7 },
    ],
    river: { name: 'Lana', southMetres: LANA_SOUTH_METRES },
    diagonal: {
        name: 'Rruga e Durrësit',
        endEastMetres: DURRESIT_EAST_METRES,
        endSouthMetres: DURRESIT_SOUTH_METRES,
    },
};

/** The town plan the other 15 cities share, about their own centres. */
function town(city: City, degrees: IDegrees): ICityPlan {
    const centre = positionOf(degrees);
    return {
        city,
        centre,
        columns: TOWN_COLUMNS,
        rows: TOWN_ROWS,
        mainNorthSouth: 'Bulevardi Qendror',
        mainEastWest: 'Rruga Kryesore',
        northSouthNames: NORTH_SOUTH_NAMES,
        eastWestNames: EAST_WEST_NAMES,
        parks: [{ column: -1, row: 0 }],
        river: null,
        diagonal: null,
    };
}

/** Every city's plan, in the requirements' order (REQ-ADDR-4). Dibër's centre is Peshkopi. */
export const CITY_PLANS: readonly ICityPlan[] = Object.freeze([
    TIRANA,
    town(City.Durres, { latitude: 41.3233, longitude: 19.4547 }),
    town(City.Shkoder, { latitude: 42.0683, longitude: 19.5126 }),
    town(City.Elbasan, { latitude: 41.1125, longitude: 20.0822 }),
    town(City.Vlore, { latitude: 40.4667, longitude: 19.4897 }),
    town(City.Korce, { latitude: 40.6186, longitude: 20.7808 }),
    town(City.Fier, { latitude: 40.7239, longitude: 19.5561 }),
    town(City.Berat, { latitude: 40.7058, longitude: 19.9522 }),
    town(City.Lushnje, { latitude: 40.9419, longitude: 19.705 }),
    town(City.Pogradec, { latitude: 40.9025, longitude: 20.6525 }),
    town(City.Kukes, { latitude: 42.0769, longitude: 20.4219 }),
    town(City.Lezhe, { latitude: 41.7836, longitude: 19.6436 }),
    town(City.Kruje, { latitude: 41.5092, longitude: 19.7928 }),
    town(City.Sarande, { latitude: 39.8756, longitude: 20.0053 }),
    town(City.Gjirokaster, { latitude: 40.0758, longitude: 20.1389 }),
    town(City.Diber, { latitude: 41.685, longitude: 20.4289 }),
]);
