/** Why text was refused as a city. */
export const CityFailure = {
    /** The text names none of the 16 cities the backend accepts. */
    Unknown: 'city.unknown',
} as const;

/** One of the values of {@link CityFailure}. */
export type CityFailure = (typeof CityFailure)[keyof typeof CityFailure];
