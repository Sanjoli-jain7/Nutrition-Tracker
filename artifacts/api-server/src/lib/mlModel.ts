// Linear-regression model for daily calorie (TDEE) prediction.
// Predicts:  calories = w_weight * weight + w_height * height + w_age * age + bias
// Then multiplied by activityFactor to give TDEE.
//
// We "train" with batch gradient descent on a small predefined dataset.
// Genders are encoded into separate baseline biases (male/female).

import { logger } from "./logger";

export interface TrainingSample {
  age: number;
  weightKg: number;
  heightCm: number;
  gender: "male" | "female";
  activityLevel: ActivityLevel;
  calories: number; // observed BMR (Mifflin-St Jeor) used as ground truth
}

export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

// Generate a small training dataset using Mifflin-St Jeor as ground truth.
// This makes the linear regression learn approximate Mifflin-St Jeor weights.
function mifflin(
  age: number,
  weightKg: number,
  heightCm: number,
  gender: "male" | "female",
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return gender === "male" ? base + 5 : base - 161;
}

function makeTrainingData(): TrainingSample[] {
  const samples: TrainingSample[] = [];
  const ages = [20, 25, 30, 35, 40, 45, 50, 55, 60];
  const weights = [50, 60, 70, 80, 90];
  const heights = [155, 165, 175, 185];
  const activities: ActivityLevel[] = ["sedentary", "moderate", "active"];
  for (const age of ages) {
    for (const weight of weights) {
      for (const height of heights) {
        for (const gender of ["male", "female"] as const) {
          for (const activity of activities) {
            samples.push({
              age,
              weightKg: weight,
              heightCm: height,
              gender,
              activityLevel: activity,
              calories: mifflin(age, weight, height, gender),
            });
          }
        }
      }
    }
  }
  return samples;
}

export interface ModelWeights {
  weight: number;
  height: number;
  age: number;
  bias: number; // averaged across genders for simplicity
  biasMale: number;
  biasFemale: number;
  // Activity factor is applied multiplicatively on the predicted BMR.
  // We store the average factor used during training for reference.
  activityFactor: number;
}

export interface TrainedModel {
  weights: ModelWeights;
  iterations: number;
  finalLoss: number;
  trainedOn: number;
  sampleData: TrainingSample[];
}

// Standardize features for gradient-descent stability.
function standardize(value: number, mean: number, std: number): number {
  return std === 0 ? 0 : (value - mean) / std;
}

function meanStd(values: number[]): { mean: number; std: number } {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  return { mean, std: Math.sqrt(variance) };
}

function trainOnce(samples: TrainingSample[], gender: "male" | "female"): {
  wWeight: number;
  wHeight: number;
  wAge: number;
  bias: number;
  iterations: number;
  finalLoss: number;
} {
  const subset = samples.filter((s) => s.gender === gender);
  const wStats = meanStd(subset.map((s) => s.weightKg));
  const hStats = meanStd(subset.map((s) => s.heightCm));
  const aStats = meanStd(subset.map((s) => s.age));
  const yStats = meanStd(subset.map((s) => s.calories));

  // Gradient descent on standardized features
  let w1 = 0,
    w2 = 0,
    w3 = 0,
    b = 0;
  const lr = 0.01;
  const iterations = 2000;
  let finalLoss = 0;

  for (let it = 0; it < iterations; it++) {
    let dw1 = 0,
      dw2 = 0,
      dw3 = 0,
      db = 0,
      loss = 0;
    for (const s of subset) {
      const x1 = standardize(s.weightKg, wStats.mean, wStats.std);
      const x2 = standardize(s.heightCm, hStats.mean, hStats.std);
      const x3 = standardize(s.age, aStats.mean, aStats.std);
      const y = standardize(s.calories, yStats.mean, yStats.std);
      const pred = w1 * x1 + w2 * x2 + w3 * x3 + b;
      const err = pred - y;
      loss += err * err;
      dw1 += err * x1;
      dw2 += err * x2;
      dw3 += err * x3;
      db += err;
    }
    const n = subset.length;
    w1 -= (lr * dw1) / n;
    w2 -= (lr * dw2) / n;
    w3 -= (lr * dw3) / n;
    b -= (lr * db) / n;
    finalLoss = loss / n;
  }

  // De-standardize back into the original feature space:
  //   pred_raw = w1 * (x1 - μw)/σw + w2 * (x2 - μh)/σh + w3 * (x3 - μa)/σa + b
  //   pred_cals = pred_raw * σy + μy
  const wWeight = (w1 / wStats.std) * yStats.std;
  const wHeight = (w2 / hStats.std) * yStats.std;
  const wAge = (w3 / aStats.std) * yStats.std;
  const bias =
    yStats.mean +
    yStats.std * b -
    wWeight * wStats.mean -
    wHeight * hStats.mean -
    wAge * aStats.mean;

  return { wWeight, wHeight, wAge, bias, iterations, finalLoss };
}

