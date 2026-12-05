import { GRAPHQL_RESPONSE_JSON, graphqlURL } from '../constants.mts';
import axios from 'axios';
import https from 'node:https';

// selbst-signiertes Zertifikat wie beim Client fuer REST
export const client = axios.create({
    baseURL: graphqlURL,
    headers: { Accept: GRAPHQL_RESPONSE_JSON },
    httpsAgent: new https.Agent({ rejectUnauthorized: false }),
    validateStatus: () => true,
});
