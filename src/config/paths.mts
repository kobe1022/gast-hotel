/**
 * Basispfade der Routen, damit sie an einer Stelle definiert sind.
 */
export const paths = {
    gast: '/gast',
    health: '/admin/health',
    dev: '/dev',
    graphql: '/graphql',
    auth: '/auth',
    token: '/token',
    me: '/me',
    prometheus: '/prometheus',
} as const;
