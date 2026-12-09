// The class ending: one sheet of numbers, then the mountain, then one comparison.

export const LIFE_PHASES = ["one", "ten", "hundred", "averages", "calc", "close"];

function mean(rows, pick) {
  if (!rows.length) return 0;
  return rows.reduce((sum, row) => sum + (pick(row) || 0), 0) / rows.length;
}

export function dollars(n) {
  const v = Math.round(n || 0);
  const sign = v < 0 ? "-" : "";
  return `${sign}$${Math.abs(v).toLocaleString("en-US")}`;
}

function yearlySavings(life) {
  const years = life?.years || 0;
  if (years <= 0) return 0;
  return (life.contributed || 0) / years;
}

export function medianOf(rows, pick) {
  const vals = (rows || []).map(pick).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (!vals.length) return 0;
  const mid = Math.floor(vals.length / 2);
  return vals.length % 2 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2;
}

export function teamSheet(run) {
  const lives = run?.lives || [];
  const n = lives.length || 1;
  const retired = lives.filter((life) => life.reached68);
  return {
    income: mean(lives, (life) => life.income),
    savings: mean(lives, yearlySavings),
    survive: lives.filter((life) => life.reached68).length / n,
    years: retired.length ? mean(retired, (life) => life.retirementYears || 0) : 0,
    rate: mean(lives, (life) => life.compound || 0),
  };
}

// One cash per life per age, first point wins. The line is that mean, negatives included.
export function meanCashByAge(lives) {
  const bins = new Map();
  for (const life of lives || []) {
    const seen = new Set();
    for (const point of life.curve || []) {
      const age = point.age | 0;
      if (seen.has(age)) continue;
      seen.add(age);
      const cash = Number(point.cash);
      if (!Number.isFinite(cash)) continue;
      const bin = bins.get(age) || { sum: 0, n: 0 };
      bin.sum += cash;
      bin.n += 1;
      bins.set(age, bin);
    }
  }
  return [...bins.keys()].sort((a, b) => a - b).map((age) => {
    const bin = bins.get(age);
    return { age, cash: bin.sum / bin.n };
  });
}

export function averageCurve(lives) {
  const bins = new Map();
  for (const life of lives || []) {
    const seen = new Set();
    for (const point of life.curve || []) {
      const age = point.age | 0;
      if (seen.has(age)) continue;
      seen.add(age);
      const bin = bins.get(age) || { sum: 0, n: 0 };
      bin.sum += Math.max(0, point.cash || 0);
      bin.n += 1;
      bins.set(age, bin);
    }
  }
  return [...bins.keys()].sort((a, b) => a - b).map((age) => ({
    age,
    cash: bins.get(age).sum / bins.get(age).n,
  }));
}

function share(lives, key) {
  if (!lives.length) return 0;
  return lives.filter((life) => life[key]).length / lives.length;
}

export function choiceAverages(lives) {
  const rows = lives || [];
  const pct = (key) => `${Math.round(share(rows, key) * 100)}%`;
  return [
    `Studied first: ${pct("studied")}`,
    `Bought health insurance: ${pct("healthCover")}`,
    `Bought property insurance: ${pct("propertyCover")}`,
    `Bet in the market: ${pct("bet")}`,
    `Lent money: ${pct("lend")}`,
    `Owned a home: ${pct("own")}`,
    "While working, accumulated savings are the pay they set aside, compounded each year.",
    "After 68, they spend accumulated savings down. That is the fall in the line.",
  ];
}

export function meanMultiple(sector, lives) {
  const rows = lives || [];
  if (!rows.length) return 0;
  return rows.reduce((sum, life) => sum + lifeMultiple(sector, life), 0) / rows.length;
}

export function lifeMultiple(sector, life) {
  const start = life?.startPay || 0;
  if (!(start > 0)) return 0;
  if (sector === "health") return life.reached68 ? (life.cashAt68 || 0) / start : 0;
  if (sector === "frugality") return (life.cash || 0) / start;
  return (life.spendPV || 0) / start;
}

