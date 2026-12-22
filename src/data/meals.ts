import { GOALS } from '@/utils/fitness';

export type MealGoal = 'fatLoss' | 'muscleGain';
export type MealGender = 'men' | 'women';

export type Meal = {
  id: string;
  name: string;
  role: 'Breakfast' | 'Lunch' | 'Pre-Workout Snack' | 'Dinner' | 'Post-Workout';
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  ingredients: string[];
  steps: string[];
  prepMinutes: number;
  tips?: string;
};

type Per100 = { protein: number; carbs: number; fat: number };

const per100: Record<string, Per100> = {
  chicken: { protein: 31, carbs: 0, fat: 3.6 },
  rice: { protein: 2.7, carbs: 28, fat: 0.3 },
  oats: { protein: 13, carbs: 60, fat: 7 },
  egg: { protein: 13, carbs: 1, fat: 11 },
  greekYogurt: { protein: 10, carbs: 3.6, fat: 0.4 },
  banana: { protein: 1.1, carbs: 23, fat: 0.3 },
  whey: { protein: 80, carbs: 8, fat: 3 },
  salmon: { protein: 25, carbs: 0, fat: 13 },
  sweetPotato: { protein: 1.6, carbs: 20, fat: 0.1 },
  broccoli: { protein: 2.8, carbs: 7, fat: 0.4 },
  avocado: { protein: 2, carbs: 9, fat: 15 },
  peanutButter: { protein: 25, carbs: 20, fat: 50 },
  cottageCheese: { protein: 11, carbs: 3, fat: 5 },
  berries: { protein: 0.7, carbs: 12, fat: 0.3 },
  apple: { protein: 0.3, carbs: 14, fat: 0.2 },
  quinoa: { protein: 4.4, carbs: 21, fat: 1.9 },
  leanBeef: { protein: 26, carbs: 0, fat: 10 },
  milk: { protein: 3.4, carbs: 5, fat: 3.5 },
  bread: { protein: 9, carbs: 49, fat: 4 },
  tuna: { protein: 30, carbs: 0, fat: 1 },
  oliveOil: { protein: 0, carbs: 0, fat: 100 },
};

type Line = { food: keyof typeof per100; amount: number; unit: string };

type MealSeed = {
  id: string;
  name: string;
  role: Meal['role'];
  prepMinutes: number;
  tips?: string;
  steps: string[];
  lines: Record<MealGender, Record<MealGoal, Line[]>>;
};

