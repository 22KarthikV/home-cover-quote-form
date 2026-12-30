import { EXCESS_OPTIONS_PENCE, type COVER_LEVELS, type HOME_TYPES } from '@home-cover/shared';

/** One choice in the form. The saved quote page uses the same labels. */
export interface Option {
  value: string | number;
  label: string;
  description?: string;
}

// "satisfies" makes TypeScript complain if a choice is spelt differently from the shared list.
export const HOME_TYPE_OPTIONS = [
  { value: 'flat', label: 'Flat' },
  { value: 'terraced', label: 'Terraced house' },
  { value: 'semi-detached', label: 'Semi-detached house' },
  { value: 'detached', label: 'Detached house' },
] satisfies (Option & { value: (typeof HOME_TYPES)[number] })[];

export const COVER_LEVEL_OPTIONS = [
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

export const EXCESS_OPTIONS = EXCESS_OPTIONS_PENCE.map((pence) => ({
  value: pence,
  label: `£${pence / 100}`,
}));
