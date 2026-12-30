import type { PriceResult } from '@home-cover/shared';

interface PriceSummaryProps {
  result: PriceResult;
}

/** Will show the monthly price and breakdown, or say why cover is not offered. */
export function PriceSummary(_props: PriceSummaryProps) {
  return <p>The price summary is not implemented yet.</p>;
}
