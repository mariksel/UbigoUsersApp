/**
 * The fake backend's whole state, kept on the device, with its reset and the switch that makes the
 * next backend call fail. It exists only while the fakes are bound; Demo reaches every fake
 * through it, since Demo does not use every module (docs/design/modules/system.md,
 * docs/design/integrations/fake-backend.md#storage-and-reset).
 */
export abstract class FakeBackendData {
    /**
     * Restores the sample data: empties the fake backend's stores and seeds them again, empties
     * the device data, and sets the clock back to the real time at 1×.
     */
    abstract reset(): Promise<void>;

    /** Makes the next call to any backend fake fail with `network.unavailable`. */
    abstract failNextCall(): void;

    /** Whether the next call to a backend fake will fail. */
    abstract isNextCallFailing(): boolean;

    /**
     * Whether stored data no migration could read was replaced by the sample data since the app
     * started, so the app can say so in a banner (docs/design/data/persistence.md#change-rules).
     */
    abstract wasResetForUnreadableData(): boolean;
}