const seeds: MealSeed[] = [
  {
    id: 'breakfast-egg-oats',
    name: 'Egg & Oat Power Bowl',
    role: 'Breakfast',
    prepMinutes: 12,
    tips: 'Cook eggs in a non-stick pan with a teaspoon of olive oil.',
    steps: [
      'Mix oats and milk, simmer 5 minutes until creamy.',
      'Pan-fry eggs in olive oil to your preferred doneness.',
      'Top oats with eggs and berries; season with salt and pepper.',
    ],
    lines: {
      men: {
        fatLoss: [
          { food: 'egg', amount: 150, unit: 'g' },
          { food: 'oliveOil', amount: 10, unit: 'g' },
          { food: 'oats', amount: 60, unit: 'g' },
          { food: 'milk', amount: 200, unit: 'ml' },
          { food: 'berries', amount: 100, unit: 'g' },
        ],
        muscleGain: [
          { food: 'egg', amount: 180, unit: 'g' },
          { food: 'oliveOil', amount: 12, unit: 'g' },
          { food: 'oats', amount: 75, unit: 'g' },
          { food: 'milk', amount: 250, unit: 'ml' },
          { food: 'berries', amount: 120, unit: 'g' },
        ],
      },
      women: {
        fatLoss: [
          { food: 'egg', amount: 120, unit: 'g' },
          { food: 'oliveOil', amount: 8, unit: 'g' },
          { food: 'oats', amount: 50, unit: 'g' },
          { food: 'milk', amount: 180, unit: 'ml' },
          { food: 'berries', amount: 90, unit: 'g' },
        ],
        muscleGain: [
          { food: 'egg', amount: 150, unit: 'g' },
          { food: 'oliveOil', amount: 10, unit: 'g' },
          { food: 'oats', amount: 60, unit: 'g' },
          { food: 'milk', amount: 220, unit: 'ml' },
          { food: 'berries', amount: 100, unit: 'g' },
        ],
      },
    },
  },
  {
    id: 'lunch-chicken-rice',
    name: 'Grilled Chicken & Rice Bowl',
    role: 'Lunch',
    prepMinutes: 25,
    tips: 'Season chicken with paprika, garlic powder and black pepper.',
    steps: [
      'Season chicken and grill 6–7 minutes per side until cooked through.',
      'Steam broccoli for 4 minutes.',
      'Serve over rice with olive oil and a squeeze of lemon.',
    ],
    lines: {
      men: {
        fatLoss: [
          { food: 'chicken', amount: 200, unit: 'g' },
          { food: 'rice', amount: 200, unit: 'g' },
          { food: 'broccoli', amount: 150, unit: 'g' },
          { food: 'oliveOil', amount: 10, unit: 'g' },
        ],
        muscleGain: [
          { food: 'chicken', amount: 240, unit: 'g' },
          { food: 'rice', amount: 240, unit: 'g' },
          { food: 'broccoli', amount: 180, unit: 'g' },
          { food: 'oliveOil', amount: 14, unit: 'g' },
        ],
      },
      women: {
        fatLoss: [
          { food: 'chicken', amount: 170, unit: 'g' },
          { food: 'rice', amount: 170, unit: 'g' },
          { food: 'broccoli', amount: 140, unit: 'g' },
          { food: 'oliveOil', amount: 8, unit: 'g' },
        ],
        muscleGain: [
          { food: 'chicken', amount: 200, unit: 'g' },
          { food: 'rice', amount: 200, unit: 'g' },
          { food: 'broccoli', amount: 160, unit: 'g' },
          { food: 'oliveOil', amount: 11, unit: 'g' },
        ],
      },
    },
  },
  {
    id: 'snack-yogurt-banana',
    name: 'Pre-Workout Yogurt & Banana',
    role: 'Pre-Workout Snack',
    prepMinutes: 3,
    tips: 'Eat 60–90 minutes before training for best tolerance.',
    steps: ['Mix Greek yogurt with whey protein.', 'Slice banana on top or on the side.'],
    lines: {
      men: {
        fatLoss: [
          { food: 'greekYogurt', amount: 200, unit: 'g' },
          { food: 'whey', amount: 20, unit: 'g' },
          { food: 'banana', amount: 120, unit: 'g' },
        ],
        muscleGain: [
          { food: 'greekYogurt', amount: 220, unit: 'g' },
          { food: 'whey', amount: 25, unit: 'g' },
          { food: 'banana', amount: 150, unit: 'g' },
        ],
      },
      women: {
        fatLoss: [
          { food: 'greekYogurt', amount: 180, unit: 'g' },
          { food: 'whey', amount: 18, unit: 'g' },
          { food: 'banana', amount: 100, unit: 'g' },
        ],
        muscleGain: [
          { food: 'greekYogurt', amount: 200, unit: 'g' },
          { food: 'whey', amount: 22, unit: 'g' },
          { food: 'banana', amount: 120, unit: 'g' },
        ],
      },
    },
  },
  {
    id: 'dinner-salmon-veg',
    name: 'Salmon, Sweet Potato & Greens',
    role: 'Dinner',
    prepMinutes: 30,
    tips: 'Roast salmon at 200°C for 12–15 minutes.',
    steps: [
      'Roast sweet potato cubes at 200°C for 25 minutes.',
      'Season salmon and roast 12–15 minutes until flaky.',
      'Steam broccoli and plate with avocado slices.',
    ],
    lines: {
      men: {
        fatLoss: [
          { food: 'salmon', amount: 180, unit: 'g' },
          { food: 'sweetPotato', amount: 250, unit: 'g' },
          { food: 'broccoli', amount: 150, unit: 'g' },
          { food: 'avocado', amount: 50, unit: 'g' },
        ],
        muscleGain: [
          { food: 'salmon', amount: 210, unit: 'g' },
          { food: 'sweetPotato', amount: 300, unit: 'g' },
          { food: 'broccoli', amount: 180, unit: 'g' },
          { food: 'avocado', amount: 70, unit: 'g' },
        ],
      },
      women: {
        fatLoss: [
          { food: 'salmon', amount: 160, unit: 'g' },
          { food: 'sweetPotato', amount: 220, unit: 'g' },
          { food: 'broccoli', amount: 140, unit: 'g' },
          { food: 'avocado', amount: 45, unit: 'g' },
        ],
        muscleGain: [
          { food: 'salmon', amount: 190, unit: 'g' },
          { food: 'sweetPotato', amount: 260, unit: 'g' },
          { food: 'broccoli', amount: 160, unit: 'g' },
          { food: 'avocado', amount: 60, unit: 'g' },
        ],
      },
    },
  },
  {
    id: 'post-shake-toast',
    name: 'Post-Workout Shake & Toast',
    role: 'Post-Workout',
    prepMinutes: 5,
    tips: 'Within 60 minutes post-training is a good target; total daily protein matters most.',
    steps: ['Blend whey with milk and ice.', 'Toast bread and eat with the shake.'],
    lines: {
      men: {
        fatLoss: [
          { food: 'whey', amount: 35, unit: 'g' },
          { food: 'milk', amount: 250, unit: 'ml' },
          { food: 'bread', amount: 2, unit: 'slice' },
          { food: 'banana', amount: 100, unit: 'g' },
        ],
        muscleGain: [
          { food: 'whey', amount: 45, unit: 'g' },
          { food: 'milk', amount: 300, unit: 'ml' },
          { food: 'bread', amount: 3, unit: 'slice' },
          { food: 'banana', amount: 120, unit: 'g' },
        ],
      },
      women: {
        fatLoss: [
          { food: 'whey', amount: 30, unit: 'g' },
          { food: 'milk', amount: 220, unit: 'ml' },
          { food: 'bread', amount: 1, unit: 'slice' },
          { food: 'banana', amount: 90, unit: 'g' },
        ],
        muscleGain: [
          { food: 'whey', amount: 38, unit: 'g' },
          { food: 'milk', amount: 260, unit: 'ml' },
          { food: 'bread', amount: 2, unit: 'slice' },
          { food: 'banana', amount: 100, unit: 'g' },
        ],
      },
    },
  },
  {
    id: 'lunch-tuna-quinoa',
    name: 'Tuna & Quinoa Salad',
    role: 'Lunch',
    prepMinutes: 15,
    tips: 'Drain tuna well and dress with lemon rather than heavy mayo.',
    steps: ['Flake tuna into a bowl.', 'Add quinoa, cottage cheese and greens.'],
    lines: {
      men: {
        fatLoss: [
          { food: 'tuna', amount: 150, unit: 'g' },
          { food: 'quinoa', amount: 180, unit: 'g' },
          { food: 'cottageCheese', amount: 100, unit: 'g' },
          { food: 'broccoli', amount: 120, unit: 'g' },
        ],
        muscleGain: [
          { food: 'tuna', amount: 180, unit: 'g' },
          { food: 'quinoa', amount: 220, unit: 'g' },
          { food: 'cottageCheese', amount: 130, unit: 'g' },
          { food: 'broccoli', amount: 150, unit: 'g' },
        ],
      },
      women: {
        fatLoss: [
          { food: 'tuna', amount: 140, unit: 'g' },
          { food: 'quinoa', amount: 160, unit: 'g' },
          { food: 'cottageCheese', amount: 90, unit: 'g' },
          { food: 'broccoli', amount: 110, unit: 'g' },
        ],
        muscleGain: [
          { food: 'tuna', amount: 165, unit: 'g' },
          { food: 'quinoa', amount: 195, unit: 'g' },
          { food: 'cottageCheese', amount: 115, unit: 'g' },
          { food: 'broccoli', amount: 135, unit: 'g' },
        ],
      },
    },
  },
  {
    id: 'snack-apple-nut',
    name: 'Apple & Nut Butter Snack',
    role: 'Pre-Workout Snack',
    prepMinutes: 2,
    tips: 'Choose a lighter portion if you train within 30 minutes.',
    steps: ['Slice the apple.', 'Dip or spread with peanut butter.'],
    lines: {
      men: {
        fatLoss: [
          { food: 'apple', amount: 150, unit: 'g' },
          { food: 'peanutButter', amount: 30, unit: 'g' },
        ],
        muscleGain: [
          { food: 'apple', amount: 180, unit: 'g' },
          { food: 'peanutButter', amount: 40, unit: 'g' },
        ],
      },
      women: {
        fatLoss: [
          { food: 'apple', amount: 140, unit: 'g' },
          { food: 'peanutButter', amount: 25, unit: 'g' },
        ],
        muscleGain: [
          { food: 'apple', amount: 160, unit: 'g' },
          { food: 'peanutButter', amount: 32, unit: 'g' },
        ],
      },
    },
  },
  {
    id: 'dinner-beef-veg',
    name: 'Lean Beef & Veggie Stir Fry',
    role: 'Dinner',
    prepMinutes: 25,
    tips: 'Use a high-heat pan and stir-fry quickly to keep nutrients intact.',
    steps: [
      'Slice beef thin and stir-fry 3 minutes.',
      'Add vegetables and cook 4 minutes.',
      'Serve over rice.',
    ],
    lines: {
      men: {
        fatLoss: [
          { food: 'leanBeef', amount: 160, unit: 'g' },
          { food: 'rice', amount: 180, unit: 'g' },
          { food: 'broccoli', amount: 200, unit: 'g' },
          { food: 'oliveOil', amount: 10, unit: 'g' },
        ],
        muscleGain: [
          { food: 'leanBeef', amount: 200, unit: 'g' },
          { food: 'rice', amount: 240, unit: 'g' },
          { food: 'broccoli', amount: 240, unit: 'g' },
          { food: 'oliveOil', amount: 14, unit: 'g' },
        ],
      },
      women: {
        fatLoss: [
          { food: 'leanBeef', amount: 140, unit: 'g' },
          { food: 'rice', amount: 150, unit: 'g' },
          { food: 'broccoli', amount: 180, unit: 'g' },
          { food: 'oliveOil', amount: 8, unit: 'g' },
        ],
        muscleGain: [
          { food: 'leanBeef', amount: 175, unit: 'g' },
          { food: 'rice', amount: 210, unit: 'g' },
          { food: 'broccoli', amount: 210, unit: 'g' },
          { food: 'oliveOil', amount: 11, unit: 'g' },
        ],
      },
    },
  },
  {
    id: 'post-cottage-fruit',
    name: 'Cottage Cheese & Fruit Bowl',
    role: 'Post-Workout',
    prepMinutes: 4,
    tips: 'Slow-digesting protein is ideal in the evening.',
    steps: ['Mix cottage cheese with whey.', 'Top with berries.'],
    lines: {
      men: {
        fatLoss: [
          { food: 'cottageCheese', amount: 250, unit: 'g' },
          { food: 'whey', amount: 20, unit: 'g' },
          { food: 'berries', amount: 150, unit: 'g' },
        ],
        muscleGain: [
          { food: 'cottageCheese', amount: 300, unit: 'g' },
          { food: 'whey', amount: 25, unit: 'g' },
          { food: 'berries', amount: 180, unit: 'g' },
        ],
      },
      women: {
        fatLoss: [
          { food: 'cottageCheese', amount: 220, unit: 'g' },
          { food: 'whey', amount: 18, unit: 'g' },
          { food: 'berries', amount: 140, unit: 'g' },
        ],
        muscleGain: [
          { food: 'cottageCheese', amount: 260, unit: 'g' },
          { food: 'whey', amount: 22, unit: 'g' },
          { food: 'berries', amount: 160, unit: 'g' },
        ],
      },
    },
  },
];

