import { ApolloServer } from '@apollo/server';
import { startServerAndCreateNextHandler } from '@as-integrations/next';
import { schema } from '@/graphql/schema';

const server = new ApolloServer({
  schema,
  introspection: process.env.GRAPHQL_PLAYGROUND === 'true',
  formatError: (formattedError, error) => {
    // Log the original error for debugging in development
    if (process.env.NODE_ENV === 'development') {
      console.error('[GraphQL Error]', error);
    }

    // Hide internal error details in production
    if (process.env.NODE_ENV === 'production') {
      return {
        message: formattedError.message,
        code: formattedError.extensions?.code || 'INTERNAL_SERVER_ERROR',
      };
    }

    return formattedError;
  },
});

const handler = startServerAndCreateNextHandler(server, {
  context: async (req) => {
    // Extract authentication token from headers if present
    const authHeader = req.headers.get('authorization');
    return {
      token: authHeader?.replace('Bearer ', '') || null,
    };
  },
});

export { handler as GET, handler as POST };
