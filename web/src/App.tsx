import { brandSchema, DISCLAIMER, type Answers, type PriceResult } from '@home-cover/shared';
import { useEffect, useRef, useState } from 'react';
import { fetchPrice } from './api.ts';
import { PriceSummary } from './components/PriceSummary.tsx';
import { QuoteForm } from './components/QuoteForm.tsx';

/** The brand comes from `?brand=` or the default setting. It is undefined if neither is usable. */
const brand = brandSchema.safeParse(
  new URLSearchParams(window.location.search).get('brand') || import.meta.env.VITE_DEFAULT_BRAND,
).data;

/** Every page shares this frame, so the disclaimer is always there. */
export function App() {
  return (
    <>
      <main>{brand ? <QuoteJourney brand={brand} /> : <MissingBrand />}</main>
      <footer>{DISCLAIMER}</footer>
    </>
  );
}

function MissingBrand() {
  return (
    <>
      <h1>We cannot show this page</h1>
      <p>The link does not say which brand to use. Check the link and try again.</p>
    </>
  );
}

type Screen =
  { name: 'form'; isLoading: boolean } | { name: 'price'; result: PriceResult } | { name: 'error' };

/** Moves between the form, the price and the error screen. */
function QuoteJourney({ brand }: { brand: string }) {
  const [screen, setScreen] = useState<Screen>({ name: 'form', isLoading: false });
  const [answers, setAnswers] = useState<Answers>();

  // Move focus to the new heading, so keyboard and screen reader users know the screen changed.
  // The first screen is left alone.
  const container = useRef<HTMLDivElement>(null);
  const focusedScreen = useRef(screen.name);
  useEffect(() => {
    if (focusedScreen.current === screen.name) return;
    focusedScreen.current = screen.name;
    container.current?.querySelector('h1')?.focus();
  }, [screen.name]);

  async function getPrice(newAnswers: Answers) {
    setAnswers(newAnswers);
    setScreen({ name: 'form', isLoading: true });
    try {
      const result = await fetchPrice({ brand, answers: newAnswers });
      setScreen({ name: 'price', result });
    } catch {
      setScreen({ name: 'error' });
    }
  }

  const changeAnswersButton = (
    <button
      type="button"
      className="secondary"
      onClick={() => setScreen({ name: 'form', isLoading: false })}
    >
      Change my answers
    </button>
  );

  return (
    <div ref={container}>
      {screen.name === 'form' && (
        <>
          <h1 tabIndex={-1}>Home Cover Quote</h1>
          <p>Answer 4 questions to see a monthly price for boiler cover.</p>
          <QuoteForm onSubmit={getPrice} isLoading={screen.isLoading} initialAnswers={answers} />
        </>
      )}

      {screen.name === 'price' && (
        <>
          <PriceSummary result={screen.result} />
          {changeAnswersButton}
        </>
      )}

      {screen.name === 'error' && answers && (
        <>
          <h1 tabIndex={-1}>Sorry, something went wrong</h1>
          <p>We could not get your price. Your answers are still here.</p>
          <button type="button" onClick={() => getPrice(answers)}>
            Try again
          </button>
          {changeAnswersButton}
        </>
      )}
    </div>
  );
}
