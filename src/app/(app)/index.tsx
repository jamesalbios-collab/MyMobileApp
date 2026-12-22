import { useLogs } from "@/components/LogProvider";
import { useAuth } from "@/context/AuthContext";
import { MacroSummary } from "@/components/Macros";
import { ProfileModal } from "@/components/ProfileModal";
import {
  Button,
  Card,
  EmptyState,
  ProgressBar,
  SectionTitle,
  StatBox,
} from "@/components/ui-kit";
import {
  ACTIVITY_LABELS,
  GOAL_LABELS,
  waterGoalForGender,
} from "@/constants/fitness";
import {
  logCardioSession,
  logWaterIntake,
  logWorkoutSession,
} from "@/services/database";
import type { LogEntry, LogEntryType } from "@/storage/store";
import {
  calculateProfile,
  computeNetDeficit,
  computeStreak,
  DEFICIT_MODE_ORDER,
  deficitMode as getDeficitMode,
  buildGoalPlan,
  formatTimeline,
  PALETTE,
  type MacroTargets,
  type DeficitModeKey,
} from "@/utils/fitness";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const QUICK_ACTIONS = [
  {
    icon: "barbell-outline",
    label: "Workout",
    route: "/workouts",
    color: PALETTE.accent,
  },
  {
    icon: "timer-outline",
    label: "Cardio",
    route: "/cardio",
    color: PALETTE.burn,
  },
  {
    icon: "restaurant-outline",
    label: "Meals",
    route: "/meals",
    color: "#38BDF8",
  },
  {
    icon: "list-outline",
    label: "Routine",
    route: "/routine",
    color: "#A78BFA",
  },
];

