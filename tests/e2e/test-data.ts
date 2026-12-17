import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Playwright reloads its config in workers. Only the runner owns the temporary directory.
function runDirectory(): string {
	if (process.env.TEST_WORKER_INDEX !== undefined) {
		const directory = process.env.B2B_E2E_DIR;
		if (!directory) throw new Error('Missing Playwright test directory');
		return directory;
	}
	const directory = mkdtempSync(join(tmpdir(), 'b2b-e2e-'));
	process.env.B2B_E2E_DIR = directory;
	process.once('exit', () => rmSync(directory, { recursive: true, force: true }));
	return directory;
}

const directory = runDirectory();
export const testData = {
	database: join(directory, 'app.db'),
	files: join(directory, 'files')
};
