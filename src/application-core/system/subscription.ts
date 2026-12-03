/**
 * A listener that is being called back, such as one watching orders, SMS messages or the clock,
 * which can be stopped.
 */
export interface ISubscription {
    /** Stops calling the listener back. Stopping again does nothing. */
    stop(): void;
}