const macroFor = (lines: Line[]): { calories: number; protein: number; carbs: number; fat: number } => {
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  for (const line of lines) {
    const macro = per100[line.food];
    protein += (macro.protein / 100) * line.amount;
    carbs += (macro.carbs / 100) * line.amount;
    fat += (macro.fat / 100) * line.amount;
  }
  return {
    calories: Math.round(protein * 4 + carbs * 4 + fat * 9),
    protein: Math.round(protein),
    carbs: Math.round(carbs),
    fat: Math.round(fat),
  };
};

const formatLine = (line: Line): string => {
  const unit = line.unit === 'slice' ? 'slice' : 'g';
  const amount =
    line.unit === 'slice'
      ? `${line.amount} slice${line.amount === 1 ? '' : 's'}`
      : `${Math.round(line.amount)} g`;
  return `${line.food} — ${amount} ${unit}`;
};

export const MEALS: Record<MealGender, Record<MealGoal, Meal[]>> = { men: { fatLoss: [], muscleGain: [] }, women: { fatLoss: [], muscleGain: [] } };

for (const seed of seeds) {
  for (const gender of ['men', 'women'] as MealGender[]) {
    for (const goal of ['fatLoss', 'muscleGain'] as MealGoal[]) {
      const lines = seed.lines[gender][goal];
      const macro = macroFor(lines);
      MEALS[gender][goal].push({
        id: seed.id,
        name: seed.name,
        role: seed.role,
        ...macro,
        ingredients: lines.map(formatLine),
        steps: seed.steps,
        prepMinutes: seed.prepMinutes,
        tips: seed.tips,
      });
    }
  }
}

