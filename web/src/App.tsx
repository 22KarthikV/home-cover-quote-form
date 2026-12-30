import { DISCLAIMER } from '@home-cover/shared';
import { QuoteForm } from './components/QuoteForm.tsx';

/** Will choose between the form, the price and the saved quote page. */
export function App() {
  return (
    <>
      <main>
        <h1>Home Cover Quote</h1>
        <QuoteForm onSubmit={() => {}} />
      </main>
      <footer>{DISCLAIMER}</footer>
    </>
  );
}
