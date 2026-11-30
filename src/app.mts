import { Hono } from 'hono';

/**
 * Web-Applikation mit Hono. https://e18e.dev/docs/replacements/express#hono
 */
export const app = new Hono();

app.get('/', (c) => c.json({ msg: 'Hello World' }));
