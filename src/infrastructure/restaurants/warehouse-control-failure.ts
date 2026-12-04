/**
 * Why Demo's control setting a warehouse's stock of a product was refused. Only the fakes have
 * this control.
 */
export const WarehouseControlFailure = {
    /** There is no warehouse with that ID. */
    NotFound: 'warehouse.notFound',
    /** The product is not one of Ubigo's own products. */
    UnknownProduct: 'warehouse.unknownProduct',
} as const;

/** One of the values of {@link WarehouseControlFailure}. */
export type WarehouseControlFailure =
    (typeof WarehouseControlFailure)[keyof typeof WarehouseControlFailure];
