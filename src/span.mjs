import { closeness } from "./anchors.mjs";
import { blairTotals } from "./blair.mjs";
import { runLives, spotReadout } from "./lives.mjs";

export const DEMO_SPOTS = [
  { h: 0.34, w: 0.33, f: 0.33 },
  { h: 0.62, w: 0.22, f: 0.16 },
  { h: 0.48, w: 0.12, f: 0.40 },
  { h: 0.16, w: 0.20, f: 0.64 },
  { h: 0.48, w: 0.36, f: 0.16 },
  { h: 0.22, w: 0.28, f: 0.50 },
];

export const DEMO_GUESSES = [80, 30, 70, 60, 50, 40];
export const FOCUS = 1;

export function buildRound(spec, lives = 100, multiple = 10) {
  const blair = blairTotals();
  return DEMO_SPOTS.map((point, i) => {
    const run = runLives(spec, point, lives, 9000 + i * 131, multiple);
    const points = closeness(DEMO_GUESSES[i], run.reached);
    return {
      point,
      readout: spotReadout(spec, point),
      guess: DEMO_GUESSES[i],
      run,
      blair: blair[i],
      points,
      total: blair[i] + points,
      team: i + 1,
    };
  });
}
