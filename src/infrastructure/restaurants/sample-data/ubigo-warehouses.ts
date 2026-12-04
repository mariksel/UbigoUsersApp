import { City } from '../../../domain/system/albania/city';

/** One of Ubigo's sample warehouses, with how many of each Ubigo product it has. */
export interface ISampleWarehouseData {
    /** Its ID. */
    readonly id: string;
    /** Its name. */
    readonly name: string;
    /** The area of its city it is in, a real place used only as a label. */
    readonly area: string;
    /** The city it is in. */
    readonly city: City;
    /** Its position's latitude, on the synthetic map. */
    readonly latitude: number;
    /** Its position's longitude, on the synthetic map. */
    readonly longitude: number;
    /** How many of each product it has, by the product's ID; a product left out has none. */
    readonly stock: Readonly<Record<string, number>>;
}

/**
 * Ubigo's sample warehouses (FND-97): several, in different areas and cities, each with its own
 * stock. Tirana's two hold different products, and Durrës has one.
 */
export const UBIGO_WAREHOUSES: readonly ISampleWarehouseData[] = [
    {
        id: 'ubigo-tirana-west',
        name: 'Ubigo Tirana West',
        area: 'Laprakë',
        city: City.Tirana,
        latitude: 41.3405,
        longitude: 19.7925,
        stock: {
            'ubigo-water-0-5l': 120,
            'ubigo-cola-0-33l': 80,
            'ubigo-crisps': 40,
            'ubigo-chocolate': 30,
            'ubigo-napkins': 50,
        },
    },
    {
        id: 'ubigo-tirana-east',
        name: 'Ubigo Tirana East',
        area: 'Kodra e Diellit',
        city: City.Tirana,
        latitude: 41.3155,
        longitude: 19.8445,
        stock: {
            'ubigo-water-0-5l': 60,
            'ubigo-cola-0-33l': 0,
            'ubigo-crisps': 25,
        },
    },
    {
        id: 'ubigo-durres',
        name: 'Ubigo Durrës',
        area: 'Plazh',
        city: City.Durres,
        latitude: 41.3145,
        longitude: 19.4705,
        stock: {
            'ubigo-water-0-5l': 90,
            'ubigo-cola-0-33l': 45,
            'ubigo-chocolate': 20,
        },
    },
];
