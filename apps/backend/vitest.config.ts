import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

const backendDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryEnv = loadEnv('test', resolve(backendDirectory, '../..'), '');

for (const key of ['TEST_DATABASE_URL', 'DB_SSL_CA']) {
  if (!process.env[key] && repositoryEnv[key]) {
    process.env[key] = repositoryEnv[key];
  }
}

if (!process.env.NODE_EXTRA_CA_CERTS && process.env.DB_SSL_CA) {
  process.env.NODE_EXTRA_CA_CERTS = resolve(
    backendDirectory,
    process.env.DB_SSL_CA,
  );
}

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`.
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
  },
});
