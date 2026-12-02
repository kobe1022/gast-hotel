import { defineConfig } from 'vitest/config';

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
    test: {
        coverage: {
            provider: 'istanbul',
        },
        // "unit" und "integration" getrennt, damit "pnpm test --project unit" ohne
        // laufenden Server und ohne DB auskommt; Integrationstests brauchen beides.
        projects: [
            {
                test: {
                    name: 'unit',
                    environment: 'node',
                    include: ['src/*/service/*.test.mts'],
                },
            },
            {
                test: {
                    name: 'integration',
                    environment: 'node',
                    include: ['test/integration/**/*.test.mts'],
                    // globalSetup folgt mit #35, sobald setup.global.mts echten Code enthaelt
                },
            },
        ],
    },
});
