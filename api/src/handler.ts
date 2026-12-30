import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { ERROR_STATUS, type ApiError, type ErrorCode } from '@home-cover/shared';

/** The Lambda entry point. Sends each request to the function for its route. */
export async function handler(
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyStructuredResultV2> {
  switch (event.routeKey) {
    case 'POST /prices':
      return postPrice(event);
    case 'POST /quotes':
      return postQuote(event);
    case 'GET /quotes/{id}':
      return getQuoteById(event);
    default:
      return errorResponse('not_found', 'There is nothing at this address.');
  }
}

/** Will check the input and return the price without saving anything. */
async function postPrice(
  _event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyStructuredResultV2> {
  return errorResponse('not_implemented', 'POST /prices is not implemented yet.');
}

/** Will check the input, work out the price and save the quote. */
async function postQuote(
  _event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyStructuredResultV2> {
  return errorResponse('not_implemented', 'POST /quotes is not implemented yet.');
}

/** Will return a saved quote, or say that it is missing or expired. */
async function getQuoteById(
  _event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyStructuredResultV2> {
  return errorResponse('not_implemented', 'GET /quotes/{id} is not implemented yet.');
}

/** Builds an error response with the status that belongs to the error code. */
function errorResponse(error: ErrorCode, message: string): APIGatewayProxyStructuredResultV2 {
  const body: ApiError = { error, message };
  return {
    statusCode: ERROR_STATUS[error],
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  };
}
