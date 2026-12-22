export const PALETTE = {
  bg: '#0F172A',
  card: '#1E293B',
  cardElevated: '#263449',
  accent: '#22C55E',
  accentDark: '#16A34A',
  burn: '#F97316',
  text: '#F8FAFC',
  muted: '#94A3B8',
  border: '#334155',
} as const;

export const GOALS = {
  fatLoss: { label: 'Fat Loss / Burn Calories', factor: 0.85, protein: 2.2, carbs: 3.5, fat: 0.9, step: 'burn', icon: 'flame-outline' },
  muscleGain: { label: 'Muscle Gain', factor: 1.1, protein: 2.2, carbs: 5, fat: 1.1, step: 'build', icon: 'barbell-outline' },
  recomp: { label: 'Body Recomposition', factor: 1.0, protein: 2.2, carbs: 4, fat: 1, step: 'recomp', icon: 'scale-outline' },
} as const;

export type GoalKey = keyof typeof GOALS;

/**
 * Granular calorie-deficit modes. These map onto the three coarse GoalKeys but
 * let the user pick the exact daily deficit (in kcal) and resulting rate.
 */
export const DEFICIT_MODES = {
  aggressive: { key: 'aggressive', label: 'Aggressive Deficit', short: 'Aggressive', deltaKcal: -750, kgPerWeek: 0.75, description: '~0.75 kg loss/week', recommended: false },
  standard: { key: 'standard', label: 'Standard Deficit', short: 'Standard', deltaKcal: -500, kgPerWeek: 0.5, description: '~0.5 kg loss/week', recommended: true },
  mild: { key: 'mild', label: 'Mild Deficit', short: 'Mild', deltaKcal: -250, kgPerWeek: 0.25, description: '~0.25 kg loss/week', recommended: false },
  maintenance: { key: 'maintenance', label: 'Maintenance', short: 'Maintain', deltaKcal: 0, kgPerWeek: 0, description: 'Hold weight steady', recommended: false },
  leanBulk: { key: 'leanBulk', label: 'Lean Surplus', short: 'Lean Bulk', deltaKcal: 300, kgPerWeek: 0.3, description: '~+0.3 kg/week lean gain', recommended: false },
} as const;

export type DeficitModeKey = keyof typeof DEFICIT_MODES;

export const DEFICIT_MODE_ORDER: DeficitModeKey[] = [
  'aggressive',
  'standard',
  'mild',
  'maintenance',
  'leanBulk',
];

export const DEFAULT_DEFICIT_MODE: DeficitModeKey = 'standard';

export const deficitMode = (key: string): DeficitMode => {
  const found = Object.values(DEFICIT_MODES).find((mode) => mode.key === key);
  return found ?? DEFICIT_MODES.standard;
};

export type DeficitMode = (typeof DEFICIT_MODES)[DeficitModeKey];

export const ACTIVITY_LEVELS = [
  { key: 'sedentary', label: 'Sedentary (little/no exercise)', factor: 1.2 },
  { key: 'light', label: 'Lightly active (1–3 days/wk)', factor: 1.375 },
  { key: 'moderate', label: 'Moderately active (3–5 days/wk)', factor: 1.55 },
  { key: 'active', label: 'Very active (6–7 days/wk)', factor: 1.725 },
  { key: 'athlete', label: 'Extremely active (physical job / training)', factor: 1.9 },
] as const;

export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number]['key'];

export const GENDERS = ['male', 'female'] as const;
export type Gender = (typeof GENDERS)[number];

export type Profile = {
  gender: Gender;
  age: number;
  weightKg: number;
  heightCm: number;
  activity: ActivityLevel;
  goal: GoalKey;
  onboarded: boolean;
};

export type MacroTargets = {
  bmr: number;
  tdee: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  /** Daily surplus/deficit vs TDEE (negative = cut, positive = bulk, 0 = maintenance). */
  deltaKcal: number;
  /** Which deficit/bulk mode produced these numbers. */
  deficitMode: DeficitModeKey;
};

