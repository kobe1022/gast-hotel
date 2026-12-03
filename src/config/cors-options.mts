export const corsOptions = {
    // Access-Control-Allow-Origin (nur Requests von diesen Origins zulassen)
    origin: [
        // Angular mit devserver
        'https://localhost:4200',
        // React mit Vite und devserver
        'https://localhost:5173',
        // Keycloak
        'https://localhost:8843',
    ],
    // Access-Control-Allow-Methods
    allowMethods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'QUERY'],
    // Access-Control-Allow-Headers
    allowHeaders: [
        'Origin',
        'Accept',
        'Content-Type',
        'Authorization',
        'If-Match',
        'If-None-Match',
    ],
    // Access-Control-Max-Age: 24 * 60 * 60
    maxAge: 86_400,
    // Access-Control-Expose-Headers
    exposeHeaders: ['Content-Type', 'Content-Length', 'ETag', 'Location', 'X-Response-Time'],
};
