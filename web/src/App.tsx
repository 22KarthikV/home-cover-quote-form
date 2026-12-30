import { brandSchema, DISCLAIMER, type Answers, type PriceResult } from '@home-cover/shared';
import { useState } from 'react';
import { fetchPrice, RequestError } from './api.ts';
import { PriceScreen } from './components/PriceScreen.tsx';
import { QuoteForm } from './components/QuoteForm.tsx';
import { SavedQuote } from './components/SavedQuote.tsx';
import { useHeadingFocus } from './useHeadingFocus.ts';

const params = new URLSearchParams(window.location.search);
const quoteId = params.get('quote');
/** The brand comes from `?brand=` or the default setting. It is undefined if neither is usable. */
const brand = brandSchema.safeParse(params.get('brand') || import.meta.env.VITE_DEFAULT_BRAND).data;

/** Every page shares this frame, so the disclaimer is always there. */
export function App() {
  return (
    <>
      <main>
        <Page />
      </main>
      <footer>{DISCLAIMER}</footer>
    </>
  );
}

/** The page address decides what to show. */
function Page() {
  if (quoteId) return <SavedQuote quoteId={quoteId} />;
  if (brand) return <QuoteJourney brand={brand} />;
  return <BadBrand />;
}

function BadBrand() {
  return (
    <>
      <h1 tabIndex={-1}>We cannot show this page</h1>
      <p>This link does not have a brand we can use. Check the link and try again.</p>
    </>
  );
}

type Screen =
  | { name: 'form'; isLoading: boolean }
  | { name: 'price'; result: PriceResult }
  | { name: 'bad-brand' | 'error' };

/** One press of "Get my price". Its key stops the same submission being saved twice. */
interface Submission {
  requestKey: string;
  answers: Answers;
}

/** Moves between the form, the price and the error screens. */
function QuoteJourney({ brand }: { brand: string }) {
  const [screen, setScreen] = useState<Screen>({ name: 'form', isLoading: false });
  const [submission, setSubmission] = useState<Submission>();
  const container = useHeadingFocus(screen.name);

  function submit(answers: Answers) {
    const newSubmission = { requestKey: crypto.randomUUID(), answers };
    setSubmission(newSubmission);
    getPrice(newSubmission);
  }

  async function getPrice({ answers }: Submission) {
    setScreen({ name: 'form', isLoading: true });
    try {
      const result = await fetchPrice({ brand, answers });
      setScreen({ name: 'price', result });
    } catch (error) {
      const isBadBrand = error instanceof RequestError && error.code === 'unknown_brand';
      setScreen({ name: isBadBrand ? 'bad-brand' : 'error' });
    }
  }

  function changeAnswers() {
    setScreen({ name: 'form', isLoading: false });
  }

  return (
    <div ref={container}>
      {screen.name === 'form' && (
        <>
          <h1 tabIndex={-1}>Home Cover Quote</h1>
          <p>Answer 4 questions to see a monthly price for boiler cover.</p>
          <QuoteForm
            onSubmit={submit}
            isLoading={screen.isLoading}
            initialAnswers={submission?.answers}
          />
        </>
      )}

      {screen.name === 'price' && submission && (
        <PriceScreen
          result={screen.result}
          request={{ brand, ...submission }}
          onChangeAnswers={changeAnswers}
        />
      )}

      {screen.name === 'bad-brand' && <BadBrand />}

      {screen.name === 'error' && submission && (
        <>
          <h1 tabIndex={-1}>Sorry, something went wrong</h1>
          <p>We could not get your price. Your answers are still here.</p>
          <button type="button" onClick={() => getPrice(submission)}>
            Try again
          </button>
          <button type="button" className="secondary" onClick={changeAnswers}>
            Change my answers
          </button>
        </>
      )}
    </div>
  );
}
