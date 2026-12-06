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

export function teamSheet(run) {
  const lives = run?.lives || [];
  const n = lives.length || 1;
  const retired = lives.filter((life) => life.reached68);
  return {
    income: mean(lives, (life) => life.income),
    savings: mean(lives, (life) => life.cash),
    survive: lives.filter((life) => life.reached68).length / n,
    years: retired.length ? mean(retired, (life) => life.retirementYears || 0) : 0,
    rate: mean(lives, (life) => life.compound || 0),
  };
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
    "While working, the pile is pay they saved, compounded each year.",
    "After 68, they spend the pile down. That is the fall in the line.",
  ];
}

export function studentCalc(sector, run) {
  const lives = run?.lives || [];
  const n = lives.length || 1;
  const reached = lives.filter((life) => life.clear).length;
  if (sector === "health") {
    const alive = lives.filter((life) => life.reached68);
    const pile = alive.length ? mean(alive, (life) => life.cashAt68) : 0;
    const pay = alive.length ? mean(alive, (life) => life.salary) : 0;
    const times = pay > 0 ? pile / pay : 0;
    return {
      title: "The count",
      lines: [
        "A life succeeds when it is alive at 68 and savings that year are at least 10 times pay.",
        `Among those alive at 68, the average pile was ${dollars(pile)} and pay was ${dollars(pay)}.`,
        `That is ${times.toFixed(1)} times pay. The bar is 10.`,
        `${reached} of ${n} cleared it.`,
      ],
    };
  }
  if (sector === "frugality") {
    const pile = mean(lives, (life) => life.cash);
    const pay = mean(lives, (life) => life.salary);
    const times = pay > 0 ? pile / pay : 0;
    return {
      title: "The count",
      lines: [
        "A life succeeds when savings at death are at least 3 times that year's pay.",
        `The average pile at death was ${dollars(pile)}. Average pay was ${dollars(pay)}.`,
        `That is ${times.toFixed(1)} times pay. The bar is 3.`,
        `${reached} of ${n} cleared it.`,
      ],
    };
  }
  const multiple = mean(lives, (life) => life.spendMultiple);
  return {
    title: "The count",
    lines: [
      "Add up spending each year. Discount it back to age 18 at 4% a year.",
      "Divide that present value by average yearly pay.",
      "A life succeeds at 13 times or more.",
      `The average multiple was ${multiple.toFixed(1)}. ${reached} of ${n} cleared 13.`,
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
    return {
      line: `Those who succeeded had saved ${dollars(gap)} more at death.`,
      box: "",
    };
  }
  const gap = winMean("spendPV") - loseMean("spendPV");
  return {
    line: `Those who succeeded had spent ${dollars(gap)} more, in dollars at age 18.`,
    box: "",
  };
}
