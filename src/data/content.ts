import { GOALS } from '@/utils/fitness';

export type GoalKey = keyof typeof GOALS;

export const ACTIVITY_LABELS: Record<string, string> = {
  sedentary: 'Sedentary',
  light: 'Lightly active',
  moderate: 'Moderately active',
  active: 'Very active',
  athlete: 'Extremely active',
};

export const GOAL_LABELS: Record<GoalKey, string> = {
  fatLoss: GOALS.fatLoss.label,
  muscleGain: GOALS.muscleGain.label,
  recomp: GOALS.recomp.label,
};

export const MEAL_GENDERS = ['men', 'women'] as const;
export type MealGender = (typeof MEAL_GENDERS)[number];

export const MEAL_GOALS = ['fatLoss', 'muscleGain'] as const;
export type MealGoal = (typeof MEAL_GOALS)[number];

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

export type Split = {
  id: string;
  name: string;
  description: string;
  days: string[];
  frequency: string;
};

export type Exercise = {
  id: string;
  name: string;
  muscles: string[];
  sets: number;
  reps: string;
  restSeconds: number;
  equipment: string;
  setup: {
    bench: string;
    cables: string;
    barbell: string;
    grip: string;
    mistakes: string[];
  };
};

export type WorkoutDay = {
  id: string;
  splitId: string;
  name: string;
  focus: string;
  exercises: Exercise[];
};

export const SPLITS: Split[] = [
  {
    id: 'ppl',
    name: 'Push / Pull / Legs (PPL)',
    description: 'Three-day rotation, six days per week. Push, pull and legs each once weekly per session type.',
    days: ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs', 'Rest'],
    frequency: '6x / week',
  },
  {
    id: 'upperLower',
    name: 'Upper / Lower',
    description: 'Four sessions per week alternating upper and lower body for balanced frequency.',
    days: ['Upper', 'Lower', 'Rest', 'Upper', 'Lower', 'Rest', 'Rest'],
    frequency: '4x / week',
  },
  {
    id: 'bro',
    name: 'Bro Split',
    description: 'Five-day body-part split: Chest, Back, Shoulders, Arms, Legs.',
    days: ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Rest', 'Rest'],
    frequency: '5x / week',
  },
];

