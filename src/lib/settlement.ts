// The arithmetic behind the settlement calculator. Money is whole cents, so nothing drifts, and the pieces always add up
// to the net to the cent. This is a planning tool: share systems differ boat to boat, and a crew agreement overrides it.
//
//   net      = gross - shared expenses (what comes off the top before anyone is paid)
//   skipper  = skipperPct of net, taken first (0 when the skipper is just a crew member with shares)
//   percent: the boat takes boatPct of net; the crew split what is left in proportion to their shares
//   shares:  the boat counts as boatShares shares alongside the crew, and every share is worth the same
//   each person's take-home = their cut - their own charges (advances, grocery bills, lost gear)

export type Method = 'percent' | 'shares';

export interface SettlementInput {
  grossCents: number;
  expenseCents: number[];
  method: Method;
  boatPct: number;
  boatShares: number;
  skipperPct: number;
  crew: { id: string; shares: number; chargesCents: number }[];
}

export interface SettlementResult {
  netCents: number;
  expensesCents: number;
  boatCents: number;
  skipperCents: number;
  crew: { id: string; cutCents: number; chargesCents: number; takeHomeCents: number }[];
  warnings: string[];
}

// Splits `total` cents in proportion to `weights`, giving the leftover cents to the largest remainders so the parts sum exactly.
export function splitCents(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (total <= 0 || sum <= 0) return weights.map(() => 0);
  const exact = weights.map((w) => (total * w) / sum);
  const parts = exact.map(Math.floor);
  let left = total - parts.reduce((a, b) => a + b, 0);
  const order = exact.map((x, i) => ({ i, r: x - Math.floor(x) })).sort((a, b) => b.r - a.r || a.i - b.i);
  for (const { i } of order) { if (left <= 0) break; parts[i] += 1; left -= 1; }
  return parts;
}

// Reads "$1,234.50" or "1234.5" as whole cents; blank is 0; anything else (or a negative) is NaN.
export function parseMoney(text: string): number {
  const t = text.replace(/[$,\s]/g, '');
  if (t === '') return 0;
  if (!/^\d*\.?\d{0,2}$/.test(t) || t === '.') return NaN;
  return Math.round(parseFloat(t) * 100);
}

// A plain number such as a percent or a share count; blank is 0; negatives and junk are NaN.
export function parseNumber(text: string): number {
  const t = text.trim().replace(/%$/, '');
  if (t === '') return 0;
  return /^\d*\.?\d+$/.test(t) || /^\d+\.$/.test(t) ? parseFloat(t) : NaN;
}

export function settle(input: SettlementInput): SettlementResult {
  const warnings: string[] = [];
  const expensesCents = input.expenseCents.reduce((a, b) => a + b, 0);
  const rawNet = input.grossCents - expensesCents;
  const netCents = Math.max(rawNet, 0);
  if (rawNet < 0) warnings.push('Expenses are more than the gross, so there is nothing to share. Charges below still apply.');

  const skipperPct = Math.min(Math.max(input.skipperPct, 0), 100);
  const boatPct = Math.min(Math.max(input.boatPct, 0), 100);
  if (input.method === 'percent' && skipperPct + boatPct > 100) warnings.push('The skipper and boat percentages add up to more than 100%.');

  const skipperCents = Math.round((netCents * skipperPct) / 100);
  const afterSkipper = netCents - skipperCents;
  const shares = input.crew.map((c) => Math.max(c.shares, 0));
  const crewShareTotal = shares.reduce((a, b) => a + b, 0);

  let boatCents: number;
  let cuts: number[];
  if (input.method === 'percent') {
    boatCents = Math.min(Math.round((afterSkipper * boatPct) / 100), afterSkipper);
    cuts = splitCents(afterSkipper - boatCents, shares);
    if (crewShareTotal === 0 && afterSkipper - boatCents > 0) warnings.push('Nobody has a share, so the crew part is not paid to anyone.');
  } else {
    const boatShares = Math.max(input.boatShares, 0);
    const parts = splitCents(afterSkipper, [boatShares, ...shares]);
    boatCents = parts[0];
    cuts = parts.slice(1);
    if (boatShares + crewShareTotal === 0 && afterSkipper > 0) warnings.push('Nobody has a share, so there is nothing to split.');
  }

  return {
    netCents, expensesCents, boatCents, skipperCents,
    crew: input.crew.map((c, i) => ({ id: c.id, cutCents: cuts[i], chargesCents: c.chargesCents, takeHomeCents: cuts[i] - c.chargesCents })),
    warnings,
  };
}

export const money = (cents: number) =>
  `${cents < 0 ? '-' : ''}$${(Math.abs(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
