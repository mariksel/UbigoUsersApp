/** Why reserving Ubigo products in a warehouse for a placed order was refused. */
export const WarehouseReservationFailure = {
    /** There is no warehouse with that ID. */
    NotFound: 'warehouse.notFound',
    /** The warehouse does not have the quantity asked for of every product asked for. */
    OutOfStock: 'warehouse.outOfStock',
} as const;

/** One of the values of {@link WarehouseReservationFailure}. */
export type WarehouseReservationFailure =
    (typeof WarehouseReservationFailure)[keyof typeof WarehouseReservationFailure];
