// Lightweight rule-based NLP that turns text like
//   "I ate 2 rotis and paneer with a cup of chai"
// into structured meal items by tokenizing, normalizing numbers,
// and matching tokens against the food database.

import { FOOD_DB, computeNutrition, type FoodEntry } from "./foodDatabase";

const NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  half: 0.5,
  quarter: 0.25,
  a: 1,
  an: 1,
};

const STOP_WORDS = new Set([
  "i",
  "ate",
  "had",
  "ve",
  "have",
  "with",
  "and",
  "of",
  "the",
  "some",
  "for",
  "my",
  "this",
  "morning",
  "lunch",
  "dinner",
  "breakfast",
  "snack",
  "today",
  "yesterday",
  "just",
  "got",
  "small",
  "large",
  "medium",
  "big",
]);

interface RawSegment {
  qty: number;
  unit: string | null;
  text: string;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[.,!?]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(/\s+|,| and | with /);
}

function splitClauses(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[.!?]/g, ",")
    .split(/,| and | with | plus /)
    .map((c) => c.trim())
    .filter(Boolean);
}

function parseQty(words: string[]): { qty: number; unit: string | null; rest: string[] } {
  if (words.length === 0) return { qty: 1, unit: null, rest: [] };
  let qty = 1;
  let consumed = 0;
  // numeric like "2" or "1.5"
  const num = parseFloat(words[0]!);
  if (!Number.isNaN(num)) {
    qty = num;
    consumed = 1;
  } else if (words[0]! in NUMBER_WORDS) {
    qty = NUMBER_WORDS[words[0]!]!;
    consumed = 1;
  }
  let unit: string | null = null;
  // optional unit word: cup, cups, slice, slices, glass, etc.
  const unitWords = new Set([
    "cup",
    "cups",
    "glass",
    "glasses",
    "slice",
    "slices",
    "bowl",
    "bowls",
    "plate",
    "plates",
    "piece",
    "pieces",
    "g",
    "grams",
    "gram",
  ]);
  if (words[consumed] && unitWords.has(words[consumed]!)) {
    unit = words[consumed]!;
    consumed++;
  }
  return { qty, unit, rest: words.slice(consumed) };
}

function findFoodInTokens(tokens: string[]): FoodEntry | null {
  const cleaned = tokens.filter((t) => !STOP_WORDS.has(t));
  const phrase = cleaned.join(" ");
  if (!phrase) return null;
  // Try multi-word phrase match first.
  for (const f of FOOD_DB) {
    if (phrase.includes(f.name.toLowerCase())) return f;
    for (const a of f.aliases) {
      if (phrase.includes(a)) return f;
    }
  }
  // Token-level fallback
  for (const tok of cleaned) {
    for (const f of FOOD_DB) {
      if (f.name.toLowerCase().split(/\s+|\//).includes(tok)) return f;
      if (f.aliases.some((a) => a === tok)) return f;
    }
  }
  return null;
}

export interface ParsedItem {
  foodName: string;
  quantityG: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  matched: boolean;
}

export function parseMealText(text: string): ParsedItem[] {
  const clauses = splitClauses(text);
  const out: ParsedItem[] = [];
  for (const clause of clauses) {
    const words = tokenize(clause);
    if (words.length === 0) continue;
    const { qty, unit, rest } = parseQty(words);
    const food = findFoodInTokens(rest.length ? rest : words);
    if (!food) {
      out.push({
        foodName: clause,
        quantityG: 0,
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        matched: false,
      });
      continue;
    }
    let grams: number;
    if (unit === "g" || unit === "grams" || unit === "gram") {
      grams = qty;
    } else if (food.pieceGrams && (unit === null || food.pieceAliases?.includes(unit))) {
      grams = qty * food.pieceGrams;
    } else if (unit === "cup" || unit === "cups" || unit === "glass" || unit === "glasses") {
      grams = qty * 240;
    } else if (unit === "bowl" || unit === "bowls" || unit === "plate" || unit === "plates") {
      grams = qty * 250;
    } else if (unit === "slice" || unit === "slices") {
      grams = qty * (food.pieceGrams ?? 30);
    } else if (unit === "piece" || unit === "pieces") {
      grams = qty * (food.pieceGrams ?? food.defaultServingG);
    } else {
      grams = qty * food.defaultServingG;
    }
    const n = computeNutrition(food, grams);
    out.push({
      foodName: food.name,
      quantityG: Math.round(grams),
      calories: n.calories,
      protein: n.protein,
      carbs: n.carbs,
      fat: n.fat,
      matched: true,
    });
  }
  return out;
}
