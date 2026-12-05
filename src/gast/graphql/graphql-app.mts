// Yoga wird auch bei Elysia genutzt: https://elysiajs.com/plugins/graphql-yoga

import { type GastNeuInput, type GastUpdateInput, type SuchParameterInput } from './types.mts';
import { createHandler, deleteHandler, tokenHandler, updateHandler } from './mutation-handler.mts';
import { createSchema, createYoga } from 'graphql-yoga';
import { gaesteHandler, gastHandler } from './query-handler.mts';
import { Hono } from 'hono';
import { paths } from '../../config/paths.mts';
import { rolesRequired } from './roles-required.mts';
import { typeDefs } from './schema.mts';

type GraphqlContext = {
    request: Request;
};

// -----------------------------------------------------------------------------
// R e s o l v e r   p a s s e n d   z u m   G r a p h Q L   S c h e m a
// -----------------------------------------------------------------------------
const resolvers = {
    Query: {
        gast: async (_: unknown, { id }: { id: string }, { request }: GraphqlContext) => {
            await rolesRequired(request, 'gast', 'admin');
            return await gastHandler(id);
        },
        gaeste: async (
            _: unknown,
            { input }: { input?: SuchParameterInput | null },
            { request }: GraphqlContext,
        ) => {
            await rolesRequired(request, 'gast', 'admin');
            return await gaesteHandler(input);
        },
    },
    Mutation: {
        create: async (
            _: unknown,
            { input }: { input: GastNeuInput },
            { request }: GraphqlContext,
        ) => {
            await rolesRequired(request, 'admin');
            return await createHandler(input);
        },
        update: async (
            _: unknown,
            { input }: { input: GastUpdateInput },
            { request }: GraphqlContext,
        ) => {
            await rolesRequired(request, 'admin');
            return await updateHandler(input);
        },
        delete: async (_: unknown, { id }: { id: string }, { request }: GraphqlContext) => {
            await rolesRequired(request, 'admin');
            return await deleteHandler(id);
        },
        token: async (_: unknown, args: { username: string; password: string }) =>
            await tokenHandler(args),
    },
};

// -----------------------------------------------------------------------------
// Y o g a   S e r v e r   m i t   S c h e m a   e i n s c h l.  R e s o l v e r
// -----------------------------------------------------------------------------
const yogaServer = createYoga({
    schema: createSchema<GraphqlContext>({ typeDefs, resolvers }),
    // CORS uebernimmt Hono
    cors: false,
    graphiql: false,
});

// -----------------------------------------------------------------------------
// H o n o   A p p   m i t   Y o g a   S e r v e r
// -----------------------------------------------------------------------------
export const graphqlApp = new Hono();

graphqlApp.post(paths.graphql, async (c) => {
    const { raw } = c.req;
    const { body } = raw;

    // https://github.com/orgs/honojs/discussions/1063#discussioncomment-9121474
    const response = await yogaServer.fetch(raw, { body });

    return c.newResponse(response.body, response);
});
