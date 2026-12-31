// How a triangle dot plays Life$pan+. Corners are the stated habits.
// An interior dot blends those probabilities by its barycentric weights.

export const STUDY = { health: 0.5, prestige: 0.7, frugality: 0.3 };
export const STOCK_SHARE = { health: 0.12, prestige: 0.85, frugality: 0.05 };

function weights(point) {
  const h = Math.max(0, point?.h || 0);
  const w = Math.max(0, point?.w || 0);
  const f = Math.max(0, point?.f || 0);
  const sum = h + w + f || 1;
  return { h: h / sum, w: w / sum, f: f / sum };
}

function mix(point, health, prestige, frugality) {
  const { h, w, f } = weights(point);
  return health * h + prestige * w + frugality * f;
}

export function choicePlan(point) {
  return {
    study: mix(point, STUDY.health, STUDY.prestige, STUDY.frugality),
    healthCover: mix(point, 1, 0, 0),
    propertyCover: mix(point, 1, 0, 0),
    own: mix(point, 0, 1, 0),
    course: mix(point, 0.5, 0, 1),
    stock: mix(point, 0.5, 0.9, 0.35),
    stockShare: mix(point, STOCK_SHARE.health, STOCK_SHARE.prestige, STOCK_SHARE.frugality),
    cards: mix(point, 0.6, 0.15, 0.9),
    lend: mix(point, 0.4, 0.2, 0.75),
    lendShare: mix(point, 0.1, 0.25, 0.08),
    operation: mix(point, 0.9, 0.2, 0.7),
  };
}

export function wants(plan, rng, id) {
  const p = {
    course: plan.course,
    market: plan.stock,
    move: plan.cards,
    venture: plan.lend,
    "quiet-56": plan.operation,
    home: plan.own,
  }[id];
  if (p == null) return rng() < 0.5;
  return rng() < p;
}

export function choiceOptions(plan, state) {
  const space = state.pendingChoiceId;
  const cash = Math.max(0, Math.floor(state.cash || 0));
  if (space === "market") {
    const stake = Math.min(cash, Math.max(500, Math.round(cash * plan.stockShare)));
    return cash >= 500 ? { from: "savings", amount: stake } : { from: "savings", amount: 0 };
  }
  if (space === "venture") {
    const amount = Math.min(cash, Math.max(1, Math.round(cash * plan.lendShare)));
    return cash >= 1 ? { from: "savings", amount } : { from: "savings", amount: 0 };
  }
  return null;
}