export function livesAtLeast(sector, lives, multiple) {
  return (lives || []).filter((life) => lifeMultiple(sector, life) >= multiple - 1e-9).length;
}

export const GOAL_MARK = { health: 10, frugality: 3, prestige: 20 };

export function studentCalc(sector, run) {
  const lives = run?.lives || [];
  const n = lives.length || 1;
  const reached = lives.filter((life) => life.clear).length;
  if (sector === "health") {
    const alive = lives.filter((life) => life.reached68);
    const times = medianOf(alive, (life) => lifeMultiple("health", life));
    const cash = medianOf(alive, (life) => life.cashAt68);
    return {
      title: "The count",
      lines: [
        "A life succeeds when it is alive at 68 and savings then are at least 10 times starting salary.",
        `Among those alive at 68, median savings were ${dollars(cash)}.`,
        `The median is ${times.toFixed(1)} times starting salary. The bar is 10.`,
        `${reached} of ${n} cleared it.`,
      ],
    };
  }
  if (sector === "frugality") {
    const times = medianOf(lives, (life) => lifeMultiple("frugality", life));
    const cash = medianOf(lives, (life) => life.cash);
    return {
      title: "The count",
      lines: [
        "A life succeeds when accumulated savings at death are at least 3 times starting income.",
        `Median accumulated savings at death were ${dollars(cash)}.`,
        `The median is ${times.toFixed(1)} times starting income. The bar is 3.`,
        `${reached} of ${n} cleared it.`,
      ],
    };
  }
  const multiple = medianOf(lives, (life) => lifeMultiple("prestige", life));
  return {
    title: "The count",
    lines: [
      "Count lifetime spending, discounted to age 18.",
      "Divide by starting salary. A life succeeds at 20 times or more.",
      `The median multiple was ${multiple.toFixed(1)}. ${reached} of ${n} cleared 20.`,
    ],
  };
}

export function closingLine(sector, lives) {
  const rows = lives || [];
  const win = rows.filter((life) => life.clear);
  const lose = rows.filter((life) => !life.clear);
  const winMean = (key) => (win.length ? mean(win, (life) => life[key]) : 0);
  const loseMean = (key) => (lose.length ? mean(lose, (life) => life[key]) : 0);
  if (sector === "health") {
    const gap = Math.round(winMean("finalAge") - loseMean("finalAge"));
    const age = Math.round(winMean("finalAge"));
    return {
      line: `Those who succeeded lived ${gap} years longer than the others on average.`,
      box: `Average age at death ${age}`,
    };
  }
  if (sector === "frugality") {
    const gap = winMean("cash") - loseMean("cash");
    const multiple = win.length
      ? mean(win, (life) => (life.salary > 0 ? life.cash / life.salary : 0))
      : 0;
    return {
      line: `Those who succeeded had saved ${dollars(gap)} more at death.`,
      box: `Average at death ${multiple.toFixed(1)}× pay`,
    };
  }
  const gap = winMean("spendPV") - loseMean("spendPV");
  const multiple = winMean("spendMultiple");
  return {
    line: `Those who succeeded had spent ${dollars(gap)} more, in dollars at age 18.`,
    box: `Average spent ${multiple.toFixed(1)}× pay`,
  };
}

// One marker per life that cleared. Misses are not in this list.
export function successMarkers(sector, lives) {
  const icon = sector === "frugality" ? "bank" : sector === "prestige" ? "medal" : "heart";
  return (lives || []).filter((life) => life.clear).map((life) => {
    if (sector === "prestige") {
      return { age: life.finalAge || 18, value: life.spendPV || 0, icon };
    }
    if (sector === "frugality") {
      return { age: life.finalAge || 18, value: life.cash || 0, icon };
    }
    return { age: 68, value: life.cashAt68 || 0, icon };
  });
}
