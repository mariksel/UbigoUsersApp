/** How far sideways a banner must be dragged to go away. */
export const SWIPE_AWAY_PX = 64;

/** Whether a drag from one point to another, sideways either way, sends a banner away. */
export const isSwipeAway = (startX: number, endX: number): boolean =>
    Math.abs(endX - startX) >= SWIPE_AWAY_PX;