export const EXERCISES: Exercise[] = [
  {
    id: 'bench-press',
    name: 'Barbell Bench Press',
    muscles: ['Chest', 'Triceps', 'Front Delts'],
    sets: 4,
    reps: '6–10',
    restSeconds: 120,
    equipment: 'Barbell, flat bench, rack',
    setup: {
      bench: 'Flat bench at 0° incline; shoulder blades retracted, feet planted on floor.',
      cables: 'N/A — barbell bench. If using dumbbells, feet stay planted and press straight up.',
      barbell: 'Rack pins at chest height. Unhook by rotating the bar 90°, then lower to chest.',
      grip: 'Shoulder-width, just outside the shoulders; wrists neutral over forearms.',
      mistakes: ['Bouncing bar off chest', 'Elbows flared at 90°', 'Lifting hips off the bench'],
    },
  },
  {
    id: 'incline-db-press',
    name: 'Incline Dumbbell Press',
    muscles: ['Upper Chest', 'Front Delts', 'Triceps'],
    sets: 4,
    reps: '8–12',
    restSeconds: 90,
    equipment: 'Dumbbells, incline bench 30°',
    setup: {
      bench: 'Incline bench at 30° (not above 45°); shoulder blades back, glutes on the pad.',
      cables: 'N/A — dumbbell press. Keep the bench fixed for the whole set.',
      barbell: 'N/A — dumbbells. Start with dumbbells at chest level, palms forward.',
      grip: 'Neutral grip, dumbbells stacked over shoulders, wrists straight.',
      mistakes: ['Bench too steep (turns it into a shoulder press)', 'Letting dumbbells drift forward', 'Half range of motion'],
    },
  },
  {
    id: 'overhead-press',
    name: 'Standing Overhead Press',
    muscles: ['Shoulders', 'Triceps', 'Upper Chest'],
    sets: 4,
    reps: '6–10',
    restSeconds: 120,
    equipment: 'Barbell or dumbbells',
    setup: {
      bench: 'N/A — standing. Brace core, ribcage down, feet shoulder-width.',
      cables: 'Cable shoulder press: set pulley to shoulder height, stack centered.',
      barbell: 'Bar at collarbone, grip slightly wider than shoulders, screw shoulders down.',
      grip: 'Around the bar with a neutral wrist; do not roll hands forward.',
      mistakes: ['Excessive lower-back arch', 'Pressing bars forward instead of up', 'Dropping elbows too early'],
    },
  },
  {
    id: 'lat-pulldown',
    name: 'Lat Pulldown',
    muscles: ['Lats', 'Biceps', 'Mid Back'],
    sets: 4,
    reps: '8–12',
    restSeconds: 90,
    equipment: 'Cable lat pulldown',
    setup: {
      bench: 'N/A — seated on the pulldown pad; chest up, slight lean back.',
      cables: 'Set pulley high (overhead), choose a wide neutral or pronated grip.',
      barbell: 'N/A — cable bar. Kneel or sit and keep torso upright.',
      grip: 'Shoulder-width plus a little, thumbs wrapped around the bar.',
      mistakes: ['Pulling with the arms only', 'Rocking the torso back too far', 'Letting shoulders shrug up'],
    },
  },
  {
    id: 'bent-over-row',
    name: 'Bent-Over Barbell Row',
    muscles: ['Back', 'Biceps', 'Rear Delts'],
    sets: 4,
    reps: '6–10',
    restSeconds: 120,
    equipment: 'Barbell, bench (optional support)',
    setup: {
      bench: 'Optional: chest-supported row with chest on an incline bench at 30°.',
      cables: 'Seated cable row: pulley low, chest pad on, neutral grip.',
      barbell: 'Hinge to ~45°, bar over mid-foot, lats engaged before the pull.',
      grip: 'Double-overhand, slightly wider than shoulders.',
      mistakes: ['Rounding the lower back', 'Using momentum to swing the bar', 'Elbows flaring out wide'],
    },
  },
  {
    id: 'barbell-curl',
    name: 'Barbell Biceps Curl',
    muscles: ['Biceps', 'Forearms'],
    sets: 3,
    reps: '8–12',
    restSeconds: 90,
    equipment: 'Barbell',
    setup: {
      bench: 'N/A — standing, or seated on a bench with back supported.',
      cables: 'Cable curl: pulley low, rope or bar attachment.',
      barbell: 'Feet shoulder-width, torso upright, elbows pinned to sides.',
      grip: 'Shoulder-width, palms forward, wrists straight.',
      mistakes: ['Swinging the torso', 'Elbows drifting forward', 'Cutting the top half of the rep'],
    },
  },
  {
    id: 'triceps-pushdown',
    name: 'Cable Triceps Pushdown',
    muscles: ['Triceps'],
    sets: 3,
    reps: '10–15',
    restSeconds: 60,
    equipment: 'Cable, rope or straight bar',
    setup: {
      bench: 'N/A — standing, elbows at your sides.',
      cables: 'Set the high pulley to the top, rope for pressdowns for a better stretch.',
      barbell: 'N/A — cable. Keep upper arms still and tucked.',
      grip: 'Neutral on the rope or grip the bar with straight wrists.',
      mistakes: ['Elbows flaring out', 'Swinging the body', 'Partial range at the bottom'],
    },
  },
  {
    id: 'lateral-raise',
    name: 'Dumbbell Lateral Raise',
    muscles: ['Side Delts'],
    sets: 3,
    reps: '12–15',
    restSeconds: 60,
    equipment: 'Dumbbells',
    setup: {
      bench: 'N/A — standing, slight forward lean with a soft knee.',
      cables: 'Cable lateral raise: low pulley, single arm if needed.',
      barbell: 'N/A — dumbbells. Start with arms at your sides, slight bend in elbows.',
      grip: 'Neutral grip, thumbs slightly forward, wrists straight.',
      mistakes: ['Swinging with the hips', 'Going above shoulder height', 'Using too heavy a weight'],
    },
  },
  {
    id: 'leg-press',
    name: 'Leg Press',
    muscles: ['Quads', 'Glutes', 'Hamstrings'],
    sets: 4,
    reps: '8–12',
    restSeconds: 120,
    equipment: 'Leg press machine',
    setup: {
      bench: 'Adjust the back pad so your knees align with the machine pivot; feet mid-platform.',
      cables: 'N/A — leg press machine.',
      barbell: 'N/A — sled. Lock the safety stops before lowering.',
      grip: 'Feet shoulder-width, toes slightly out, no grip needed.',
      mistakes: ['Knees caving in', 'Going too deep and lifting the hips', 'Locking knees hard at the top'],
    },
  },
  {
    id: 'romanian-deadlift',
    name: 'Romanian Deadlift',
    muscles: ['Hamstrings', 'Glutes', 'Lower Back'],
    sets: 3,
    reps: '6–10',
    restSeconds: 120,
    equipment: 'Barbell',
    setup: {
      bench: 'N/A — standing, or stand with shins close to a rack for setup.',
      cables: 'Cable pull-through: pulley low, rope between legs.',
      barbell: 'Hips back, soft knees, bar sliding down the thighs; back flat.',
      grip: 'Double-overhand, just outside the feet; straps allowed for high rep sets.',
      mistakes: ['Rounding the spine', 'Turning it into a squat', 'Bar drifting away from the body'],
    },
  },
  {
    id: 'plank',
    name: 'Plank',
    muscles: ['Core', 'Shoulders'],
    sets: 3,
    reps: '30–60s',
    restSeconds: 60,
    equipment: 'Mat',
    setup: {
      bench: 'N/A — mat on the floor, forearms and toes down.',
      cables: 'N/A.',
      barbell: 'N/A.',
      grip: 'Forearms down, hands shoulder-width, or hands on the floor.',
      mistakes: ['Hips sagging or piking up', 'Holding breath', 'Going past a flat line'],
    },
  },
];

