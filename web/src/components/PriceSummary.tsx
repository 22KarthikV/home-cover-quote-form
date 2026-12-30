import type { PriceResult } from '@home-cover/shared';
import { formatPence } from '../formatPence.ts';

interface PriceSummaryProps {
  result: PriceResult;
}

/** Shows the monthly price and how it adds up, or says why cover is not offered. */
export function PriceSummary({ result }: PriceSummaryProps) {
  if (result.status === 'declined') {
    return (
      <>
        <h1 tabIndex={-1}>We cannot offer you cover</h1>
        <p>{result.message}</p>
      </>
    );
  }

  return (
    <>
      <h1 tabIndex={-1}>Your price</h1>
      <p className="price">
        <strong>{formatPence(result.monthlyPricePence)}</strong> a month
      </p>
      <h2>How we worked it out</h2>
      <dl className="breakdown">
        {result.breakdown.map((line) => (
          <div key={line.label}>
            <dt>{line.label}</dt>
            <dd>{formatPence(line.amountPence)}</dd>
          </div>
        ))}
        <div className="total">
          <dt>Total each month</dt>
          <dd>{formatPence(result.monthlyPricePence)}</dd>
        </div>
      </dl>
    </>
  );
}
