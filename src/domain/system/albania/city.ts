import type { Result } from '../results/result';
import { fail, succeed } from '../results/result';
import { CityFailure } from './city-failure';

/**
 * The 16 Albanian cities the backend accepts, each as the backend names it, in the requirements'
 * order (REQ-ADDR-4; copied from Ubigo.BackendV0's AlbaniaCity on 2026-12-03).
 */
export const City = {
    Tirana: 'Tirana',
    Durres: 'Durrës',
    Shkoder: 'Shkodër',
    Elbasan: 'Elbasan',
    Vlore: 'Vlorë',
    Korce: 'Korçë',
    Fier: 'Fier',
    Berat: 'Berat',
    Lushnje: 'Lushnjë',
    Pogradec: 'Pogradec',
    Kukes: 'Kukës',
    Lezhe: 'Lezhë',
    Kruje: 'Krujë',
    Sarande: 'Sarandë',
    Gjirokaster: 'Gjirokastër',
    Diber: 'Dibër',
} as const;

/** One of the values of {@link City}: a city's name as the backend gives it. */
export type City = (typeof City)[keyof typeof City];

const CITY_NAMES: readonly City[] = Object.values(City);

/** Every city, in the requirements' order. */
export const CITIES: readonly City[] = Object.freeze(CITY_NAMES);

const caseless = (name: string): string => name.trim().toLowerCase();

/**
 * The city a name gives, ignoring case and spaces around it as the backend does; or a typed
 * failure for a place outside the 16.
 */
export function parseCity(name: string): Result<City, CityFailure> {
    const wanted = caseless(name);
    const city = CITIES.find((candidate) => caseless(candidate) === wanted);
    return city === undefined ? fail(CityFailure.Unknown) : succeed(city);
}