export const CARDIO_PROGRAMS = [
  {
    id: 'treadmill-12-3-30',
    name: '12-3-30 Incline Treadmill Walk',
    category: 'Walking',
    met: 8.0,
    durationMin: 30,
    description:
      'Set the treadmill to 12% incline and 3.0 mph. Walk for 12 minutes, rest for 3 minutes, repeat 3 rounds (or 30 minutes continuous).',
    muscles: ['Calories', 'Legs', 'Cardiovascular'],
    tips: ['Keep hands off the rails', 'Tall posture, quick cadence', 'Progress incline before speed'],
  },
  {
    id: 'hiit-sprints',
    name: '20-Min HIIT Sprints',
    category: 'HIIT',
    met: 12.0,
    durationMin: 20,
    description:
      '30 seconds all-out sprint, 90 seconds easy recovery, repeated for 20 minutes. Warm up 5 minutes and cool down 5 minutes.',
    muscles: ['Calories', 'Legs', 'Cardio (anaerobic)'],
    tips: ['Sprint at 90–100% effort', 'Do not sprint on fresh joints cold', 'Walk the recovery intervals'],
  },
  {
    id: 'cycling-endurance',
    name: 'Stationary Cycling Endurance',
    category: 'Cycling',
    met: 7.0,
    durationMin: 45,
    description:
      'Indoor bike at a steady 70–80 rpm with moderate resistance for 45 minutes. Keep cadence consistent and breathe through the nose if possible.',
    muscles: ['Calories', 'Legs', 'Cardiovascular'],
    tips: ['Resistance moderate, not max', 'Keep a flat back on the saddle', 'Hydrate every 10 minutes'],
  },
  {
    id: 'jump-rope',
    name: 'Jump Rope Fat Burner',
    category: 'Jump Rope',
    met: 11.0,
    durationMin: 15,
    description:
      'Interval style: 1 minute fast jump rope, 30 seconds rest, repeat 15 rounds. Surface: wood or rubber mat.',
    muscles: ['Calories', 'Calves', 'Cardio'],
    tips: ['Small hops, soft knees', 'Stay on the balls of your feet', 'Start with 10 rounds if new'],
  },
  {
    id: 'rowing-intervals',
    name: 'Rowing Machine Intervals',
    category: 'Rowing',
    met: 9.0,
    durationMin: 25,
    description:
      '500m hard / 250m easy, repeated for 25 minutes. Use the legs-drive, legs-pull, body swing, body return sequence.',
    muscles: ['Calories', 'Back', 'Legs', 'Cardio'],
    tips: ['Drive with legs first', 'Keep the recovery long enough to stay sharp', 'Adjust foot straps snugly'],
  },
] as const;