export default function DashboardScreen() {
  const router = useRouter();
  const { user, updateProfile } = useAuth();
  const userId = user?.id ?? "";
  const {
    entries,
    todayEntries,
    caloriesBurned,
    caloriesConsumed,
    waterMl,
    addEntry,
    removeEntry,
  } = useLogs();
  const [profileModal, setProfileModal] = useState(false);
  const profile = user;
  const deficitMode = (profile?.deficitMode as DeficitModeKey | undefined) ?? 'standard';

  const targets: MacroTargets | null = useMemo(() => {
    if (!profile) return null;
    return calculateProfile(
      profile.gender,
      profile.age,
      profile.weightKg,
      profile.heightCm,
      profile.activity as "moderate",
      deficitMode,
    );
  }, [profile, deficitMode]);

  const plan = useMemo(() => {
    if (!profile) return null;
    return buildGoalPlan(
      profile.gender,
      profile.age,
      profile.weightKg,
      profile.heightCm,
      profile.activity as "moderate",
      deficitMode,
    );
  }, [profile, deficitMode]);

  const streak = useMemo(() => {
    const history: Record<string, boolean> = {};
    entries.forEach((entry) => {
      const hasActivity = entry.type === "workout" || entry.type === "cardio";
      if (hasActivity) history[entry.date] = true;
    });
    return computeStreak(history);
  }, [entries]);

  const goalWater = profile ? waterGoalForGender(profile.gender) : 2500;
  const waterProgress = goalWater > 0 ? waterMl / goalWater : 0;
  const burnProgress =
    targets && targets.calories > 0
      ? caloriesBurned / Math.max(targets.calories, 1)
      : 0;
  const burnRatio = targets ? targets.calories : 0;

  const quickLog = async (
    type: LogEntryType,
    label: string,
    calories?: number,
    minutes?: number,
  ) => {
    if (!userId) return;
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    if (type === "workout") {
      await logWorkoutSession({
        userId,
        id: `${Date.now()}-workout`,
        date: key,
        routineName: "Quick Session",
        exerciseName: label,
        sets: 1,
        reps: 10,
        weightKg: 0,
        notes: label,
        createdAt: now.getTime(),
      });
    } else if (type === "cardio") {
      await logCardioSession({
        id: `${Date.now()}-cardio`,
        userId,
        date: key,
        activityType: label,
        durationMins: minutes ?? 30,
        caloriesBurned: calories ?? 320,
        createdAt: now.getTime(),
      });
    } else if (type === "water") {
      await logWaterIntake(userId, key, 250, goalWater);
    }
    await addEntry({
      id: `${Date.now()}-${type}`,
      date: key,
      type,
      label,
      calories,
      waterMl: type === "water" ? 250 : undefined,
      minutes,
      createdAt: now.getTime(),
    });
  };

  const recent = todayEntries.slice(0, 6);

  // Live net-calorie energy equation: Food Eaten - Cardio Burned.
  const todayKey = (() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  })();

  // Live net-calorie energy equation: Food Eaten - Cardio Burned.
  const cardioBurned = useMemo(
    () =>
      entries
        .filter((entry) => entry.date === todayKey && entry.type === 'cardio')
        .reduce((sum, entry) => sum + (entry.calories ?? 0), 0),
    [entries, todayKey],
  );

  const netDeficit = useMemo(() => {
    if (!plan) return null;
    return computeNetDeficit(
      caloriesConsumed,
      cardioBurned,
      plan.calories,
      plan.tdee,
    );
  }, [plan, caloriesConsumed, cardioBurned]);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <View>
            <Text style={styles.eyebrow}>Today</Text>
            <Text style={styles.title}>
              {new Date().toLocaleDateString(undefined, {
                weekday: "long",
                month: "short",
                day: "numeric",
              })}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => setProfileModal(true)}
          >
            <Ionicons name="settings-outline" size={22} color={PALETTE.text} />
          </TouchableOpacity>
        </View>

        {!profile ? (
          <Card>
            <SectionTitle
              title="Set up your profile"
              subtitle="Calorie targets need your body stats"
            />
            <Text style={styles.bodyText}>
              Add your gender, age, weight, height, activity level and goal to
              unlock personalized macros.
            </Text>
            <Button
              title="Create Profile"
              onPress={() => router.push("/profile" as never)}
            />
          </Card>
        ) : (
          <>
            <Card>
              <SectionTitle
                title="Today at a glance"
                subtitle={`${GOAL_LABELS[profile.goal === 'leanBulk' ? 'muscleGain' : profile.goal === 'maintenance' ? 'recomp' : 'fatLoss']} · ${ACTIVITY_LABELS[profile.activity]}`}
                right={
                  <TouchableOpacity onPress={() => setProfileModal(true)}>
                    <Ionicons
                      name="pencil-outline"
                      size={18}
                      color={PALETTE.muted}
                    />
                  </TouchableOpacity>
                }
              />
              <View style={styles.statsGrid}>
                <StatBox
                  label="Calories Burned"
                  value={`${Math.round(caloriesBurned)}`}
                  delta={`target ${burnRatio}`}
                  accent="orange"
                  icon="🔥"
                />
                <StatBox
                  label="Calories Eaten"
                  value={`${Math.round(caloriesConsumed)}`}
                  delta={`target ${targets?.calories ?? 0}`}
                  accent="green"
                  icon="🥗"
                />
                <StatBox
                  label="Water"
                  value={`${waterMl} ml`}
                  delta={`goal ${goalWater} ml`}
                  accent="muted"
                  icon="💧"
                />
                <StatBox
                  label="Streak"
                  value={`${streak} day${streak === 1 ? "" : "s"}`}
                  delta="workouts/cardio"
                  accent="green"
                  icon="📅"
                />
              </View>
              <View style={{ marginTop: 14, gap: 12 }}>
                <ProgressBar
                  label="Calories burned vs daily burn target"
                  progress={burnProgress}
                  color={PALETTE.burn}
                  valueLabel={`${Math.round(caloriesBurned)} / ${burnRatio} kcal`}
                />
                <ProgressBar
                  label="Calories consumed vs daily target"
                  progress={
                    targets
                      ? Math.min(1, caloriesConsumed / targets.calories)
                      : 0
                  }
                  color={PALETTE.accent}
                  valueLabel={`${Math.round(caloriesConsumed)} / ${targets?.calories ?? 0} kcal`}
                />
                <ProgressBar
                  label="Hydration"
                  progress={waterProgress}
                  color="#38BDF8"
                  valueLabel={`${waterMl} / ${goalWater} ml`}
                />
              </View>
              {targets ? (
                <MacroSummary
                  calories={targets.calories}
                  protein={targets.proteinG}
                  carbs={targets.carbsG}
                  fat={targets.fatG}
                />
              ) : null}
            </Card>

            <Card>
              <SectionTitle
                title="Daily Energy Equation"
                subtitle="Food eaten − cardio burned vs your intake target"
                right={
                  netDeficit ? (
                    <View
                      style={[
                        styles.statusPill,
                        { backgroundColor: statusColor(netDeficit.status) },
                      ]}
                    >
                      <Text style={styles.statusText}>
                        {netDeficit.status === 'green' ? 'ON TRACK' : netDeficit.status === 'amber' ? 'CLOSE' : 'OVER TARGET'}
                      </Text>
                    </View>
                  ) : null
                }
              />
              {netDeficit ? (
                <>
                  <View style={styles.equationRow}>
                    <View style={styles.equationNode}>
                      <Text style={styles.equationValue}>{Math.round(netDeficit.foodEaten)}</Text>
                      <Text style={styles.equationLabel}>Food Eaten</Text>
                    </View>
                    <Text style={styles.equationOp}>−</Text>
                    <View style={styles.equationNode}>
                      <Text style={styles.equationValue}>{Math.round(netDeficit.exerciseBurned)}</Text>
                      <Text style={styles.equationLabel}>Cardio Burned</Text>
                    </View>
                    <Text style={styles.equationOp}>=</Text>
                    <View style={[styles.equationNode, styles.equationNodeNet]}>
                      <Text style={[styles.equationValue, { color: PALETTE.text }]}>
                        {Math.round(netDeficit.netCalories)}
                      </Text>
                      <Text style={styles.equationLabel}>Net Calories</Text>
                    </View>
                  </View>

                  <View style={styles.budgetBox}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={styles.budgetLabel}>Remaining Deficit Budget</Text>
                      <Text
                        style={[
                          styles.budgetValue,
                          {
                            color:
                              netDeficit.remainingDeficit >= 0
                                ? PALETTE.accent
                                : PALETTE.burn,
                          },
                        ]}
                      >
                        {netDeficit.remainingDeficit >= 0 ? '✓ ' : '⚠ '}
                        {Math.abs(Math.round(netDeficit.remainingDeficit))} kcal
                      </Text>
                      <Text style={styles.budgetMeta}>
                        Target {Math.round(netDeficit.targetIntake)} · TDEE{' '}
                        {Math.round(netDeficit.tdee)} · net {Math.round(netDeficit.netCalories)}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <Text style={styles.budgetLabel}>Deficit vs TDEE</Text>
                      <Text
                        style={[
                          styles.budgetValue,
                          {
                            color:
                              netDeficit.deficitVsTdee >= 0 ? PALETTE.accent : PALETTE.burn,
                          },
                        ]}
                      >
                        {netDeficit.deficitVsTdee >= 0 ? '+' : ''}
                        {Math.round(netDeficit.deficitVsTdee)}
                      </Text>
                      <Text style={styles.budgetMeta}>kcal today</Text>
                    </View>
                  </View>

                  <ProgressBar
                    label="Intake vs target"
                    progress={Math.min(1, netDeficit.netCalories / Math.max(netDeficit.targetIntake, 1))}
                    color={netDeficit.status === 'red' ? PALETTE.burn : PALETTE.accent}
                    valueLabel={`${Math.round(netDeficit.netCalories)} / ${Math.round(netDeficit.targetIntake)} kcal`}
                  />
                </>
              ) : null}
            </Card>

            <Card>
              <SectionTitle
                title="Deficit Mode"
                subtitle="Adjust cut intensity anytime"
                right={
                  <Text style={styles.modeHint}>
                    {plan ? `${plan.kgPerWeek >= 0 ? '+' : ''}${plan.kgPerWeek.toFixed(2)} kg/wk` : '—'}
                  </Text>
                }
              />
              <View style={styles.deficitRow}>
                {DEFICIT_MODE_ORDER.map((key) => {
                  const mode = getDeficitMode(key);
                  const active = key === deficitMode;
                  return (
                    <TouchableOpacity
                      key={key}
                      style={[
                        styles.deficitChip,
                        active && { backgroundColor: PALETTE.accent, borderColor: PALETTE.accent },
                      ]}
                      onPress={() => {
                        void updateProfile({ deficitMode: key }).catch((error) =>
                            console.error('Unable to save the calorie goal.', error),
                          );
                      }}
                    >
                      <Text style={[styles.deficitChipText, active && { color: '#0F172A' }]}>
                        {mode.short}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {plan?.timeline ? (
                <View style={styles.timelineBox}>
                  <Ionicons name="calendar-outline" size={16} color={PALETTE.burn} />
                  <Text style={styles.timelineText}>{formatTimeline(plan.timeline)}</Text>
                </View>
              ) : null}
              <Text style={styles.modeHint}>
                {getDeficitMode(deficitMode).description} · TDEE {Math.round(plan?.tdee ?? 0)} kcal
              </Text>
            </Card>

            <View style={styles.quickGrid}>
              {QUICK_ACTIONS.map((action) => (
                <TouchableOpacity
                  key={action.route}
                  style={[styles.quickCard, { borderColor: action.color }]}
                  onPress={() => router.push(action.route as never)}
                >
                  <Ionicons
                    name={action.icon as never}
                    size={24}
                    color={action.color}
                  />
                  <Text style={styles.quickLabel}>{action.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Card>
              <SectionTitle
                title="Quick Start"
                subtitle="Log common activity in one tap"
              />
              <View style={styles.quickActions}>
                <TouchableOpacity
                  style={styles.quickAction}
                  onPress={() =>
                    quickLog("workout", "Strength session", 260, 50)
                  }
                >
                  <Ionicons
                    name="barbell-outline"
                    size={20}
                    color={PALETTE.accent}
                  />
                  <Text style={styles.quickActionText}>Strength +260</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickAction}
                  onPress={() => quickLog("cardio", "Cardio session", 320, 30)}
                >
                  <Ionicons
                    name="fitness-outline"
                    size={20}
                    color={PALETTE.burn}
                  />
                  <Text style={styles.quickActionText}>Cardio +320</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quickAction}
                  onPress={() =>
                    quickLog("water", "Water +250ml", undefined, 0)
                  }
                >
                  <Ionicons name="water-outline" size={20} color="#38BDF8" />
                  <Text style={styles.quickActionText}>Water +250ml</Text>
                </TouchableOpacity>
              </View>
            </Card>

            <Card>
              <SectionTitle
                title="Today's Log"
                subtitle={`${todayEntries.length} entries`}
                right={
                  todayEntries.length > 0 ? (
                    <TouchableOpacity
                      onPress={() => removeEntry(todayEntries[0].id)}
                    >
                      <Ionicons
                        name="close-circle-outline"
                        size={20}
                        color={PALETTE.muted}
                      />
                    </TouchableOpacity>
                  ) : null
                }
              />
              {recent.length === 0 ? (
                <EmptyState
                  title="Nothing logged yet"
                  hint="Log a workout, meal or water entry to see it here."
                  icon="📝"
                />
              ) : (
                recent.map((entry) => (
                  <View key={entry.id} style={styles.logRow}>
                    <View
                      style={[
                        styles.logDot,
                        { backgroundColor: typeColor(entry.type) },
                      ]}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.logLabel}>{entry.label}</Text>
                      <Text style={styles.logMeta}>
                        {entry.type.toUpperCase()} ·{" "}
                        {new Date(entry.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Text>
                    </View>
                    <Text style={styles.logValue}>
                      {entry.type === "water"
                        ? `${entry.waterMl} ml`
                        : `${entry.calories ?? 0} kcal`}
                    </Text>
                  </View>
                ))
              )}
            </Card>
          </>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      <ProfileModal
        visible={profileModal}
        onClose={() => setProfileModal(false)}
        onSaved={() => setProfileModal(false)}
      />
    </SafeAreaView>
  );
}

const statusColor = (status: 'green' | 'amber' | 'red'): string =>
  status === 'green' ? '#22C55E' : status === 'amber' ? '#F59E0B' : '#EF4444';

const typeColor = (type: LogEntry["type"]): string => {
  switch (type) {
    case "workout":
      return PALETTE.accent;
    case "cardio":
      return PALETTE.burn;
    case "meal":
      return "#38BDF8";
    default:
      return "#38BDF8";
  }
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALETTE.bg },
  content: { padding: 18, gap: 14, paddingBottom: 140 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 8,
  },
  eyebrow: {
    color: PALETTE.burn,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  title: { color: PALETTE.text, fontSize: 24, fontWeight: "900", marginTop: 4 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: PALETTE.card,
    borderWidth: 1,
    borderColor: PALETTE.border,
    alignItems: "center",
    justifyContent: "center",
  },
  bodyText: {
    color: PALETTE.muted,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickCard: {
    flex: 1,
    minWidth: 150,
    backgroundColor: PALETTE.card,
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  quickLabel: { color: PALETTE.text, fontSize: 15, fontWeight: "800" },
  quickActions: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  quickAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#0B1220",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  quickActionText: { color: PALETTE.text, fontSize: 13, fontWeight: "700" },
  logRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
  },
  logDot: { width: 10, height: 10, borderRadius: 5 },
  logLabel: { color: PALETTE.text, fontSize: 14, fontWeight: "700" },
  logMeta: { color: PALETTE.muted, fontSize: 11, marginTop: 2 },
  logValue: { color: PALETTE.muted, fontSize: 13, fontWeight: "800" },
  statusPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  statusText: { color: "#0F172A", fontSize: 10, fontWeight: "900" },
  equationRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  equationNode: {
    flex: 1,
    minWidth: 72,
    alignItems: "center",
    backgroundColor: "#0B1220",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 6,
  },
  equationNodeNet: { borderWidth: 1, borderColor: PALETTE.accent },
  equationValue: { color: PALETTE.accent, fontSize: 18, fontWeight: "900" },
  equationLabel: { color: PALETTE.muted, fontSize: 10, fontWeight: "700", textAlign: "center" },
  equationOp: { color: PALETTE.burn, fontSize: 16, fontWeight: "900" },
  budgetBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 16,
    backgroundColor: "#0B1220",
    borderRadius: 12,
    padding: 14,
  },
  budgetLabel: { color: PALETTE.muted, fontSize: 11, fontWeight: "700" },
  budgetValue: { fontSize: 18, fontWeight: "900" },
  budgetMeta: { color: PALETTE.muted, fontSize: 10, lineHeight: 15 },
  modeHint: { color: PALETTE.muted, fontSize: 12, fontWeight: "700" },
  deficitRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  deficitChip: {
    flex: 1,
    minWidth: 70,
    alignItems: "center",
    backgroundColor: "#0B1220",
    borderWidth: 1,
    borderColor: PALETTE.border,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  deficitChipText: { color: PALETTE.muted, fontSize: 11, fontWeight: "800" },
  timelineBox: { flexDirection: "row", alignItems: "center", gap: 8 },
  timelineText: { flex: 1, color: PALETTE.muted, fontSize: 12, lineHeight: 18 },
});
