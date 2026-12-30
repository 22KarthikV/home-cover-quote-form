import type { CreateQuoteRequest, PriceRequest, PriceResult, Quote } from '@home-cover/shared';

/**
 * FAKE RESPONSE: returns the same made-up price for every set of answers.
 * Phase 2 will replace it with a real POST /prices request.
 */
export async function fetchPrice(_request: PriceRequest): Promise<PriceResult> {
  return {
    status: 'offered',
    monthlyPricePence: 1600,
    breakdown: [
      { label: 'Base price', amountPence: 900 },
      { label: 'Boiler age', amountPence: 250 },
      { label: 'Home type', amountPence: 150 },
      { label: 'Cover level', amountPence: 500 },
      { label: 'Excess', amountPence: -200 },
    ],
  };
}

/** Will send POST /quotes and return the saved quote. */
export async function createQuote(_request: CreateQuoteRequest): Promise<Quote> {
  throw new Error('createQuote is not implemented yet');
}

/** Will send GET /quotes/{id} and return the saved quote. */
export async function fetchQuote(_id: string): Promise<Quote> {
  throw new Error('fetchQuote is not implemented yet');
}
