import { defineConfig, devices } from '@playwright/test';
import { testData } from './tests/e2e/test-data';

// The server, test fixtures and admin CLI must use the same isolated data and fake drivers.
const baseURL = 'http://localhost:4173';
Object.assign(process.env, {
	DATABASE_PATH: testData.database,
	FILES_DIR: testData.files,
	SESSION_SECRET: 'e2e-session-secret-at-least-32-characters',
	ORIGIN: baseURL,
	MAIL_DRIVER: 'fake',
	PUSH_DRIVER: 'fake',
	LOG_LEVEL: 'warn'
});

export default defineConfig({
	testDir: './tests/e2e',
	globalSetup: './tests/e2e/global-setup.ts',
	workers: 1,
	testMatch: '**/*.e2e.ts',
	forbidOnly: true,
	webServer: {
		command: 'pnpm build && pnpm db:migrate && pnpm seed && node build',
		url: baseURL + '/api/health',
		env: { NODE_ENV: 'production', HOST: 'localhost', PORT: '4173', BODY_SIZE_LIMIT: '12M' }
	},
	use: { baseURL },
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
