/** Answer key at 5%. Payments are end of year. */

export const RATE = 0.05;

export const ANCHORS = {
  insurance: 23138,
  savingsFuture: 664388,
  savingsPresent: 153725,
  annuity: 180768,
};

function pow(years) {
  return (1 + RATE) ** years;
}

export function insuranceValue(face = 1_000_000, share = 0.1, years = 30) {
  return (face * share) / pow(years);
}

export function savingsFuture(payment = 10_000, years = 30) {
  const growth = pow(years);
  return payment * ((growth - 1) / RATE);
}

export function savingsPresent(payment = 10_000, years = 30) {
  const growth = pow(years);
  return payment * ((1 - 1 / growth) / RATE);
}

export function annuityValue({
  premiumYears = 0,
  pay = 30_000,
  certainYears = 5,
  lastYear = 10,
  survive = 0.5,
} = {}) {
  let total = 0;
  for (let year = 1; year <= lastYear; year += 1) {
    const alive = year <= certainYears ? 1 : survive;
    total += (pay * alive) / pow(year);
  }
  return total - premiumYears;
}

export function closeness(guess, anchor) {
  const guessN = Number(guess);
  if (!Number.isFinite(guessN) || !anchor) return 0;
  const miss = Math.abs(guessN - anchor) / Math.abs(anchor);
  return Math.max(0, Math.round(100 * (1 - miss)));
}

const FORMULA = {
  insurance: [/10\s*%|0\.10|10 percent/i, /1,?000,?000|\$?1\s*m/i, /30/],
  savingsFuture: [/10,?000|\$?10\s*k/i, /30/, /future|fv/i],
  savingsPresent: [/10,?000|\$?10\s*k/i, /30/, /present|pv/i],
  annuity: [/30,?000|\$?30\s*k/i, /50\s*%|0\.5|half/i, /1,?000,?000|\$?1\s*m/i],
};

export function withinFive(guess, anchor) {
  const guessN = Number(guess);
  if (!Number.isFinite(guessN) || !anchor) return false;
  return Math.abs(guessN - anchor) / Math.abs(anchor) <= 0.05;
}

export function scoreAnswer(guess, anchor, formulaYes) {
  const points = closeness(guess, anchor);
  const bonus = formulaYes && withinFive(guess, anchor) ? 25 : 0;
  return { points, bonus, total: points + bonus };
}

export function formulaBonus(problem, text, guess) {
  const rules = FORMULA[problem];
  if (!rules || !text) return 0;
  const named = ANCHORS[problem];
  const close = closeness(guess, named) >= 95;
  const words = rules.every((rule) => rule.test(text));
  return close && words ? 25 : 0;
}
