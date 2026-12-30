import type { CreateQuoteRequest, PriceResult, Quote } from '@home-cover/shared';

/*
 * DynamoDB table design. One table, with one string key called "pk", and two kinds of item.
 * The full explanation is in docs/TABLE_DESIGN.md.
 */

/** The quote itself. pk is "QUOTE#<quote id>". */
export interface QuoteItem extends Omit<Quote, 'expiresAt'> {
  pk: `QUOTE#${string}`;
  /** Unix time in seconds, because DynamoDB's automatic deletion needs that format. */
  expiresAt: number;
}

/** Remembers which quote a request key created. pk is "REQUEST#<request key>". */
export interface RequestItem {
  pk: `REQUEST#${string}`;
  quoteId: string;
  /** Same time as the quote, so both items are deleted together. */
  expiresAt: number;
}

export type SaveQuoteResult =
  | { status: 'created'; quote: Quote }
  | { status: 'already_saved'; quote: Quote }
  | { status: 'key_conflict' };

export type ReadQuoteResult =
  { status: 'found'; quote: Quote } | { status: 'expired' } | { status: 'not_found' };

/** Will save a new quote once per request key, using a transaction. */
export async function saveQuote(
  _request: CreateQuoteRequest,
  _price: Extract<PriceResult, { status: 'offered' }>,
  _rulesVersion: number,
  _now: Date,
): Promise<SaveQuoteResult> {
  throw new Error('saveQuote is not implemented yet');
}

/** Will read a saved quote and check its expiry date. */
export async function readQuote(_id: string, _now: Date): Promise<ReadQuoteResult> {
  throw new Error('readQuote is not implemented yet');
}
