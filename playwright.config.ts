import { defineConfig, devices } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:4173';

// The production build runs before the tests start. Under Node 22.21 (FND-101), and on the
// devbox's four cores (FND-94), it can take longer than Playwright's default of 60 seconds.
const WEB_SERVER_TIMEOUT_MS = 240_000;

// Chromium only, at a phone, a tablet and a desktop size (FND-32). The tablet size is the
// mockups' landscape tablet (FND-44). The browser is the machine's installed Chrome, since the
// devbox has no internet to download Playwright's own build (FND-101).
export default defineConfig({
    testDir: 'e2e',
    forbidOnly: true,
    use: { baseURL: BASE_URL, channel: 'chrome' },
    projects: [
        {
            name: 'phone',
            use: {
                ...devices['Desktop Chrome'],
                viewport: { width: 390, height: 844 },
                isMobile: true,
                hasTouch: true,
            },
        },
        {
            name: 'tablet',
            use: {
                ...devices['Desktop Chrome'],
                viewport: { width: 1366, height: 1024 },
                isMobile: true,
                hasTouch: true,
            },
        },
        {
            name: 'desktop',
            use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
        },
    ],
    webServer: {
        command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
        url: BASE_URL,
        timeout: WEB_SERVER_TIMEOUT_MS,
    },
});
