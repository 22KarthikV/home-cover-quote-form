import { randomBytes } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';
import { DynamoDBClient, TransactionCanceledException } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import {
  QUOTE_VALID_DAYS,
  type CreateQuoteRequest,
  type PriceResult,
  type Quote,
} from '@home-cover/shared';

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
  /** Same time as the quote. DynamoDB deletes both items after it, but not at the same moment. */
  expiresAt: number;
}

export type SaveQuoteResult =
  | { status: 'created'; quote: Quote }
  | { status: 'already_saved'; quote: Quote }
  | { status: 'key_conflict' };

export type ReadQuoteResult =
  { status: 'found'; quote: Quote } | { status: 'expired' } | { status: 'not_found' };

const MAX_SAVE_ATTEMPTS = 5;

const tableName = process.env.TABLE_NAME;
const endpoint = process.env.DYNAMODB_ENDPOINT;
// The endpoint is only set for DynamoDB Local, which gets a fake key so a real one is never used.
// In AWS the SDK finds the address and the Lambda's own permissions itself.
const database = DynamoDBDocumentClient.from(
  new DynamoDBClient(
    endpoint ? { endpoint, credentials: { accessKeyId: 'fake', secretAccessKey: 'fake' } } : {},
  ),
);

/** Saves a new quote once per request key, using a transaction. */
export async function saveQuote(
  request: CreateQuoteRequest,
  price: Extract<PriceResult, { status: 'offered' }>,
  rulesVersion: number,
  now: Date,
): Promise<SaveQuoteResult> {
  const id = randomBytes(16).toString('base64url');
  const expiresAt = Math.floor(now.getTime() / 1000) + QUOTE_VALID_DAYS * 24 * 60 * 60;
  const quoteItem: QuoteItem = {
    pk: `QUOTE#${id}`,
    id,
    brand: request.brand,
    answers: request.answers,
    monthlyPricePence: price.monthlyPricePence,
    breakdown: price.breakdown,
    rulesVersion,
    expiresAt,
  };
  const requestItem: RequestItem = { pk: `REQUEST#${request.requestKey}`, quoteId: id, expiresAt };

  for (let attempt = 1; ; attempt++) {
    try {
      await putBothItems(quoteItem, requestItem);
      return { status: 'created', quote: toQuote(quoteItem) };
    } catch (error) {
      if (!(error instanceof TransactionCanceledException)) throw error;

      const earlierSave = await findEarlierSave(request);
      if (earlierSave) return earlierSave;

      // Another request was writing at the same moment, so it is worth trying again.
      const wasBusy = error.CancellationReasons?.some(({ Code }) => Code === 'TransactionConflict');
      if (!wasBusy || attempt === MAX_SAVE_ATTEMPTS) throw error;
    }
    await wait(50 * attempt);
  }
}

/** Reads a saved quote and checks its expiry date. */
export async function readQuote(id: string, now: Date): Promise<ReadQuoteResult> {
  const item = await getItem<QuoteItem>(`QUOTE#${id}`);
  if (!item) return { status: 'not_found' };
  // DynamoDB can delete items late, so an expired quote may still be in the table.
  if (item.expiresAt * 1000 <= now.getTime()) return { status: 'expired' };
  return { status: 'found', quote: toQuote(item) };
}

/** Saves both items or neither. Fails if either key is already in the table. */
async function putBothItems(quoteItem: QuoteItem, requestItem: RequestItem): Promise<void> {
  await database.send(
    new TransactWriteCommand({
      TransactItems: [quoteItem, requestItem].map((item) => ({
        Put: {
          TableName: tableName,
          Item: item,
          ConditionExpression: 'attribute_not_exists(pk)',
        },
      })),
    }),
  );
}

/** Looks for a quote already saved with this request key, and compares its brand and answers. */
export async function findEarlierSave(
  request: CreateQuoteRequest,
): Promise<SaveQuoteResult | undefined> {
  const requestItem = await getItem<RequestItem>(`REQUEST#${request.requestKey}`);
  if (!requestItem) return undefined;

  const quoteItem = await getItem<QuoteItem>(`QUOTE#${requestItem.quoteId}`);
  if (!quoteItem) throw new Error('The request item exists but its quote does not');

  const isSameRequest =
    quoteItem.brand === request.brand && isDeepStrictEqual(quoteItem.answers, request.answers);
  return isSameRequest
    ? { status: 'already_saved', quote: toQuote(quoteItem) }
    : { status: 'key_conflict' };
}

/** Reads one item. A consistent read always sees the latest save. */
async function getItem<Item>(pk: string): Promise<Item | undefined> {
  const result = await database.send(
    new GetCommand({ TableName: tableName, Key: { pk }, ConsistentRead: true }),
  );
  return result.Item as Item | undefined;
}

/** Turns a table item into the quote the API returns, without the table's own key. */
function toQuote(item: QuoteItem): Quote {
  return {
    id: item.id,
    brand: item.brand,
    answers: item.answers,
    monthlyPricePence: item.monthlyPricePence,
    breakdown: item.breakdown,
    rulesVersion: item.rulesVersion,
    expiresAt: new Date(item.expiresAt * 1000).toISOString(),
  };
}
