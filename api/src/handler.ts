import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import {
  createQuoteRequestSchema,
  ERROR_STATUS,
  priceRequestSchema,
  quoteIdSchema,
  type ApiError,
  type ErrorCode,
  type PriceResult,
  type Quote,
} from '@home-cover/shared';
import { calculatePrice } from './pricing.ts';
import { findEarlierSave, readQuote, saveQuote, type SaveQuoteResult } from './quotes.ts';
import { findLatestRules, loadAllRules } from './rules.ts';

// Loaded once when the Lambda starts. The path works in src and in the built dist folder.
const allRules = loadAllRules(new URL('../rules/', import.meta.url));

/** The Lambda entry point. Sends each request to the function for its route. */
export async function handler(
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyStructuredResultV2> {
  try {
    switch (event.routeKey) {
      case 'POST /prices':
        return postPrice(event);
      case 'POST /quotes':
        // "await" keeps a failed save or read inside this try block.
        return await postQuote(event);
      case 'GET /quotes/{id}':
        return await getQuoteById(event);
      default:
        return errorResponse('not_found', 'There is nothing at this address.');
    }
  } catch (error) {
    console.error(error);
    return errorResponse('internal_error', 'Something went wrong. Please try again.');
  }
}

/** Checks the input and returns the price without saving anything. */
function postPrice(event: APIGatewayProxyEventV2): APIGatewayProxyStructuredResultV2 {
  const input = priceRequestSchema.safeParse(readJsonBody(event));
  if (!input.success) return invalidInput();

  const rules = findLatestRules(allRules, input.data.brand);
  if (!rules) return unknownBrand();

  return jsonResponse(200, calculatePrice(input.data.answers, rules));
}

/** Checks the input, works out the price and saves the quote. */
async function postQuote(
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyStructuredResultV2> {
  const input = createQuoteRequestSchema.safeParse(readJsonBody(event));
  if (!input.success) return invalidInput();

  // Look first, so a repeated request gets its first quote even if the rules have changed since.
  const earlierSave = await findEarlierSave(input.data);
  if (earlierSave) return saveResponse(earlierSave);

  const rules = findLatestRules(allRules, input.data.brand);
  if (!rules) return unknownBrand();

  const price = calculatePrice(input.data.answers, rules);
  if (price.status === 'declined') return errorResponse('cover_not_offered', price.message);

  return saveResponse(await saveQuote(input.data, price, rules.version, new Date()));
}

/** Turns the result of a save into a response. */
function saveResponse(result: SaveQuoteResult): APIGatewayProxyStructuredResultV2 {
  switch (result.status) {
    case 'created':
      return jsonResponse(201, result.quote);
    case 'already_saved':
      return jsonResponse(200, result.quote);
    case 'key_conflict':
      return errorResponse(
        'request_key_conflict',
        'This request was already used to save a quote with different answers.',
      );
  }
}

/** Returns a saved quote, or says that it is missing or expired. */
async function getQuoteById(
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyStructuredResultV2> {
  const id = quoteIdSchema.safeParse(event.pathParameters?.id);
  if (!id.success) return quoteNotFound();

  const result = await readQuote(id.data, new Date());
  switch (result.status) {
    case 'found':
      return jsonResponse(200, result.quote);
    case 'expired':
      return errorResponse('quote_expired', 'This quote has expired. Please get a new one.');
    case 'not_found':
      return quoteNotFound();
  }
}

/** Reads the request body as JSON. Returns undefined, which no schema accepts, if it is not JSON. */
function readJsonBody(event: APIGatewayProxyEventV2): unknown {
  const body = event.body ?? '';
  const text = event.isBase64Encoded ? Buffer.from(body, 'base64').toString('utf8') : body;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function invalidInput(): APIGatewayProxyStructuredResultV2 {
  return errorResponse('invalid_input', 'Some answers are missing or not valid.');
}

function unknownBrand(): APIGatewayProxyStructuredResultV2 {
  return errorResponse('unknown_brand', 'We do not know this brand.');
}

function quoteNotFound(): APIGatewayProxyStructuredResultV2 {
  return errorResponse('not_found', 'We could not find this quote.');
}

/** Builds an error response with the status that belongs to the error code. */
function errorResponse(error: ErrorCode, message: string): APIGatewayProxyStructuredResultV2 {
  return jsonResponse(ERROR_STATUS[error], { error, message });
}

/** Builds a response with a JSON body. */
function jsonResponse(
  statusCode: number,
  body: PriceResult | Quote | ApiError,
): APIGatewayProxyStructuredResultV2 {
  return {
    statusCode,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  };
}
