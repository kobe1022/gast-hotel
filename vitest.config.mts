import { defineConfig } from 'vitest/config';

const lenKeycloakSecret = 86;

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
    test: {
        coverage: {
            provider: 'istanbul',
        },
        // "unit" und "integration" getrennt, damit "pnpm test" ohne laufenden
        // Server und ohne DB auskommt; "pnpm run test:integration" braucht beides.
        projects: [
            {
                test: {
                    name: 'unit',
                    environment: 'node',
                    include: ['src/**/*.test.mts'],
                    // Platzhalter, damit die Konfiguration auch ohne ".env" gueltig ist
                    env: { CLIENT_SECRET: 'x'.repeat(lenKeycloakSecret) },
                },
            },
            {
                test: {
                    name: 'integration',
                    environment: 'node',
                    include: ['test/integration/**/*.test.mts'],
                    // GraphQL ist noch nicht umgesetzt, die Dateien sind leer
                    exclude: ['test/integration/graphql/**'],
                    globalSetup: ['test/integration/setup.global.mts'],
                    // alle Dateien benutzen dieselbe DB: nacheinander ausfuehren
                    fileParallelism: false,
                },
            },
        ],
    },
});
