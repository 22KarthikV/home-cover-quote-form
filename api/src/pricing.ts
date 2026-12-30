import type { Answers, BreakdownLine, PriceResult, Rules } from '@home-cover/shared';

/** Works out the monthly price and breakdown, or says why cover is not offered. */
export function calculatePrice(answers: Answers, rules: Rules): PriceResult {
  // Bands go from youngest to oldest, so the first one that fits is the right one.
  const band = rules.boilerAgeBands.find((b) => answers.boilerAgeYears <= b.maxAgeYears);
  if (!band) {
    const lastMax = rules.boilerAgeBands.at(-1)!.maxAgeYears;
    return {
      status: 'declined',
      reason: 'boiler-too-old',
      message: `Sorry, we cannot offer cover because your boiler is more than ${lastMax} years old.`,
    };
  }

  const breakdown: BreakdownLine[] = [
    { label: 'Base price', amountPence: rules.baseMonthlyPence },
    { label: 'Boiler age', amountPence: band.addPence },
    { label: 'Home type', amountPence: rules.homeTypeAddPence[answers.homeType] },
    { label: 'Cover level', amountPence: rules.coverLevelAddPence[answers.coverLevel] },
    // rulesSchema makes sure there is an amount for every excess choice.
    { label: 'Excess', amountPence: rules.excessAddPence[String(answers.excessPence)]! },
  ];
  const monthlyPricePence = breakdown.reduce((sum, line) => sum + line.amountPence, 0);
  return { status: 'offered', monthlyPricePence, breakdown };
}