let cached: TrainedModel | null = null;

export function trainModel(): TrainedModel {
  if (cached) return cached;
  const samples = makeTrainingData();
  const male = trainOnce(samples, "male");
  const female = trainOnce(samples, "female");

  // Average the slopes (weight/height/age) across genders for the headline weights.
  const wWeight = (male.wWeight + female.wWeight) / 2;
  const wHeight = (male.wHeight + female.wHeight) / 2;
  const wAge = (male.wAge + female.wAge) / 2;
  const biasMale = male.bias;
  const biasFemale = female.bias;
  const bias = (biasMale + biasFemale) / 2;

  const finalLoss = (male.finalLoss + female.finalLoss) / 2;
  const iterations = male.iterations;

  // Pick a representative average activity factor (moderate)
  const activityFactor = ACTIVITY_FACTORS.moderate;

  // Sample data for inspection (a slice)
  const sampleData = samples.filter((_, i) => i % 30 === 0).slice(0, 12);

  cached = {
    weights: { weight: wWeight, height: wHeight, age: wAge, bias, biasMale, biasFemale, activityFactor },
    iterations,
    finalLoss,
    trainedOn: samples.length,
    sampleData,
  };
  logger.info(
    {
      weights: cached.weights,
      iterations,
      finalLoss,
      trainedOn: samples.length,
    },
    "TDEE linear-regression model trained",
  );
  return cached;
}

export interface TdeeResult {
  predictedTdee: number;
  bmr: number;
  weights: {
    weight: number;
    height: number;
    age: number;
    bias: number;
    activityFactor: number;
  };
  breakdown: {
    feature: string;
    value: number;
    weight: number;
    contribution: number;
  }[];
}

export function predictTdee(input: {
  age: number;
  weightKg: number;
  heightCm: number;
  gender: string;
  activityLevel: string;
}): TdeeResult {
  const model = trainModel();
  const gender = input.gender === "male" ? "male" : "female";
  const bias =
    gender === "male" ? model.weights.biasMale : model.weights.biasFemale;
  const activityKey = (input.activityLevel as ActivityLevel) in ACTIVITY_FACTORS
    ? (input.activityLevel as ActivityLevel)
    : "moderate";
  const activityFactor = ACTIVITY_FACTORS[activityKey];

  const cWeight = model.weights.weight * input.weightKg;
  const cHeight = model.weights.height * input.heightCm;
  const cAge = model.weights.age * input.age;
  const bmr = Math.max(0, cWeight + cHeight + cAge + bias);
  const predictedTdee = Math.round(bmr * activityFactor);

  return {
    predictedTdee,
    bmr: Math.round(bmr),
    weights: {
      weight: +model.weights.weight.toFixed(3),
      height: +model.weights.height.toFixed(3),
      age: +model.weights.age.toFixed(3),
      bias: +bias.toFixed(2),
      activityFactor,
    },
    breakdown: [
      {
        feature: "weight (kg)",
        value: input.weightKg,
        weight: +model.weights.weight.toFixed(3),
        contribution: Math.round(cWeight),
      },
      {
        feature: "height (cm)",
        value: input.heightCm,
        weight: +model.weights.height.toFixed(3),
        contribution: Math.round(cHeight),
      },
      {
        feature: "age (yr)",
        value: input.age,
        weight: +model.weights.age.toFixed(3),
        contribution: Math.round(cAge),
      },
      {
        feature: `bias (${gender})`,
        value: 1,
        weight: +bias.toFixed(2),
        contribution: Math.round(bias),
      },
      {
        feature: `× activity (${activityKey})`,
        value: activityFactor,
        weight: activityFactor,
        contribution: Math.round(predictedTdee - bmr),
      },
    ],
  };
}

export function getTargetCalories(input: {
  age: number;
  weightKg: number;
  heightCm: number;
  gender: string;
  activityLevel: string;
  goal?: string;
}): number {
  const tdee = predictTdee(input).predictedTdee;
  if (input.goal === "lose") return Math.round(tdee - 500);
  if (input.goal === "gain") return Math.round(tdee + 400);
  return tdee;
}
