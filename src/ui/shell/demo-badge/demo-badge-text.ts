import { TEXT } from '../../system/text/text';

/** The badge's words: "Demo", with the clock's speed when it is not 1×. */
export const demoBadgeText = (clockSpeed: number): string =>
    clockSpeed === 1 ? TEXT.shell.demoBadge : TEXT.shell.demoBadgeWithSpeed(clockSpeed);
