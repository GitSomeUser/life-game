import { ANCHORS, closeness, formulaBonus } from "./anchors.mjs";
import { countReached, populationReadout } from "./lives.mjs";

export const SCHOOLS = {
  blair: {
    id: "blair",
    name: "Montgomery Blair High School",
    short: "Blair",
    motto: "Crescens Scientia",
    mottoLine: "To expand knowledge",
    mascot: "Blazers",
    ink: "#f4efe4",
    gold: "#d6b25e",
    field: "#070707",
    school: "#9e1b32",
    schoolInk: "#f7f4ef",
  },
};

const PROBLEMS = [
  {
    id: "insurance",
    title: "Insurance",
    deal: "The price is the fair discount of a thin slice. It is not a fortune today.",
    good: true,
    prompt: "A benefit of $1,000,000 arrives in 30 years. The price is 10% of that million, discounted 30 years at 5%. What is the price today? Good deal or bad deal?",
    fields: [{ key: "insurance", label: "Price today", anchor: ANCHORS.insurance }],
  },
  {
    id: "savings",
    title: "Savings",
    deal: "Ten thousand a year for 30 years is worth about $154,000 today and about $664,000 later. The habit is the deal.",
    good: true,
    prompt: "Save $10,000 at the end of each year for 30 years at 5%. What is it worth in 30 years, and what is that stream worth today?",
    fields: [
      { key: "savingsFuture", label: "Worth in 30 years", anchor: ANCHORS.savingsFuture },
      { key: "savingsPresent", label: "Worth today", anchor: ANCHORS.savingsPresent },
    ],
  },
  {
    id: "annuity",
    title: "Annuity",
    deal: "The benefits are worth about $180,768. The premium is $1,000,000. That is a bad deal.",
    good: false,
    prompt: "Someone pays $1,000,000 for $30,000 a year. Half the buyers die at the end of year 5. Everyone is gone by the end of year 10. Discount at 5%. What are the benefits worth today? Good deal or bad deal?",
    fields: [{ key: "annuity", label: "Benefits today", anchor: ANCHORS.annuity }],
  },
];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function mountBlair(root, spec, hooks) {
  const school = SCHOOLS.blair;
  root.hidden = false;
  root.style.setProperty("--school", school.school);
  root.style.setProperty("--school-ink", school.schoolInk);
  let teams = 6;
  let step = 0;
  const answers = [];
  let revealed = false;
  let livesScore = [];

  const paint = () => {
    root.replaceChildren();
    const head = el("header", "blair-head");
    const mark = el("p", "blair-mark", school.short);
    const name = el("h1", "blair-name", school.name);
    const motto = el("p", "blair-motto", `${school.motto} · ${school.mottoLine}`);
    const mascot = el("p", "blair-mascot", school.mascot);
    head.append(mark, name, motto, mascot);
    root.append(head);

    if (step === 0) {
      const card = el("section", "blair-card");
      card.append(el("h2", null, "How many teams?"));
      card.append(el("p", null, "Six to ten. The school name sits in one place so another school can replace it."));
      const input = document.createElement("input");
      input.type = "number";
      input.min = "6";
      input.max = "10";
      input.value = String(teams);
      input.addEventListener("input", () => {
        teams = Math.min(10, Math.max(6, Number(input.value) || 6));
      });
      const go = el("button", "blair-go", "Start the three problems");
      go.type = "button";
      go.addEventListener("click", () => {
        teams = Math.min(10, Math.max(6, Number(input.value) || 6));
        answers.length = 0;
        for (let i = 0; i < teams; i += 1) {
          answers.push({ name: `Team ${i + 1}`, deal: {}, numbers: {}, formula: {} });
        }
        step = 1;
        paint();
      });
      card.append(input, go);
      root.append(card);
      return;
    }

    if (step >= 1 && step <= 3) {
      const problem = PROBLEMS[step - 1];
      const card = el("section", "blair-card");
      card.append(el("p", "blair-kicker", `Problem ${step} of 3`));
      card.append(el("h2", null, problem.title));
      card.append(el("p", null, problem.prompt));
      answers.forEach((team, index) => {
        const row = el("div", "blair-team");
        const name = document.createElement("input");
        name.value = team.name;
        name.setAttribute("aria-label", `Team ${index + 1} name`);
        name.addEventListener("input", () => {
          team.name = name.value || `Team ${index + 1}`;
        });
        row.append(name);
        for (const field of problem.fields) {
          const box = document.createElement("input");
          box.inputMode = "numeric";
          box.placeholder = field.label;
          box.value = team.numbers[field.key] || "";
          box.addEventListener("input", () => {
            team.numbers[field.key] = box.value.replace(/[^0-9]/g, "");
          });
          row.append(box);
        }
        const formula = document.createElement("input");
        formula.placeholder = "Formula, in words or symbols";
        formula.value = team.formula[problem.id] || "";
        formula.addEventListener("input", () => {
          team.formula[problem.id] = formula.value;
        });
        const deal = document.createElement("select");
        for (const [value, label] of [["", "Good or bad?"], ["good", "Good deal"], ["bad", "Bad deal"]]) {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = label;
          deal.append(option);
        }
        deal.value = team.deal[problem.id] || "";
        deal.addEventListener("change", () => {
          team.deal[problem.id] = deal.value;
        });
        row.append(formula, deal);
        card.append(row);
      });
      const next = el("button", "blair-go", step === 3 ? "Lock answers" : "Next problem");
      next.type = "button";
      next.addEventListener("click", () => {
        step += 1;
        paint();
      });
      card.append(next);
      root.append(card);
      return;
    }

    const card = el("section", "blair-card");
    card.append(el("h2", null, revealed ? "Scoreboard" : "Facilitator"));
    if (!revealed) {
      card.append(el("p", null, "Open the answers when the teams are done. The bonus needs the formula and a number within 5%."));
      const open = el("button", "blair-go", "Reveal");
      open.type = "button";
      open.addEventListener("click", () => {
        revealed = true;
        paint();
      });
      card.append(open);
    } else {
      for (const problem of PROBLEMS) {
        const block = el("div", "blair-reveal");
        block.append(el("h3", null, problem.title));
        block.append(el("p", problem.good ? "good" : "bad", problem.deal));
        for (const field of problem.fields) block.append(el("p", null, `${field.label}: ${field.anchor.toLocaleString("en-US")}`));
        card.append(block);
      }
      const board = el("ol", "blair-scores");
      const ranked = answers.map((team) => ({ team, score: blairScore(team) })).sort((a, b) => b.score - a.score);
      ranked.forEach((row, index) => {
        const li = el("li", index === 0 ? "winner" : "", `${row.team.name} · ${row.score}`);
        board.append(li);
      });
      card.append(board);
      const go = el("button", "blair-go", "Continue to Life$pan+");
      go.type = "button";
      go.addEventListener("click", () => {
        root.hidden = true;
        hooks.onContinue(ranked.map((row) => ({ name: row.team.name, blair: row.score })));
      });
      card.append(go);
    }
    root.append(card);
    if (revealed) root.append(populationPanel(spec, hooks, answers, livesScore, (next) => {
      livesScore = next;
    }));
  };

  paint();
}

