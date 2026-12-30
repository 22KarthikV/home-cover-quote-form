import type { Answers, PriceResult, Rules } from '@home-cover/shared';

/** Will work out the monthly price and breakdown, or say why cover is not offered. */
export function calculatePrice(_answers: Answers, _rules: Rules): PriceResult {
  throw new Error('calculatePrice is not implemented yet');
}