export type GoalPlan = MacroTargets & {
  /** TDEE minus daily intake = daily deficit (positive when in a cut). */
  dailyDeficit: number;
  /** Projected kg change per week (positive = gaining). */
  kgPerWeek: number;
  /** Timeline to reach a goal weight, when one is supplied. */
  timeline: GoalTimeline | null;
};

export type GoalTimeline = {
  /** Body-weight delta still to lose/gain (kg). */
  remainingKg: number;
  /** Estimated number of weeks at the current weekly rate. */
  weeks: number;
  /** Estimated target date (ISO YYYY-MM-DD). */
  targetDate: string;
  /** Whether the rate is sustainable (>0.5 kg/wk cut is flagged aggressive). */
  sustainable: boolean;
};

/** 1 kg of body fat ≈ 7700 kcal. */
export const KCAL_PER_KG = 7700;

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const round = (value: number, decimals = 0): number => {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
};

export const formatNumber = (value: number): string =>
  Math.round(value).toLocaleString('en-US');

export const formatCalories = (value: number): string => `${Math.round(value)}`;

export const formatTime = (totalSeconds: number): string => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const pad = (n: number): string => (n < 10 ? `0${n}` : `${n}`);
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

export const todayKey = (date: Date = new Date()): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const estimateCalories = (met: number, weightKg: number, minutes: number): number =>
  met * weightKg * (minutes / 60);

/**
 * Mifflin-St Jeor BMR + activity TDEE, then a goal-adjusted calorie target.
 *
 * `goal` accepts either a legacy `GoalKey` (fatLoss/muscleGain/recomp) or a
 * granular `DeficitModeKey`. When a deficit mode is supplied it wins and the
 * macro split is recomputed from body weight for that exact deficit.
 */
export const calculateProfile = (
  gender: Gender,
  age: number,
  weightKg: number,
  heightCm: number,
  activity: ActivityLevel,
  goal: GoalKey | DeficitModeKey,
  options: { deficitMode?: DeficitModeKey; goalWeightKg?: number } = {},
): MacroTargets => {
  const safeAge = clamp(age, 12, 100);
  const safeWeight = clamp(weightKg, 30, 300);
  const safeHeight = clamp(heightCm, 100, 250);

  // Mifflin-St Jeor: separate constants for men (+5) and women (-161).
  const base =
    gender === 'male'
      ? 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge + 5
      : 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge - 161;

  const activityFactor = ACTIVITY_LEVELS.find((a) => a.key === activity)?.factor ?? 1.375;
  const bmr = Math.round(base);
  const tdee = Math.round(base * activityFactor);

  const LEGACY_GOAL_TO_MODE: Partial<Record<GoalKey, DeficitModeKey>> = {
  fatLoss: 'standard',
  muscleGain: 'leanBulk',
  recomp: 'maintenance',
};

  const modeKey: DeficitModeKey =
    options.deficitMode ??
    (goal in DEFICIT_MODES
      ? (goal as DeficitModeKey)
      : LEGACY_GOAL_TO_MODE[goal as GoalKey] ?? 'standard');
  const mode = deficitMode(modeKey);

  // Daily intake = TDEE + delta (negative = deficit).
  const calories = Math.max(1200, Math.round(tdee + mode.deltaKcal));

  // Protein is weight-driven (preserve lean mass), fat has a floor, carbs fill the remainder.
  const proteinG = Math.round((safeWeight * 2.2) / 10) * 10;
  const fatG = Math.max(40, Math.round((safeWeight * 0.8) / 10) * 10);
  const proteinCal = proteinG * 4;
  const fatCal = fatG * 9;
  let carbsG = Math.round((calories - proteinCal - fatCal) / 4 / 10) * 10;
  carbsG = Math.max(40, carbsG);

  return {
    bmr,
    tdee,
    calories,
    protein: carbsG,
    carbs: carbsG,
    fat: fatG,
    proteinG,
    carbsG,
    fatG,
    deltaKcal: mode.deltaKcal,
    deficitMode: modeKey,
  };
};

