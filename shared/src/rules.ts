import { z } from 'zod';
import { brandSchema, COVER_LEVELS, EXCESS_OPTIONS_PENCE, HOME_TYPES } from './quote.ts';

const pence = z.int();
const excessKeys = EXCESS_OPTIONS_PENCE.map(String);

/**
 * The shape of api/rules/<brand>/v<version>.json.
 * Monthly price = base + one amount for each answer. All amounts are whole pence.
 */
export const rulesSchema = z
  .strictObject({
    brand: brandSchema,
    version: z.int().positive(),
    baseMonthlyPence: pence.positive(),
    /** Youngest first. A boiler older than the last band cannot be covered. */
    boilerAgeBands: z
      .array(z.strictObject({ maxAgeYears: z.int().min(0), addPence: pence }))
      .min(1)
      .refine(
        (bands) =>
          bands.every((band, i) => i === 0 || band.maxAgeYears > bands[i - 1]!.maxAgeYears),
        'boilerAgeBands must go from youngest to oldest',
      ),
    homeTypeAddPence: z.record(z.enum(HOME_TYPES), pence),
    coverLevelAddPence: z.record(z.enum(COVER_LEVELS), pence),
    /** Keys are the excess in pence, for example "6000". */
    excessAddPence: z.record(z.enum(excessKeys), pence),
  })
  .refine(
    (rules) =>
      rules.baseMonthlyPence +
        Math.min(...rules.boilerAgeBands.map((band) => band.addPence)) +
        Math.min(...Object.values(rules.homeTypeAddPence)) +
        Math.min(...Object.values(rules.coverLevelAddPence)) +
        Math.min(...Object.values(rules.excessAddPence)) >
      0,
    'the cheapest possible price must be above zero',
  );
export type Rules = z.infer<typeof rulesSchema>;
