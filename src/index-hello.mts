import { Hono } from 'hono';
import { serve } from '@hono/node-server';

// "Hello World" als Web-Applikation mit Hono.
const app = new Hono();
app.get('/', (c) => c.json({ msg: 'Hello World' }));

serve(app, (info) => {
    console.log(`🚀 Der Server ist gestartet:   http://localhost:${info.port}`);
});
