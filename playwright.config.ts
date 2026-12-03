import { defineConfig, devices } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:4173';

// Chromium only, at a phone, a tablet and a desktop size (FND-32). The tablet size is the
// mockups' landscape tablet (FND-44).
export default defineConfig({
    testDir: 'e2e',
    forbidOnly: true,
    use: { baseURL: BASE_URL },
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
    },
});
