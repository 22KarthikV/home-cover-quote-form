import { QUOTE_VALID_DAYS, type CreateQuoteRequest, type PriceResult } from '@home-cover/shared';
import { useState } from 'react';
import { createQuote } from '../api.ts';
import { PriceSummary } from './PriceSummary.tsx';

interface PriceScreenProps {
  result: PriceResult;
  /** What to send if the quote is saved. Every try sends the same request key. */
  request: CreateQuoteRequest;
  onChangeAnswers: () => void;
}

/** Shows the price and lets the homeowner save it. */
export function PriceScreen({ result, request, onChangeAnswers }: PriceScreenProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  async function save() {
    if (isSaving) return;
    setIsSaving(true);
    setSaveFailed(false);
    try {
      const quote = await createQuote(request);
      window.location.assign(`?quote=${quote.id}`);
    } catch {
      setSaveFailed(true);
    }
    // Also reset after a success, because the browser's Back button can bring this screen back.
    setIsSaving(false);
  }

  return (
    <>
      <PriceSummary result={result} />
      {result.status === 'offered' && (
        <>
          <p>We will keep this price for {QUOTE_VALID_DAYS} days.</p>
          {saveFailed && (
            <p className="error" role="alert">
              We could not save your quote. Please try again.
            </p>
          )}
          <button type="button" aria-disabled={isSaving} onClick={save}>
            {isSaving ? 'Saving your quote…' : 'Save this quote'}
          </button>
          <p className="visually-hidden" role="status">
            {isSaving ? 'Saving your quote' : ''}
          </p>
        </>
      )}
      <button
        type="button"
        className="secondary"
        aria-disabled={isSaving}
        onClick={() => {
          // Leaving while saving would open the saved quote on top of the form.
          if (!isSaving) onChangeAnswers();
        }}
      >
        Change my answers
      </button>
    </>
  );
}
