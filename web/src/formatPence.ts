/** Turns whole pence into text, for example 1250 into "£12.50" and -350 into "-£3.50". */
export function formatPence(pence: number): string {
  const sign = pence < 0 ? '-' : '';
  return `${sign}£${(Math.abs(pence) / 100).toFixed(2)}`;
}