export const getMeals = (gender: MealGender, goal: MealGoal): Meal[] => MEALS[gender][goal];

export type Macros = { calories: number; protein: number; carbs: number; fat: number };

export const MEAL_TOTALS: Record<MealGender, Record<MealGoal, Macros>> = { men: { fatLoss: { calories: 0, protein: 0, carbs: 0, fat: 0 }, muscleGain: { calories: 0, protein: 0, carbs: 0, fat: 0 } }, women: { fatLoss: { calories: 0, protein: 0, carbs: 0, fat: 0 }, muscleGain: { calories: 0, protein: 0, carbs: 0, fat: 0 } } };

for (const gender of ['men', 'women'] as MealGender[]) {
  for (const goal of ['fatLoss', 'muscleGain'] as MealGoal[]) {
    MEAL_TOTALS[gender][goal] = MEALS[gender][goal].reduce<Macros>(
      (acc, meal) => ({
        calories: acc.calories + meal.calories,
        protein: acc.protein + meal.protein,
        carbs: acc.carbs + meal.carbs,
        fat: acc.fat + meal.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  }
}

export const GOAL_FACTOR_TEXT: Record<GoalKey, string> = {
  fatLoss: '–15%',
  muscleGain: '+15%',
  recomp: '±0%',
};

export type GoalKey = keyof typeof GOALS;