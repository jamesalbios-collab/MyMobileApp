import { GENDERS, GOALS } from '@/utils/fitness';

export const ACTIVITY_LABELS: Record<string, string> = {
  sedentary: 'Sedentary',
  light: 'Lightly active',
  moderate: 'Moderately active',
  active: 'Very active',
  athlete: 'Extremely active',
};

export const GOAL_LABELS: Record<keyof typeof GOALS, string> = {
  fatLoss: GOALS.fatLoss.label,
  muscleGain: GOALS.muscleGain.label,
  recomp: GOALS.recomp.label,
};

export const MEAL_GENDERS = ['men', 'women'] as const;
export type MealGender = (typeof MEAL_GENDERS)[number];

export const MEAL_GOALS = ['fatLoss', 'muscleGain'] as const;
export type MealGoal = (typeof MEAL_GOALS)[number];

export type RoutineItem = {
  id: string;
  label: string;
  done: boolean;
};

export const waterGoalForGender = (gender: (typeof GENDERS)[number] | string): number =>
  gender === 'female' ? 2000 : 2500;