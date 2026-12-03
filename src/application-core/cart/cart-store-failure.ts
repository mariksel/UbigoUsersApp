/** Why the cart could not be kept on the device. */
export const CartStoreFailure = {
    /** The device's storage is full, so the change was not kept. */
    StorageFull: 'storage.full',
} as const;

/** One of the values of {@link CartStoreFailure}. */
export type CartStoreFailure = (typeof CartStoreFailure)[keyof typeof CartStoreFailure];
