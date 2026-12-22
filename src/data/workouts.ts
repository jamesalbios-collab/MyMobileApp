import { EXERCISES, SPLITS, WorkoutDay } from '@/data/content';

export const WORKOUT_DAYS: WorkoutDay[] = [
  {
    id: 'ppl-push',
    splitId: 'ppl',
    name: 'Push Day',
    focus: 'Chest, Shoulders, Triceps',
    exercises: EXERCISES.filter((exercise) =>
      ['bench-press', 'overhead-press', 'lateral-raise', 'triceps-pushdown'].includes(exercise.id),
    ),
  },
  {
    id: 'ppl-pull',
    splitId: 'ppl',
    name: 'Pull Day',
    focus: 'Back, Biceps',
    exercises: EXERCISES.filter((exercise) =>
      ['lat-pulldown', 'bent-over-row', 'barbell-curl'].includes(exercise.id),
    ),
  },
  {
    id: 'ppl-legs',
    splitId: 'ppl',
    name: 'Legs Day',
    focus: 'Quads, Hamstrings, Glutes, Core',
    exercises: EXERCISES.filter((exercise) =>
      ['leg-press', 'romanian-deadlift', 'plank'].includes(exercise.id),
    ),
  },
  {
    id: 'ul-upper',
    splitId: 'upperLower',
    name: 'Upper Day',
    focus: 'Chest, Back, Shoulders, Arms',
    exercises: EXERCISES.filter((exercise) =>
      ['bench-press', 'lat-pulldown', 'overhead-press', 'barbell-curl', 'triceps-pushdown', 'lateral-raise'].includes(exercise.id),
    ),
  },
  {
    id: 'ul-lower',
    splitId: 'upperLower',
    name: 'Lower Day',
    focus: 'Quads, Hamstrings, Glutes, Core',
    exercises: EXERCISES.filter((exercise) =>
      ['leg-press', 'romanian-deadlift', 'plank'].includes(exercise.id),
    ),
  },
  {
    id: 'bro-chest',
    splitId: 'bro',
    name: 'Chest Day',
    focus: 'Chest, Triceps',
    exercises: EXERCISES.filter((exercise) => ['bench-press', 'incline-db-press', 'triceps-pushdown'].includes(exercise.id)),
  },
  {
    id: 'bro-back',
    splitId: 'bro',
    name: 'Back Day',
    focus: 'Back, Biceps',
    exercises: EXERCISES.filter((exercise) => ['lat-pulldown', 'bent-over-row', 'barbell-curl'].includes(exercise.id)),
  },
  {
    id: 'bro-shoulders',
    splitId: 'bro',
    name: 'Shoulders Day',
    focus: 'Delts, Triceps',
    exercises: EXERCISES.filter((exercise) => ['overhead-press', 'lateral-raise', 'triceps-pushdown'].includes(exercise.id)),
  },
  {
    id: 'bro-arms',
    splitId: 'bro',
    name: 'Arms Day',
    focus: 'Biceps, Triceps',
    exercises: EXERCISES.filter((exercise) => ['barbell-curl', 'triceps-pushdown', 'lateral-raise'].includes(exercise.id)),
  },
  {
    id: 'bro-legs',
    splitId: 'bro',
    name: 'Legs Day',
    focus: 'Quads, Hamstrings, Glutes',
    exercises: EXERCISES.filter((exercise) => ['leg-press', 'romanian-deadlift', 'plank'].includes(exercise.id)),
  },
];

export const getSplitDays = (splitId: string): WorkoutDay[] =>
  WORKOUT_DAYS.filter((day) => day.splitId === splitId);

export const REST_PRESETS = [30, 60, 90, 120] as const;

export type RestPreset = (typeof REST_PRESETS)[number];