/** Full plan including deficit math and an optional goal-weight timeline. */
export const buildGoalPlan = (
  gender: Gender,
  age: number,
  weightKg: number,
  heightCm: number,
  activity: ActivityLevel,
  mode: DeficitModeKey = DEFAULT_DEFICIT_MODE,
  goalWeightKg?: number,
): GoalPlan => {
  const base = calculateProfile(gender, age, weightKg, heightCm, activity, mode);
  const dailyDeficit = base.tdee - base.calories; // positive = cutting
  const kgPerWeek = (dailyDeficit * 7) / KCAL_PER_KG;

  let timeline: GoalTimeline | null = null;
  if (typeof goalWeightKg === 'number' && goalWeightKg > 0 && goalWeightKg !== weightKg) {
    const remainingKg = weightKg - goalWeightKg;
    if (Math.abs(remainingKg) > 0.1) {
      const weeks = Math.max(1, Math.round(Math.abs(remainingKg) / Math.abs(kgPerWeek || 1)));
      const targetDate = addWeeks(new Date(), weeks);
      timeline = {
        remainingKg,
        weeks,
        targetDate,
        sustainable: Math.abs(kgPerWeek) <= 0.75,
      };
    }
  }

  return {
    ...base,
    dailyDeficit,
    kgPerWeek,
    timeline,
  };
};

const addWeeks = (date: Date, weeks: number): string => {
  const next = new Date(date);
  next.setDate(next.getDate() + weeks * 7);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(
    next.getDate(),
  ).padStart(2, '0')}`;
};

/** Human-friendly summary for a timeline, e.g. "≈ 8 weeks · by 2027-02-18". */
export const formatTimeline = (timeline: GoalTimeline | null): string => {
  if (!timeline) return 'Set a goal weight to see your timeline';
  const direction = timeline.remainingKg >= 0 ? 'lose' : 'gain';
  const kg = Math.abs(timeline.remainingKg).toFixed(1);
  return `≈ ${timeline.weeks} week${timeline.weeks === 1 ? '' : 's'} to ${direction} ${kg} kg · by ${timeline.targetDate}`;
};

/**
 * Live net-calorie energy balance for a single day.
 *
 *   net = foodEaten - cardioBurned
 *   remainingBudget = targetIntake - net   (positive = still under target / on deficit)
 *
 * When `targetIntake` equals TDEE the "remaining" is effectively today's deficit
 * still available; when it is the goal-calorie intake it is the budget left.
 */
export type NetDeficit = {
  foodEaten: number;
  exerciseBurned: number;
  netCalories: number;
  targetIntake: number;
  tdee: number;
  /** Remaining kcal toward today's intake target (positive = room left). */
  remainingDeficit: number;
  /** Signed movement vs TDEE: negative = in deficit, positive = surplus. */
  deficitVsTdee: number;
  /** 'green' on/under budget, 'amber' close, 'red' over. */
  status: 'green' | 'amber' | 'red';
};

export const computeNetDeficit = (
  foodEaten: number,
  exerciseBurned: number,
  targetIntake: number,
  tdee: number,
  tolerance = 0.1,
): NetDeficit => {
  const netCalories = foodEaten - exerciseBurned;
  const remainingDeficit = targetIntake - netCalories;
  const deficitVsTdee = tdee - netCalories;
  const budget = Math.max(1, targetIntake);
  const ratio = remainingDeficit / budget;
  const status: NetDeficit['status'] =
    ratio >= -tolerance ? 'green' : ratio >= -0.5 ? 'amber' : 'red';
  return { foodEaten, exerciseBurned, netCalories, targetIntake, tdee, remainingDeficit, deficitVsTdee, status };
};

/** Recompute macro targets for a new deficit mode using the latest body weight. */
export const recalcForDeficitMode = (
  profile: {
    gender: Gender;
    age: number;
    weightKg: number;
    heightCm: number;
    activity: ActivityLevel;
  },
  mode: DeficitModeKey,
  goalWeightKg?: number,
): GoalPlan => buildGoalPlan(profile.gender, profile.age, profile.weightKg, profile.heightCm, profile.activity, mode, goalWeightKg);

export const computeStreak = (history: Record<string, boolean>): number => {
  let streak = 0;
  let cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (!history[todayKey(cursor)]) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 3650; i += 1) {
    if (history[todayKey(cursor)]) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
};