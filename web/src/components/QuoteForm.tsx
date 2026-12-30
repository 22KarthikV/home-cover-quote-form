import type { Answers } from '@home-cover/shared';

interface QuoteFormProps {
  onSubmit: (answers: Answers) => void;
}

/** Will ask the 4 questions and pass the answers on. */
export function QuoteForm(_props: QuoteFormProps) {
  return <p>The quote form is not implemented yet.</p>;
}
