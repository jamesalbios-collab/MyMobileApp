import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PALETTE } from '@/utils/fitness';
import { EXERCISES, SPLITS, type Exercise } from '@/data/content';
import { getSplitDays, REST_PRESETS } from '@/data/workouts';
import { RestTimer } from '@/components/Timer';
import { Card, SectionTitle, EmptyState } from '@/components/ui-kit';
import { useLogs } from '@/components/LogProvider';
import { useAuth } from '@/context/AuthContext';
import {
  bestSetsForUser,
  logWorkoutSession,
  nextSuggestedWeight,
  type BestSet,
  type WorkoutLog,
} from '@/services/database';

type TabId = 'splits' | 'library' | 'timer';

export default function WorkoutsScreen() {
  const [tab, setTab] = useState<TabId>('splits');
  const [splitId, setSplitId] = useState('ppl');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [completedSets, setCompletedSets] = useState<Record<string, boolean[]>>({});
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const { addEntry } = useLogs();
  const { user } = useAuth();
  const userId = user?.id ?? '';

  // Best sets per exercise (for previous-best + progressive overload).
  const [bestSets, setBestSets] = useState<Record<string, BestSet>>({});
  const [recentLogs, setRecentLogs] = useState<WorkoutLog[]>([]);
  const [floatingRestOpen, setFloatingRestOpen] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    (async () => {
      const [sets, logs] = await Promise.all([
        bestSetsForUser(userId),
        (await import('@/services/database')).workoutLogs.findByUserId(userId),
      ]);
      if (!active) return;
      setBestSets(sets);
      setRecentLogs(logs);
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  const days = useMemo(() => getSplitDays(splitId), [splitId]);
  const [activeDayId, setActiveDayId] = useState<string>(days[0]?.id ?? '');

  const toggleSet = (exerciseId: string, index: number) => {
    setCompletedSets((prev) => {
      const current = prev[exerciseId] ?? [];
      const next = [...current];
      next[index] = !next[index];
      return { ...prev, [exerciseId]: next };
    });
  };

  const logSession = async () => {
    if (!userId) return;
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const day = days.find((d) => d.id === activeDayId);
    const exerciseCount = day?.exercises.length ?? 0;
    const calories = exerciseCount * 60;
    const logId = `${Date.now()}-workout`;
    await logWorkoutSession({
      userId,
      id: logId,
      date,
      routineName: day?.name ?? 'Workout',
      exerciseName: exerciseCount > 0 && day ? `${day.exercises[0].name} +${exerciseCount - 1} more` : 'Workout',
      sets: exerciseCount,
      reps: 10,
      weightKg: 0,
      notes: `Logged from ${day?.name ?? 'workout'} session`,
      createdAt: now.getTime(),
    });
    // Keep the legacy LogProvider in sync so dashboard totals stay accurate.
    await addEntry({
      id: logId,
      date,
      type: 'workout',
      label: `${day?.name ?? 'Workout'} session`,
      calories,
      minutes: 50,
      createdAt: now.getTime(),
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>Training</Text>
            <Text style={styles.title}>Workouts</Text>
          </View>
          <View style={styles.tabRow}>
            {(
              [
                ['splits', 'Splits', 'layers-outline'],
                ['library', 'Library', 'book-outline'],
                ['timer', 'Rest Timer', 'timer-outline'],
              ] as const
            ).map(([id, label, icon]) => (
              <TouchableOpacity
                key={id}
                style={[styles.tab, tab === id && styles.tabActive]}
                onPress={() => setTab(id)}
              >
                <Ionicons name={icon as never} size={16} color={tab === id ? '#0F172A' : PALETTE.muted} />
                <Text style={[styles.tabText, tab === id && { color: '#0F172A' }]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {tab === 'splits' ? (
          <>
            <Card>
              <SectionTitle title="Workout Splits" subtitle="Choose a structured split and day" />
              <View style={styles.splitRow}>
                {SPLITS.map((split) => (
                  <TouchableOpacity
                    key={split.id}
                    style={[styles.splitCard, splitId === split.id && styles.splitCardActive]}
                    onPress={() => {
                      setSplitId(split.id);
                      const first = getSplitDays(split.id)[0];
                      if (first) setActiveDayId(first.id);
                    }}
                  >
                    <Text style={[styles.splitName, splitId === split.id && { color: PALETTE.text }]}>{split.name}</Text>
                    <Text style={styles.splitMeta}>{split.frequency}</Text>
                    <Text style={styles.splitDesc}>{split.description}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.dayRow}>
                {days.map((day) => (
                  <TouchableOpacity
                    key={day.id}
                    style={[styles.dayChip, activeDayId === day.id && styles.dayChipActive]}
                    onPress={() => setActiveDayId(day.id)}
                  >
                    <Text style={[styles.dayChipText, activeDayId === day.id && { color: '#0F172A' }]}>{day.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>

            {days.find((day) => day.id === activeDayId) ? (
              days
                .filter((day) => day.id === activeDayId)
                .map((day) => (
                  <View key={day.id} style={styles.dayBlock}>
                    <Card>
                      <SectionTitle title={day.name} subtitle={day.focus} />
                      {day.exercises.length === 0 ? (
                        <EmptyState title="No exercises in this slot" />
                      ) : (
                        day.exercises.map((exercise) => (
<ExerciseCard
                              key={exercise.id}
                              exercise={exercise}
                              completed={completedSets[exercise.id] ?? []}
                              best={bestSets[exercise.name]}
                              previous={previousBestFor(exercise.name, recentLogs)}
                              onToggleSet={(index) => toggleSet(exercise.id, index)}
                              onExpand={() => setExpanded(expanded === exercise.id ? null : exercise.id)}
                              expanded={expanded === exercise.id}
                              onUseTimer={() => setActiveExercise(exercise)}
                              onStartRest={() => setFloatingRestOpen(true)}
                            />
                        ))
                      )}
                      <View style={{ marginTop: 12 }}>
                        <TouchableOpacity style={styles.logButton} onPress={logSession}>
                          <Ionicons name="checkmark-circle-outline" size={18} color="#0F172A" />
                          <Text style={styles.logButtonText}>Log This Session (+260 kcal)</Text>
                        </TouchableOpacity>
                      </View>
                    </Card>
                  </View>
                ))
            ) : null}
          </>
        ) : tab === 'library' ? (
          <Card>
            <SectionTitle title="Exercise Library" subtitle={`${EXERCISES_COUNT} exercises with setup & form guides`} />
            {EXERCISES_LIST.map((exercise) => (
              <ExerciseCard
                key={exercise.id}
                exercise={exercise}
                completed={[]}
                best={bestSets[exercise.name]}
                previous={undefined}
                onToggleSet={() => {}}
                onExpand={() => setExpanded(expanded === exercise.id ? null : exercise.id)}
                expanded={expanded === exercise.id}
                onUseTimer={() => setActiveExercise(exercise)}
                onStartRest={() => setFloatingRestOpen(true)}
              />
            ))}
          </Card>
        ) : (
          <RestTimerCard onPickExercise={setActiveExercise} />
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      {activeExercise ? (
        <View style={styles.timerOverlay}>
          <View style={styles.timerSheet}>
            <Text style={styles.timerTitle}>{activeExercise.name}</Text>
            <RestTimer duration={activeExercise.restSeconds} />
            <TouchableOpacity style={styles.logButton} onPress={() => setActiveExercise(null)}>
              <Text style={styles.logButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {floatingRestOpen ? (
        <FloatingRestTimer onClose={() => setFloatingRestOpen(false)} />
      ) : null}
    </SafeAreaView>
  );
}

const EXERCISES_LIST = EXERCISES;

const EXERCISES_COUNT = EXERCISES_LIST.length;

/** Most recent logged set for an exercise (for the "last time" line). */
const previousBestFor = (
  exerciseName: string,
  logs: WorkoutLog[],
): { weightKg: number; reps: number; date: string } | undefined => {
  const match = logs
    .filter((log) => log.exerciseName === exerciseName)
    .sort((a, b) => b.createdAt - a.createdAt)[0];
  return match ? { weightKg: match.weightKg, reps: match.reps, date: match.date } : undefined;
};

const ExerciseCard: React.FC<{
  exercise: Exercise;
  completed: boolean[];
  best?: BestSet;
  previous?: { weightKg: number; reps: number; date: string } | undefined;
  onToggleSet: (index: number) => void;
  onExpand: () => void;
  expanded: boolean;
  onUseTimer: () => void;
  onStartRest: () => void;
}> = ({ exercise, completed, best, previous, onToggleSet, onExpand, expanded, onUseTimer, onStartRest }) => {
  const repValues = exercise.reps.match(/\d+/g) ?? [];
  const topOfRange = Number(repValues[repValues.length - 1] ?? 0);
  const canIncrease = !!best && best.bestReps >= topOfRange && best.bestWeightKg > 0;
  const suggested = canIncrease ? nextSuggestedWeight(best.bestWeightKg) : null;

  return (
    <View style={styles.exerciseCard}>
      <View style={styles.exerciseHeader}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.exerciseName}>{exercise.name}</Text>
          <Text style={styles.exerciseMeta}>
            {exercise.muscles.join(' · ')} · {exercise.sets} × {exercise.reps} · {exercise.equipment}
          </Text>
        </View>
        <TouchableOpacity style={styles.timerBadge} onPress={onUseTimer}>
          <Ionicons name="timer-outline" size={16} color={PALETTE.burn} />
        </TouchableOpacity>
      </View>

      {best ? (
        <View style={styles.bestRow}>
          <Ionicons name="trending-up-outline" size={14} color={PALETTE.accent} />
          <Text style={styles.bestText}>
            Prev best: {best.bestWeightKg} kg × {best.bestReps} (1RM ~{best.estimated1RM})
          </Text>
          {previous ? (
            <Text style={styles.previousText}>
              {' '}· last {previous.date}: {previous.weightKg}×{previous.reps}
            </Text>
          ) : null}
        </View>
      ) : (
        <View style={styles.bestRow}>
          <Ionicons name="information-circle-outline" size={14} color={PALETTE.muted} />
          <Text style={styles.bestText}>No previous sets logged yet</Text>
        </View>
      )}

      {canIncrease && suggested ? (
        <View style={styles.increaseBadge}>
          <Ionicons name="arrow-up-outline" size={14} color="#0F172A" />
          <Text style={styles.increaseText}>
            Ready to increase weight → {suggested} kg (+2.5 kg)
          </Text>
        </View>
      ) : null}

      <View style={styles.setRow}>
        {Array.from({ length: exercise.sets }).map((_, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.setBox, completed[index] && styles.setBoxDone]}
            onPress={() => onToggleSet(index)}
          >
            <Text style={[styles.setText, completed[index] && { color: '#0F172A' }]}>
              {completed[index] ? '✓' : `${index + 1}`}
            </Text>
          </TouchableOpacity>
        ))}
        <View style={styles.restInfo}>
          <Text style={styles.restText}>Rest {exercise.restSeconds}s</Text>
        </View>
        <TouchableOpacity style={styles.restStartBtn} onPress={onStartRest}>
          <Ionicons name="timer-outline" size={14} color="#0F172A" />
          <Text style={styles.restStartText}>Rest</Text>
        </TouchableOpacity>
      </View>

    <TouchableOpacity style={styles.expandButton} onPress={onExpand}>
      <Text style={styles.expandText}>
        {expanded ? 'Hide Gym Setup & Form' : 'Gym Setup & Form'}
      </Text>
      <Ionicons name={expanded ? 'chevron-up-outline' : 'chevron-down-outline'} size={16} color={PALETTE.muted} />
    </TouchableOpacity>

    {expanded ? (
      <View style={styles.setupBox}>
        <SetupRow label="Bench / Incline" value={exercise.setup.bench} />
        <SetupRow label="Cable Pulley" value={exercise.setup.cables} />
        <SetupRow label="Barbell / Rack" value={exercise.setup.barbell} />
        <SetupRow label="Grip" value={exercise.setup.grip} />
        <Text style={styles.mistakesTitle}>Common form mistakes</Text>
        {exercise.setup.mistakes.map((mistake) => (
          <View key={mistake} style={styles.mistakeRow}>
            <Text style={styles.mistakeBullet}>•</Text>
            <Text style={styles.mistakeText}>{mistake}</Text>
          </View>
        ))}
      </View>
    ) : null}
  </View>
);
};

const REST_PRESET_SECONDS = [30, 60, 90, 120] as const;

/** Floating, always-accessible rest timer with quick presets and start/pause/reset. */
const FloatingRestTimer: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [seconds, setSeconds] = useState(60);
  const [total, setTotal] = useState(60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running || seconds <= 0) return;
    const tick = setTimeout(() => {
      if (seconds <= 1) {
        setSeconds(0);
        setRunning(false);
      } else {
        setSeconds((current) => current - 1);
      }
    }, 1000);
    return () => clearTimeout(tick);
  }, [running, seconds]);

  const startPreset = (value: number) => {
    setTotal(value);
    setSeconds(value);
    setRunning(true);
  };

  const reset = () => {
    setRunning(false);
    setSeconds(total);
  };

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return (
    <View style={styles.floatingOverlay}>
      <View style={styles.floatingCard}>
        <View style={styles.floatingHeader}>
          <Text style={styles.floatingTitle}>Rest Timer</Text>
          <TouchableOpacity onPress={onClose} hitSlop={10}>
            <Ionicons name="close-circle-outline" size={22} color={PALETTE.muted} />
          </TouchableOpacity>
        </View>

        <View style={styles.presetRow}>
          {REST_PRESET_SECONDS.map((value) => (
            <TouchableOpacity
              key={value}
              style={[
                styles.presetChip,
                total === value && seconds === value && !running && styles.presetChipActive,
              ]}
              onPress={() => startPreset(value)}
            >
              <Text style={styles.presetText}>{value}s</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.floatingTime}>
          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </Text>

        <View style={styles.floatingActions}>
          <TouchableOpacity
            style={[styles.floatingBtn, styles.floatingBtnPrimary, running && { opacity: 0.7 }]}
            onPress={() => (running ? setRunning(false) : setRunning(true))}
          >
            <Ionicons name={running ? 'pause' : 'play'} size={16} color="#0F172A" />
            <Text style={styles.floatingBtnText}>{running ? 'Pause' : 'Start'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.floatingBtn, styles.floatingBtnGhost]} onPress={reset}>
            <Ionicons name="refresh" size={16} color={PALETTE.text} />
            <Text style={styles.floatingBtnTextGhost}>Reset</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const SetupRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.setupRow}>
    <Text style={styles.setupLabel}>{label}</Text>
    <Text style={styles.setupValue}>{value}</Text>
  </View>
);

const RestTimerCard: React.FC<{ onPickExercise: (exercise: Exercise) => void }> = ({ onPickExercise }) => {
  const [duration, setDuration] = useState(60);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [running, setRunning] = useState(false);

  React.useEffect(() => {
    if (!running || secondsLeft <= 0) return;
    const timer = setTimeout(() => {
      if (secondsLeft <= 1) {
        setRunning(false);
        setSecondsLeft(duration);
      } else {
        setSecondsLeft((previous) => previous - 1);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [running, secondsLeft, duration]);

  return (
    <Card>
      <SectionTitle title="Rest Timer" subtitle="Presets or pick an exercise for its rest time" />
      <View style={styles.timerPresets}>
        {REST_PRESETS.map((value) => (
          <TouchableOpacity
            key={value}
            style={[styles.timerPreset, duration === value && styles.timerPresetActive]}
            onPress={() => {
              setDuration(value);
              setSecondsLeft(value);
              setRunning(false);
            }}
          >
            <Text style={[styles.timerPresetText, duration === value && { color: '#0F172A' }]}>{value}s</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.timerDisplay}>
        <Text style={styles.timerTime}>
          {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
        </Text>
      </View>
      <View style={styles.timerActions}>
        <TouchableOpacity
          style={[styles.timerBtn, { backgroundColor: running ? PALETTE.cardElevated : PALETTE.accent }]}
          onPress={() => (running ? setRunning(false) : setRunning(true))}
        >
          <Text style={{ color: '#0F172A', fontWeight: '900' }}>{running ? 'Pause' : 'Start'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.timerBtn, { backgroundColor: PALETTE.cardElevated, borderWidth: 1, borderColor: PALETTE.border }]}
          onPress={() => {
            setRunning(false);
            setSecondsLeft(duration);
          }}
        >
          <Text style={{ color: PALETTE.text, fontWeight: '800' }}>Reset</Text>
        </TouchableOpacity>
      </View>
      <View style={{ marginTop: 16, gap: 8 }}>
        <Text style={styles.setupLabel}>Quick pick exercise rest</Text>
        <View style={styles.quickExerciseRow}>
          {EXERCISES_LIST.slice(0, 6).map((exercise) => (
            <TouchableOpacity
              key={exercise.id}
              style={styles.quickExerciseChip}
              onPress={() => {
                setDuration(exercise.restSeconds);
                setSecondsLeft(exercise.restSeconds);
                setRunning(false);
                onPickExercise(exercise);
              }}
            >
              <Text style={styles.quickExerciseText} numberOfLines={2}>
                {exercise.name}
              </Text>
              <Text style={styles.quickExerciseRest}>{exercise.restSeconds}s</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALETTE.bg },
  content: { padding: 18, gap: 14, paddingBottom: 140 },
  header: { gap: 12, paddingTop: 8 },
  eyebrow: { color: PALETTE.burn, fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  title: { color: PALETTE.text, fontSize: 28, fontWeight: '900' },
  tabRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: PALETTE.cardElevated,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  tabActive: { backgroundColor: PALETTE.accent, borderColor: PALETTE.accent },
  tabText: { color: PALETTE.muted, fontSize: 13, fontWeight: '800' },
  splitRow: { gap: 10 },
  splitCard: {
    backgroundColor: '#0B1220',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
    gap: 4,
  },
  splitCardActive: { borderColor: PALETTE.accent },
  splitName: { color: PALETTE.muted, fontSize: 15, fontWeight: '800' },
  splitMeta: { color: PALETTE.burn, fontSize: 12, fontWeight: '800' },
  splitDesc: { color: PALETTE.muted, fontSize: 12, lineHeight: 17 },
  dayRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 12 },
  dayChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: PALETTE.cardElevated,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  dayChipActive: { backgroundColor: PALETTE.burn, borderColor: PALETTE.burn },
  dayChipText: { color: PALETTE.muted, fontSize: 13, fontWeight: '800' },
  dayBlock: { gap: 12 },
  exerciseCard: {
    backgroundColor: '#0B1220',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
    gap: 12,
    marginBottom: 12,
  },
  exerciseHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  exerciseName: { color: PALETTE.text, fontSize: 16, fontWeight: '900' },
  exerciseMeta: { color: PALETTE.muted, fontSize: 12, lineHeight: 17 },
  timerBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: PALETTE.cardElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  setBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: PALETTE.cardElevated,
    borderWidth: 1,
    borderColor: PALETTE.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setBoxDone: { backgroundColor: PALETTE.accent, borderColor: PALETTE.accent },
  setText: { color: PALETTE.text, fontSize: 16, fontWeight: '900' },
  restInfo: { marginLeft: 'auto' },
  restText: { color: PALETTE.muted, fontSize: 12, fontWeight: '700' },
  expandButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  expandText: { color: PALETTE.accent, fontSize: 13, fontWeight: '800' },
  setupBox: {
    backgroundColor: PALETTE.cardElevated,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  setupRow: { gap: 2 },
  setupLabel: { color: PALETTE.burn, fontSize: 11, fontWeight: '900', letterSpacing: 0.5, textTransform: 'uppercase' },
  setupValue: { color: PALETTE.text, fontSize: 13, lineHeight: 19 },
  mistakesTitle: { color: PALETTE.text, fontSize: 13, fontWeight: '900', marginTop: 4 },
  mistakeRow: { flexDirection: 'row', gap: 8 },
  mistakeBullet: { color: PALETTE.burn, fontWeight: '900' },
  mistakeText: { color: PALETTE.muted, fontSize: 13, lineHeight: 19, flex: 1 },
  logButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: PALETTE.accent,
    borderRadius: 12,
    paddingVertical: 14,
  },
  logButtonText: { color: '#0F172A', fontWeight: '900', fontSize: 14 },
  timerOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(2,6,23,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  timerSheet: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: PALETTE.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 20,
    gap: 14,
  },
  timerTitle: { color: PALETTE.text, fontSize: 18, fontWeight: '900', textAlign: 'center' },
  timerPresets: { flexDirection: 'row', gap: 8 },
  timerPreset: {
    flex: 1,
    backgroundColor: PALETTE.cardElevated,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  timerPresetActive: { backgroundColor: PALETTE.burn, borderColor: PALETTE.burn },
  timerPresetText: { color: PALETTE.text, fontWeight: '900' },
  timerDisplay: { alignItems: 'center', paddingVertical: 10 },
  timerTime: { color: PALETTE.text, fontSize: 48, fontWeight: '900', fontVariant: ['tabular-nums'] },
  timerActions: { flexDirection: 'row', gap: 10 },
  timerBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  quickExerciseRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickExerciseChip: {
    width: '48%',
    backgroundColor: '#0B1220',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 10,
    gap: 4,
  },
  quickExerciseText: { color: PALETTE.text, fontSize: 12, fontWeight: '700' },
  quickExerciseRest: { color: PALETTE.burn, fontSize: 11, fontWeight: '800' },
  bestRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' },
  bestText: { color: PALETTE.muted, fontSize: 12, fontWeight: '700' },
  previousText: { color: PALETTE.muted, fontSize: 11, fontWeight: '600' },
  increaseBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: PALETTE.accent,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 8,
  },
  increaseText: { color: '#0F172A', fontSize: 12, fontWeight: '900' },
  restStartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
    backgroundColor: PALETTE.cardElevated,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  restStartText: { color: PALETTE.text, fontSize: 12, fontWeight: '900' },
  floatingOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(2,6,23,0.7)',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    padding: 20,
  },
  floatingCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: PALETTE.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 20,
    gap: 14,
  },
  floatingHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  floatingTitle: { color: PALETTE.text, fontSize: 18, fontWeight: '900' },
  presetRow: { flexDirection: 'row', gap: 8 },
  presetChip: {
    flex: 1,
    backgroundColor: '#0B1220',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingVertical: 10,
    alignItems: 'center',
  },
  presetChipActive: { backgroundColor: PALETTE.accent, borderColor: PALETTE.accent },
  presetText: { color: PALETTE.text, fontWeight: '900', fontSize: 13 },
  floatingTime: {
    color: PALETTE.text,
    fontSize: 48,
    fontWeight: '900',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  floatingActions: { flexDirection: 'row', gap: 10 },
  floatingBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  floatingBtnPrimary: { backgroundColor: PALETTE.accent },
  floatingBtnGhost: { backgroundColor: PALETTE.cardElevated, borderWidth: 1, borderColor: PALETTE.border },
  floatingBtnText: { color: '#0F172A', fontWeight: '900' },
  floatingBtnTextGhost: { color: PALETTE.text, fontWeight: '900' },
});