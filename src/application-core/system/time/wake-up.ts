/** A wake-up the Scheduler is waiting to make, which can be called off. */
export interface IWakeUp {
    /** Calls the wake-up off, if it has not happened. Calling it off again does nothing. */
    cancel(): void;
}
