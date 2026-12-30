import {
  answersSchema,
  EXCESS_OPTIONS_PENCE,
  type Answers,
  type COVER_LEVELS,
  type HOME_TYPES,
} from '@home-cover/shared';
import { useState, type ChangeEvent, type SubmitEvent } from 'react';

type QuestionName = keyof Answers;
type Errors = Partial<Record<QuestionName, string>>;

interface Option {
  value: string | number;
  label: string;
  description?: string;
}

// "satisfies" makes TypeScript complain if a choice is spelt differently from the shared list.
const HOME_TYPE_OPTIONS = [
  { value: 'flat', label: 'Flat' },
  { value: 'terraced', label: 'Terraced house' },
  { value: 'semi-detached', label: 'Semi-detached house' },
  { value: 'detached', label: 'Detached house' },
] satisfies (Option & { value: (typeof HOME_TYPES)[number] })[];

const COVER_LEVEL_OPTIONS = [
  { value: 'boiler', label: 'Boiler only', description: 'Repairs to your boiler.' },
  {
    value: 'boiler-and-heating',
    label: 'Boiler and heating',
    description: 'Your boiler, plus radiators and heating pipes.',
  },
  {
    value: 'full-home',
    label: 'Full home',
    description: 'Boiler and heating, plus plumbing and electrics.',
  },
] satisfies (Option & { value: (typeof COVER_LEVELS)[number] })[];

const EXCESS_OPTIONS = EXCESS_OPTIONS_PENCE.map((pence) => ({
  value: pence,
  label: `£${pence / 100}`,
}));

/** What to say when an answer is missing or wrong, in the order the questions appear. */
const ERROR_MESSAGES: Record<QuestionName, string> = {
  boilerAgeYears: 'Enter your boiler’s age as a whole number from 0 to 100',
  homeType: 'Choose the type of home you have',
  coverLevel: 'Choose a level of cover',
  excessPence: 'Choose how much excess you would pay',
};
const QUESTION_NAMES = Object.keys(ERROR_MESSAGES) as QuestionName[];

interface QuoteFormProps {
  onSubmit: (answers: Answers) => void;
  isLoading: boolean;
  /** Fills the form in when someone comes back to change their answers. */
  initialAnswers?: Answers | undefined;
}

/** Asks the 4 questions, checks the answers and passes them on. */
export function QuoteForm({ onSubmit, isLoading, initialAnswers }: QuoteFormProps) {
  const [errors, setErrors] = useState<Errors>({});

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const parsed = answersSchema.safeParse({
      boilerAgeYears: toNumber(data.get('boilerAgeYears')),
      homeType: data.get('homeType'),
      coverLevel: data.get('coverLevel'),
      excessPence: toNumber(data.get('excessPence')),
    });
    if (parsed.success) {
      setErrors({});
      onSubmit(parsed.data);
      return;
    }

    const wrongNames = QUESTION_NAMES.filter((name) =>
      parsed.error.issues.some((issue) => issue.path[0] === name),
    );
    setErrors(Object.fromEntries(wrongNames.map((name) => [name, ERROR_MESSAGES[name]])));
    form.querySelector<HTMLInputElement>(`[name="${wrongNames[0]}"]`)?.focus();
  }

  /** Runs when any answer changes, and removes that question's error. */
  function handleChange(event: ChangeEvent<HTMLFormElement>) {
    const { name } = event.target as unknown as HTMLInputElement;
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  return (
    <form noValidate onSubmit={handleSubmit} onChange={handleChange}>
      <div className="question">
        <label className="question-title" htmlFor="boilerAgeYears">
          How old is your boiler, in years?
        </label>
        <p className="hint" id="boilerAgeYears-hint">
          Enter 0 if it is less than a year old.
        </p>
        <ErrorMessage name="boilerAgeYears" message={errors.boilerAgeYears} />
        <input
          type="number"
          inputMode="numeric"
          id="boilerAgeYears"
          name="boilerAgeYears"
          min={0}
          max={100}
          step={1}
          required
          autoComplete="off"
          defaultValue={initialAnswers?.boilerAgeYears}
          aria-invalid={errors.boilerAgeYears !== undefined}
          aria-describedby={describedBy('boilerAgeYears', true, errors.boilerAgeYears)}
        />
      </div>

      <RadioQuestion
        name="homeType"
        title="What type of home do you have?"
        options={HOME_TYPE_OPTIONS}
        initialValue={initialAnswers?.homeType}
        error={errors.homeType}
      />
      <RadioQuestion
        name="coverLevel"
        title="What level of cover do you want?"
        options={COVER_LEVEL_OPTIONS}
        initialValue={initialAnswers?.coverLevel}
        error={errors.coverLevel}
      />
      <RadioQuestion
        name="excessPence"
        title="How much excess would you pay per claim?"
        hint="Excess is the part of each repair bill that you pay yourself."
        options={EXCESS_OPTIONS}
        initialValue={initialAnswers?.excessPence}
        error={errors.excessPence}
      />

      {/* aria-disabled, unlike disabled, keeps keyboard focus on the button while loading. */}
      <button type="submit" aria-disabled={isLoading}>
        {isLoading ? 'Getting your price…' : 'Get my price'}
      </button>
      <p className="visually-hidden" role="status">
        {isLoading ? 'Getting your price' : ''}
      </p>
    </form>
  );
}

interface RadioQuestionProps {
  name: QuestionName;
  title: string;
  hint?: string;
  options: Option[];
  initialValue: string | number | undefined;
  error: string | undefined;
}

function RadioQuestion({ name, title, hint, options, initialValue, error }: RadioQuestionProps) {
  return (
    <fieldset
      className="question"
      role="radiogroup"
      aria-required
      aria-invalid={error !== undefined}
      aria-describedby={describedBy(name, hint !== undefined, error)}
    >
      <legend className="question-title">{title}</legend>
      {hint && (
        <p className="hint" id={`${name}-hint`}>
          {hint}
        </p>
      )}
      <ErrorMessage name={name} message={error} />
      {options.map((option) => (
        <label className="option" key={option.value}>
          <input
            type="radio"
            name={name}
            value={option.value}
            defaultChecked={option.value === initialValue}
          />
          <span>
            {option.label}
            {option.description && <span className="hint"> {option.description}</span>}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function ErrorMessage({ name, message }: { name: QuestionName; message: string | undefined }) {
  if (!message) return null;
  return (
    <p className="error" id={`${name}-error`}>
      {message}
    </p>
  );
}

/** Lists the ids of the hint and error, so screen readers read them out with the question. */
function describedBy(name: QuestionName, hasHint: boolean, error: string | undefined) {
  const ids = [hasHint && `${name}-hint`, error && `${name}-error`].filter(Boolean);
  return ids.join(' ') || undefined;
}

/** Number('') and Number(null) are both 0, so an unanswered question must be caught first. */
function toNumber(value: FormDataEntryValue | null) {
  return value ? Number(value) : undefined;
}
