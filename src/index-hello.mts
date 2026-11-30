import { Hono } from 'hono';
import { getConfig } from './config/config.mts';
import { serve } from '@hono/node-server';

// "Hello World" als Web-Applikation mit Hono.
const app = new Hono();
app.get('/', (c) => c.json({ msg: 'Hello World' }));

// "Top-level await"
const config = await getConfig();

serve({ fetch: app.fetch, port: config.server.port }, (info) => {
    console.log(`🚀 Der Server ist gestartet:   http://localhost:${info.port}`);
});
