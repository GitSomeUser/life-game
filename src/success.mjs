export const DEFAULT_MULTIPLE = 10;
export const GOAL_AGE = 68;

// Every dot uses the same goal until the regional goals are written.
// Regional goals go here, keyed off point (barycentric h, w, f).
export function successRule(point, { multiple = DEFAULT_MULTIPLE } = {}) {
  return {
    age: GOAL_AGE,
    multiple,
    short: `${multiple}×`,
    lines: [`Alive at ${GOAL_AGE},`, `with at least ${multiple}× pay`],
    label: `Alive at ${GOAL_AGE}, with at least ${multiple}× pay`,
    card: `${multiple}× pay, alive at ${GOAL_AGE}`,
    clear: (life) => !life.dead && life.ratio >= multiple,
  };
}
