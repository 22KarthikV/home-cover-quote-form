import { QUOTE_VALID_DAYS, type Answers, type ErrorCode, type Quote } from '@home-cover/shared';
import { useEffect, useState } from 'react';
import { fetchQuote, RequestError } from '../api.ts';
import { COVER_LEVEL_OPTIONS, EXCESS_OPTIONS, HOME_TYPE_OPTIONS } from '../options.ts';
import { useHeadingFocus } from '../useHeadingFocus.ts';
import { Breakdown, MonthlyPrice } from './PriceSummary.tsx';

type Screen =
  | { name: 'loading' }
  | { name: 'quote'; quote: Quote }
  | { name: 'expired' }
  | { name: 'not-found' }
  | { name: 'error' };

/** Loads a saved quote and shows it, or says why it cannot be shown. */
export function SavedQuote({ quoteId }: { quoteId: string }) {
  const [screen, setScreen] = useState<Screen>({ name: 'loading' });
  const [attempt, setAttempt] = useState(1);
  const container = useHeadingFocus(screen.name);

  // Loads the quote when the page opens, and again each time "Try again" adds an attempt.
  useEffect(() => {
    let ignore = false;
    fetchQuote(quoteId)
      .then((quote): Screen => ({ name: 'quote', quote }))
      .catch((error: unknown) => screenForError(error))
      .then((newScreen) => {
        if (!ignore) setScreen(newScreen);
      });
    return () => {
      ignore = true;
    };
  }, [quoteId, attempt]);

  function tryAgain() {
    setScreen({ name: 'loading' });
    setAttempt(attempt + 1);
  }

  return (
    <div ref={container}>
      {screen.name === 'loading' && (
        <>
          <h1 tabIndex={-1}>Your saved quote</h1>
          <p role="status">Opening your quote…</p>
        </>
      )}

      {screen.name === 'quote' && <QuoteDetails quote={screen.quote} />}

      {screen.name === 'expired' && (
        <>
          <h1 tabIndex={-1}>This quote has expired</h1>
          <p>We keep a price for {QUOTE_VALID_DAYS} days. Get a new quote to see today’s price.</p>
          <NewQuoteLink />
        </>
      )}

      {screen.name === 'not-found' && (
        <>
          <h1 tabIndex={-1}>We cannot find this quote</h1>
          <p>Check that you have the whole link, or get a new quote.</p>
          <NewQuoteLink />
        </>
      )}

      {screen.name === 'error' && (
        <>
          <h1 tabIndex={-1}>Sorry, something went wrong</h1>
          <p>We could not open your quote. Please try again.</p>
          <button type="button" onClick={tryAgain}>
            Try again
          </button>
          <NewQuoteLink secondary />
        </>
      )}
    </div>
  );
}

function screenForError(error: unknown): Screen {
  const code: ErrorCode | undefined = error instanceof RequestError ? error.code : undefined;
  if (code === 'quote_expired') return { name: 'expired' };
  // invalid_input means the ID in the link is not a possible quote ID.
  if (code === 'not_found' || code === 'invalid_input') return { name: 'not-found' };
  return { name: 'error' };
}

function QuoteDetails({ quote }: { quote: Quote }) {
  const savedUntil = new Date(quote.expiresAt).toLocaleDateString('en-GB', { dateStyle: 'long' });

  return (
    <>
      <h1 tabIndex={-1}>Your saved quote</h1>
      <p>Brand: {brandName(quote.brand)}</p>
      <MonthlyPrice pence={quote.monthlyPricePence} />
      <p>This price is saved until {savedUntil}.</p>

      <h2>Keep this link to open your quote again</h2>
      <p className="quote-link">{window.location.href}</p>

      <Breakdown lines={quote.breakdown} totalPence={quote.monthlyPricePence} />
      <AnswerList answers={quote.answers} />
      <NewQuoteLink brand={quote.brand} secondary />
    </>
  );
}

function AnswerList({ answers }: { answers: Answers }) {
  const rows = [
    ['Boiler age', boilerAge(answers.boilerAgeYears)],
    ['Home type', HOME_TYPE_OPTIONS.find(({ value }) => value === answers.homeType)?.label],
    ['Cover level', COVER_LEVEL_OPTIONS.find(({ value }) => value === answers.coverLevel)?.label],
    ['Excess per claim', EXCESS_OPTIONS.find(({ value }) => value === answers.excessPence)?.label],
  ];
  return (
    <>
      <h2>Your answers</h2>
      <dl className="rows">
        {rows.map(([question, answer]) => (
          <div key={question}>
            <dt>{question}</dt>
            <dd>{answer}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** Starts again with the same brand. Without one, the web app uses its default brand. */
function NewQuoteLink({ brand, secondary = false }: { brand?: string; secondary?: boolean }) {
  return (
    <a
      className={secondary ? 'button secondary' : 'button'}
      href={brand ? `/?brand=${brand}` : '/'}
    >
      Get a new quote
    </a>
  );
}

function boilerAge(years: number) {
  if (years === 0) return 'Less than a year';
  return years === 1 ? '1 year' : `${years} years`;
}

/** Turns "example-brand" into "Example brand". */
function brandName(brand: string) {
  const words = brand.replaceAll('-', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
