/**
 * Loads the app again from the start, as after the demo data is reset, so nothing the app held in
 * memory, such as the session or the cart, outlives the reset. The UI does not reach the browser
 * itself: the composition root binds this to the browser's reload.
 */
export abstract class AppReload {
    /** Reloads the app. */
    abstract reload(): void;
}