function blairScore(team) {
  let score = 0;
  for (const problem of PROBLEMS) {
    const parts = problem.fields.map((field) => closeness(team.numbers[field.key], field.anchor));
    score += Math.round(parts.reduce((sum, n) => sum + n, 0) / parts.length);
    const formula = team.formula[problem.id] || "";
    const primary = problem.fields[0];
    score += formulaBonus(primary.key, formula, team.numbers[primary.key]);
    if (problem.id === "savings") score += formulaBonus("savingsPresent", formula, team.numbers.savingsPresent);
  }
  return score;
}

function populationPanel(spec, hooks, answers, livesScore, setLives) {
  const panel = el("section", "blair-card");
  panel.append(el("h2", null, "Life$pan+"));
  panel.append(el("p", null, "Each team places a dot. Then they guess how many lives clear the savings goal. Closer is better."));
  const triangle = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  triangle.setAttribute("viewBox", "-1.2 -0.2 2.4 2");
  triangle.setAttribute("class", "blair-triangle");
  const verts = [{ x: 0, y: Math.sqrt(3) }, { x: 1, y: 0 }, { x: -1, y: 0 }];
  const poly = verts.map((v) => `${v.x},${v.y}`).join(" ");
  triangle.innerHTML = `<polygon points="${poly}" fill="none" stroke="#d6b25e" stroke-width="0.03"/>
    <text x="0" y="1.82" text-anchor="middle" fill="#f4efe4" font-size="0.12">Insurance</text>
    <text x="1.05" y="0.08" fill="#f4efe4" font-size="0.12">Profession</text>
    <text x="-1.05" y="0.08" text-anchor="end" fill="#f4efe4" font-size="0.12">Annuity</text>`;
  const dots = answers.map(() => ({ x: 0, y: Math.sqrt(3) / 3 }));
  const drawDots = () => {
    triangle.querySelectorAll("circle").forEach((node) => node.remove());
    dots.forEach((dot, index) => {
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", String(dot.x));
      circle.setAttribute("cy", String(dot.y));
      circle.setAttribute("r", "0.045");
      circle.setAttribute("fill", index === turn ? "#d6b25e" : "#f4efe4");
      triangle.append(circle);
    });
  };
  let turn = 0;
  triangle.addEventListener("click", (event) => {
    const rect = triangle.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2.4 - 1.2;
    const y = ((event.clientY - rect.top) / rect.height) * 2.2 - 0.2;
    dots[turn] = { x, y };
    turn = (turn + 1) % answers.length;
    drawDots();
    writeReadout();
  });
  drawDots();
  const readout = el("div", "blair-readout");
  const guessRow = el("div", "blair-team");
  const guesses = answers.map(() => ({ lives: 100, threshold: 250000, guess: "" }));
  function pointOf(dot) {
    const [top, right, left] = verts;
    const denom = (right.y - left.y) * (top.x - left.x) + (left.x - right.x) * (top.y - left.y);
    let h = ((right.y - left.y) * (dot.x - left.x) + (left.x - right.x) * (dot.y - left.y)) / denom;
    let w = ((left.y - top.y) * (dot.x - left.x) + (top.x - left.x) * (dot.y - left.y)) / denom;
    let f = 1 - h - w;
    h = Math.min(1, Math.max(0, h));
    w = Math.min(1, Math.max(0, w));
    f = Math.min(1, Math.max(0, f));
    const sum = h + w + f || 1;
    return { h: h / sum, w: w / sum, f: f / sum };
  }
  function writeReadout() {
    readout.replaceChildren();
    answers.forEach((team, index) => {
      const point = pointOf(dots[index]);
      const row = populationReadout(spec, point, guesses[index].threshold);
      const line = el("p", null, `${team.name}: death at 50 ${(row.mortality * 100).toFixed(2)}%, save ${(row.savingsRate * 100).toFixed(0)}%, health ×${row.healthSpending.toFixed(2)}, retire ${row.retirement}. ${row.goal}`);
      readout.append(line);
    });
  }
  answers.forEach((team, index) => {
    const guess = document.createElement("input");
    guess.placeholder = `${team.name} how many clear it`;
    guess.addEventListener("input", () => {
      guesses[index].guess = guess.value.replace(/[^0-9]/g, "");
    });
    guessRow.append(guess);
  });
  const run = (lives) => {
    const scored = answers.map((team, index) => {
      const point = pointOf(dots[index]);
      const reached = countReached(spec, point, lives, 1000 + index * 17, guesses[index].threshold);
      const score = closeness(guesses[index].guess, reached);
      return { name: team.name, blair: blairScore(team), reached, score, total: blairScore(team) + score };
    }).sort((a, b) => b.total - a.total);
    setLives(scored);
    const list = el("ol", "blair-scores");
    scored.forEach((row, index) => {
      list.append(el("li", index === 0 ? "winner" : "", `${row.name} · Blair ${row.blair} + lives ${row.score} = ${row.total}. ${row.reached} cleared it.`));
    });
    panel.querySelector(".blair-final")?.remove();
    list.classList.add("blair-final");
    panel.append(list);
  };
  const hundred = el("button", "blair-go", "Run 100 lives");
  hundred.type = "button";
  hundred.addEventListener("click", () => run(100));
  const thousand = el("button", "blair-go alt", "Run 1,000 lives");
  thousand.type = "button";
  thousand.addEventListener("click", () => run(1000));
  writeReadout();
  panel.append(triangle, readout, guessRow, hundred, thousand);
  return panel;
}
