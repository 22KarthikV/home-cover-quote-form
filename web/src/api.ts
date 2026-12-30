import type { CreateQuoteRequest, Quote } from '@home-cover/shared';

/** Will send POST /quotes and return the saved quote. */
export async function createQuote(_request: CreateQuoteRequest): Promise<Quote> {
  throw new Error('createQuote is not implemented yet');
}

/** Will send GET /quotes/{id} and return the saved quote. */
export async function fetchQuote(_id: string): Promise<Quote> {
  throw new Error('fetchQuote is not implemented yet');
}
