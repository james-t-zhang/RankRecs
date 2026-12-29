import { defineConfig } from 'vitest/config';

try {
  process.loadEnvFile();
} catch {
  // CI provides env vars directly.
}

const testDatabaseUrl = process.env.TEST_DATABASE_URL ?? '';

export default defineConfig({
  test: {
    // Database tests run against TEST_DATABASE_URL, never the dev database.
    // Local .env settings that change app behavior are reset, so tests see an open app that never emails.
    env: { DATABASE_URL: testDatabaseUrl, NODE_ENV: 'test', PRIVATE_BETA: 'false', RESEND_API_KEY: '', SMTP_URL: '', API_RATE_LIMIT: '100000' },
    globalSetup: testDatabaseUrl ? ['./test/globalSetup.ts'] : [],
    // Several files share the test database and reset it between tests, so run files one at a time.
    fileParallelism: false,
  },
});
