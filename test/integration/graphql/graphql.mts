import { type GraphQLParams } from 'graphql-yoga';

export type GraphQLQuery = Pick<GraphQLParams, 'query'>;

export type ErrorsType = {
    message: string;
    path?: string[];
    extensions: { code: string };
}[];

export type ResponseType<T> = { data?: T | null; errors?: ErrorsType };
