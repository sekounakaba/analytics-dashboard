'use client';

import { ApolloClient, InMemoryCache, createHttpLink, split } from '@apollo/client';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { createClient } from 'graphql-ws';
import { getMainDefinition } from '@apollo/client/utilities';

const httpUrl = process.env.NEXT_PUBLIC_GRAPHQL_URL || '/api/graphql';
const wsUrl = process.env.NEXT_PUBLIC_WS_URL || `ws://${typeof window !== 'undefined' ? window.location.host : 'localhost:3000'}/api/graphql`;

const httpLink = createHttpLink({
  uri: httpUrl,
  credentials: 'same-origin',
  headers: {
    'Content-Type': 'application/json',
  },
});

let wsLink: GraphQLWsLink | null = null;

if (typeof window !== 'undefined') {
  const wsClient = createClient({
    url: wsUrl,
    lazy: true,
    reconnect: true,
    retryAttempts: 10,
    connectionParams: () => ({
      authorization: typeof window !== 'undefined' ? localStorage.getItem('token') : null,
    }),
  });

  wsLink = new GraphQLWsLink(wsClient);
}

const splitLink = typeof window !== 'undefined' && wsLink
  ? split(
      ({ query }) => {
        const definition = getMainDefinition(query);
        return (
          definition.kind === 'OperationDefinition' &&
          definition.operation === 'subscription'
        );
      },
      wsLink,
      httpLink
    )
  : httpLink;

export const apolloClient = new ApolloClient({
  link: splitLink,
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          kpis: {
            merge: false,
          },
          timeSeries: {
            keyArgs: ['metric'],
            merge(existing = [], incoming) {
              return [...existing, ...incoming];
            },
          },
          barChartData: {
            keyArgs: ['dimension'],
            merge: false,
          },
          tableData: {
            keyArgs: ['filters', 'sort'],
            merge(existing = { rows: [], total: 0, totalPages: 0 }, incoming) {
              return {
                ...incoming,
                rows: [...existing.rows, ...incoming.rows],
              };
            },
          },
        },
      },
      KPI: {
        keyFields: ['label'],
      },
    },
  }),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: 'cache-and-network',
      nextFetchPolicy: 'cache-first',
      errorPolicy: 'all',
    },
    query: {
      fetchPolicy: 'network-only',
      errorPolicy: 'all',
    },
  },
  ssrMode: typeof window === 'undefined',
});
