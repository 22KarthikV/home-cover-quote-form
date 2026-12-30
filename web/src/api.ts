import type { CreateQuoteRequest, PriceRequest, PriceResult, Quote } from '@home-cover/shared';

/** Will send POST /prices and return the price. Nothing is saved. */
export async function fetchPrice(_request: PriceRequest): Promise<PriceResult> {
  throw new Error('fetchPrice is not implemented yet');
}

/** Will send POST /quotes and return the saved quote. */
export async function createQuote(_request: CreateQuoteRequest): Promise<Quote> {
  throw new Error('createQuote is not implemented yet');
}

/** Will send GET /quotes/{id} and return the saved quote. */
export async function fetchQuote(_id: string): Promise<Quote> {
  throw new Error('fetchQuote is not implemented yet');
}