export const ROUTINE_TEMPLATE = [
  { time: '06:30', label: 'Wake Up & 500ml Water', icon: 'sunny-outline' },
  { time: '07:00', label: 'Fasted Cardio / Mobility (20 min)', icon: 'fitness-outline' },
  { time: '08:00', label: 'High-Protein Breakfast', icon: 'nutrition-outline' },
  { time: '12:30', label: 'Lunch + hydration check', icon: 'restaurant-outline' },
  { time: '17:00', label: 'Pre-Workout (banana + protein)', icon: 'basket-outline' },
  { time: '17:30', label: 'Gym Strength Session', icon: 'barbell-outline' },
  { time: '19:30', label: 'Post-Workout Meal', icon: 'restaurant-outline' },
  { time: '21:00', label: 'Mobility & Stretching (15 min)', icon: 'body-outline' },
  { time: '22:00', label: 'Wind Down, No Screens', icon: 'moon-outline' },
] as const;

export const MOBILITY_GUIDE = [
  {
    id: 'cat-cow',
    name: 'Cat-Cow',
    target: 'Spine',
    seconds: 45,
    cue: 'Alternate arching and rounding slowly with the breath.',
  },
  {
    id: 'worlds-greatest-stretch',
    name: "World's Greatest Stretch",
    target: 'Hips / Thoracic',
    seconds: 60,
    cue: 'Half-kneel, rotate the top arm across the body, then reach up.',
  },
  {
    id: 'hip-flexor',
    name: 'Half-Kneeling Hip Flexor Stretch',
    target: 'Hip Flexors',
    seconds: 45,
    cue: 'Squeeze the glute on the back leg, tuck the pelvis, do not arch the low back.',
  },
  {
    id: 'thoracic-rotation',
    name: 'Thoracic Rotation (Open Book)',
    target: 'Upper Back',
    seconds: 45,
    cue: 'Lie on your side, slide the top arm across, keep the low back still.',
  },
  {
    id: 'hamstring',
    name: 'Standing Hamstring Stretch',
    target: 'Hamstrings',
    seconds: 40,
    cue: 'Hinge from the hips with a flat back, feel it behind the thigh.',
  },
  {
    id: 'calf',
    name: 'Calf Stretch on Wall',
    target: 'Calves / Ankles',
    seconds: 40,
    cue: 'Straight leg and bent knee versions, keep the heel down.',
  },
] as const;

export const GOAL_TEXT: Record<GoalKey, { gain: string; loss: string }> = {
  fatLoss: { gain: '–15%', loss: '+15%' },
  muscleGain: { gain: '+15%', loss: '–15%' },
  recomp: { gain: '±0%', loss: '±0%' },
};

export const waterGoalForGender = (gender: string): number => (gender === 'female' ? 2000 : 2500);

export const DEFAULT_GENDER_WATER: Record<string, number> = {
  men: 2500,
  women: 2000,
};