import type {
  ApiError,
  CreateQuoteRequest,
  ErrorCode,
  PriceRequest,
  PriceResult,
  Quote,
} from '@home-cover/shared';

/** Thrown when a request fails. The code is missing if the API never answered or sent no code. */
export class RequestError extends Error {
  code: ErrorCode | undefined;

  constructor(code?: ErrorCode) {
    super(code ?? 'The request failed');
    this.code = code;
  }
}

/** Works out a price and saves nothing. */
export function fetchPrice(request: PriceRequest): Promise<PriceResult> {
  return send('/prices', request);
}

/** Saves a quote. Sending the same request key and answers again returns the first quote. */
export function createQuote(request: CreateQuoteRequest): Promise<Quote> {
  return send('/quotes', request);
}

/** Opens a saved quote. */
export function fetchQuote(id: string): Promise<Quote> {
  return send(`/quotes/${encodeURIComponent(id)}`);
}

/** Sends a POST when there is a body, or a GET when there is not. */
async function send<Result>(path: string, body?: object): Promise<Result> {
  let response: Response;
  let data: unknown;
  try {
    response = await fetch(
      import.meta.env.VITE_API_URL + path,
      body && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    );
    data = await response.json();
  } catch {
    // No connection, or the response was not JSON.
    throw new RequestError();
  }
  if (!response.ok) throw new RequestError((data as Partial<ApiError> | null)?.error);
  return data as Result;
}
