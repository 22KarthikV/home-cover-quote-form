import type { BreakdownLine, PriceResult } from '@home-cover/shared';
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
      <MonthlyPrice pence={result.monthlyPricePence} />
      <Breakdown lines={result.breakdown} totalPence={result.monthlyPricePence} />
    </>
  );
}

export function MonthlyPrice({ pence }: { pence: number }) {
  return (
    <p className="price">
      <strong>{formatPence(pence)}</strong> a month
    </p>
  );
}

export function Breakdown({ lines, totalPence }: { lines: BreakdownLine[]; totalPence: number }) {
  return (
    <>
      <h2>How we worked it out</h2>
      <dl className="rows">
        {lines.map((line) => (
          <div key={line.label}>
            <dt>{line.label}</dt>
            <dd>{formatPence(line.amountPence)}</dd>
          </div>
        ))}
        <div className="total">
          <dt>Total each month</dt>
          <dd>{formatPence(totalPence)}</dd>
        </div>
      </dl>
    </>
  );
}
