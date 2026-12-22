export type WeightUnit = "kg" | "lb";

export const WEIGHT_UNIT_COOKIE = "weightUnit";

const KG_PER_LB = 0.45359237;

export function toKg(value: number, unit: WeightUnit) {
  const kg = unit === "lb" ? value * KG_PER_LB : value;
  return Math.round(kg * 100) / 100;
}

export function fromKg(kg: number, unit: WeightUnit) {
  // lb is shown to 1 decimal so a value survives the round trip through kg.
  return unit === "lb" ? Math.round((kg / KG_PER_LB) * 10) / 10 : kg;
}

/** Client only: remember the unit on this device for a year. */
export function saveWeightUnit(unit: WeightUnit) {
  document.cookie = `${WEIGHT_UNIT_COOKIE}=${unit}; path=/; max-age=31536000; samesite=lax`;
}
