import { z } from 'zod';

/** Every page must show this text. */
export const DISCLAIMER = 'Demo project. Not a real quote or insurance offer.';

/** A saved quote can be opened for this many days. */
export const QUOTE_VALID_DAYS = 30;

export const HOME_TYPES = ['flat', 'terraced', 'semi-detached', 'detached'] as const;
export const COVER_LEVELS = ['boiler', 'boiler-and-heating', 'full-home'] as const;
/** The excess choices in pence: £0, £60 and £100. */
export const EXCESS_OPTIONS_PENCE = [0, 6000, 10000] as const;

/** A brand's folder name in api/rules, for example "example-brand". */
export const brandSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

/** The 4 answers. Unknown fields are rejected, so a price can never be sent in. */
export const answersSchema = z.strictObject({
  boilerAgeYears: z.int().min(0).max(100),
  homeType: z.enum(HOME_TYPES),
  coverLevel: z.enum(COVER_LEVELS),
  excessPence: z.literal(EXCESS_OPTIONS_PENCE),
});
export type Answers = z.infer<typeof answersSchema>;

/** Body of POST /prices. */
export const priceRequestSchema = z.strictObject({ brand: brandSchema, answers: answersSchema });
export type PriceRequest = z.infer<typeof priceRequestSchema>;

/** Body of POST /quotes. */
export const createQuoteRequestSchema = z.strictObject({
  /** Made once per submission by the browser with crypto.randomUUID(). */
  requestKey: z.uuid(),
  brand: brandSchema,
  answers: answersSchema,
});
export type CreateQuoteRequest = z.infer<typeof createQuoteRequestSchema>;

/** 16 random bytes in base64url form, which is always 22 characters. */
export const quoteIdSchema = z.string().regex(/^[A-Za-z0-9_-]{22}$/);

/** One line of the price breakdown. A discount is a negative amount. */
export interface BreakdownLine {
  label: string;
  amountPence: number;
}

/** What the pricing function and POST /prices return. The breakdown always adds up to the monthly price. */
export type PriceResult =
  | { status: 'offered'; monthlyPricePence: number; breakdown: BreakdownLine[] }
  | { status: 'declined'; reason: 'boiler-too-old'; message: string };

/** A saved quote, as returned by POST /quotes and GET /quotes/{id}. */
export interface Quote {
  id: string;
  brand: string;
  answers: Answers;
  monthlyPricePence: number;
  breakdown: BreakdownLine[];
  rulesVersion: number;
  /** ISO 8601 date and time in UTC. */
  expiresAt: string;
}

/** Every error code the API can return, with its HTTP status. */
export const ERROR_STATUS = {
  invalid_input: 400,
  unknown_brand: 400,
  not_found: 404,
  request_key_conflict: 409,
  quote_expired: 410,
  cover_not_offered: 422,
  internal_error: 500,
  not_implemented: 501,
} as const;
export type ErrorCode = keyof typeof ERROR_STATUS;

/** Body of every error response. */
export interface ApiError {
  error: ErrorCode;
  message: string;
}
