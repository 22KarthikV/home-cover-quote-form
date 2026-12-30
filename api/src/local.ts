import { createServer, type IncomingMessage } from 'node:http';
import { text } from 'node:stream/consumers';
import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import { handler } from './handler.ts';

/** Starts a small local HTTP server that passes each request to the Lambda handler. */
export function startLocalServer(port: number): void {
  const server = createServer(async (request, response) => {
    // In AWS, API Gateway adds these headers. Only the web app's address is allowed.
    const webOrigin = process.env.WEB_ORIGIN;
    if (webOrigin && request.headers.origin === webOrigin) {
      response.setHeader('access-control-allow-origin', webOrigin);
      response.setHeader('access-control-allow-methods', 'GET, POST');
      response.setHeader('access-control-allow-headers', 'content-type');
    }
    // The browser sends OPTIONS first to ask if the real request is allowed.
    if (request.method === 'OPTIONS') {
      response.writeHead(204).end();
      return;
    }

    const result = await handler(await toLambdaEvent(request));
    response.writeHead(result.statusCode ?? 200, { 'content-type': 'application/json' });
    response.end(result.body);
  });
  server.listen(port, () => console.log(`Local API is running on http://localhost:${port}`));
}

/** Makes an event with only the fields that the handler uses. */
async function toLambdaEvent(request: IncomingMessage): Promise<APIGatewayProxyEventV2> {
  const path = (request.url ?? '/').split('?')[0]!;
  const quoteId = /^\/quotes\/([^/]+)$/.exec(path)?.[1];
  const event: Partial<APIGatewayProxyEventV2> = {
    routeKey: `${request.method} ${quoteId ? '/quotes/{id}' : path}`,
    pathParameters: { id: quoteId },
    body: await text(request),
    isBase64Encoded: false,
  };
  return event as APIGatewayProxyEventV2;
}

startLocalServer(3000);
