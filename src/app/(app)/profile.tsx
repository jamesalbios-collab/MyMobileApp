import React, { useCallback, useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  ACTIVITY_LEVELS,
  GENDERS,
  GOALS,
  PALETTE,
  calculateProfile,
  formatCalories,
} from '@/utils/fitness';
import { useAuth } from '@/context/AuthContext';
import {
  bodyMetricsForUser,
  type BodyMetrics,
} from '@/services/database';
import { Button, Card, Chip, SectionTitle, StatBox } from '@/components/ui-kit';
import { MacroTile } from '@/components/MacroTile';

type GoalMode = 'calorieDeficit' | 'maintenance' | 'leanBulk';

type ProfileForm = {
  name: string;
  email: string;
  gender: 'male' | 'female';
  age: string;
  heightCm: string;
  weightKg: string;
  activity: 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
  goal: GoalMode;
};

const GOAL_MODES: { key: GoalMode; label: string; hint: string }[] = [
  { key: 'calorieDeficit', label: 'Calorie Deficit', hint: 'Cut · preserve muscle' },
  { key: 'maintenance', label: 'Maintenance', hint: 'Recomp at maintenance' },
  { key: 'leanBulk', label: 'Lean Bulk', hint: 'Slow surplus · build tissue' },
];

const ACTIVITY_LABELS: Record<string, string> = {
  sedentary: 'Sedentary (little/no exercise)',
  light: 'Lightly active (1–3 days/wk)',
  moderate: 'Moderately active (3–5 days/wk)',
  active: 'Very active (6–7 days/wk)',
  athlete: 'Extremely active (physical job / training)',
};

const GOAL_LABELS: Record<GoalMode, string> = {
  calorieDeficit: GOALS.fatLoss.label,
  maintenance: GOALS.recomp.label,
  leanBulk: GOALS.muscleGain.label,
};

export default function ProfileScreen() {
  const { user, signOut, updateProfile, isGuest } = useAuth();
  const [form, setForm] = useState<ProfileForm>({
    name: user?.name ?? '',
    email: user?.email ?? '',
    gender: user?.gender ?? 'male',
    age: user ? String(user.age) : '30',
    heightCm: user ? String(user.heightCm) : '178',
    weightKg: user ? String(user.weightKg) : '75',
    activity: user?.activity ?? 'moderate',
    goal: user?.goal ?? 'calorieDeficit',
  });
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [history, setHistory] = useState<BodyMetrics[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const reloadHistory = useCallback(async () => {
    if (!user) return;
    setLoadingHistory(true);
    const items = await bodyMetricsForUser(user.id);
    setHistory(items);
    setLoadingHistory(false);
  }, [user]);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    bodyMetricsForUser(user.id)
      .then((items) => {
        if (active) setHistory(items);
      })
      .catch((error) => {
        if (active) setSaveError(error instanceof Error ? error.message : 'Could not load body history.');
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const targets = calculateProfile(
    form.gender,
    Number(form.age) || 0,
    Number(form.weightKg) || 0,
    Number(form.heightCm) || 0,
    form.activity as 'moderate',
    form.goal === 'leanBulk'
      ? 'muscleGain'
      : form.goal === 'maintenance'
        ? 'recomp'
        : 'fatLoss',
  );

  const update = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
    setSaveError(null);
  };

  const save = async () => {
    if (!user) return;
    setSaving(true);
    setSaved(false);
    setSaveError(null);
    try {
      await updateProfile({
        name: form.name.trim() || 'Guest',
        email: form.email.trim() || null,
        gender: form.gender,
        age: Number(form.age),
        heightCm: Number(form.heightCm),
        weightKg: Number(form.weightKg),
        activity: form.activity,
        goal: form.goal,
      });
      setSaved(true);
      void reloadHistory();
    } catch (error) {
      setSaved(false);
      setSaveError(error instanceof Error ? error.message : 'Could not save the profile.');
    } finally {
      setSaving(false);
    }
  };

  const logout = async () => {
    setSigningOut(true);
    try {
      await signOut();
      router.replace('/login' as never);
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>Profile & Calorie Calculator</Text>
            <Text style={styles.title}>Set Your Numbers</Text>
          </View>
          {isGuest ? (
            <View style={styles.guestBadge}>
              <Ionicons name="person-outline" size={14} color={PALETTE.burn} />
              <Text style={styles.guestText}>Guest</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.subtitle}>
          We use the Mifflin-St Jeor equation to estimate BMR and TDEE, then adjust for your goal.
          Changes are saved to your account and recalculated automatically.
        </Text>

        <Card>
          <SectionTitle title="Account" subtitle={isGuest ? 'Not registered — data stays on this device' : 'Signed in'} />
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Name</Text>
            <TextInput
              style={styles.input}
              value={form.name}
              onChangeText={(value) => update('name', value)}
              placeholder="Your name"
              placeholderTextColor={PALETTE.muted}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Email</Text>
            <TextInput
              style={styles.input}
              value={form.email}
              onChangeText={(value) => update('email', value)}
              placeholder="you@example.com"
              placeholderTextColor={PALETTE.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={false}
            />
          </View>
          <Text style={styles.hint}>
            Email changes are managed by your sign-in provider.
          </Text>
        </Card>

        <Card>
          <SectionTitle title="Gender" />
          <View style={styles.row}>
            {GENDERS.map((gender) => (
              <Chip
                key={gender}
                label={gender === 'male' ? 'Male' : 'Female'}
                active={form.gender === gender}
                color={PALETTE.accent}
                onPress={() => update('gender', gender)}
              />
            ))}
          </View>
        </Card>

        <Card>
          <SectionTitle title="Body Metrics" subtitle="Used to recalculate your targets" />
          <View style={styles.fieldGrid}>
            <NumberField label="Age" unit="yrs" value={form.age} onChange={(value) => update('age', value)} min={12} max={100} />
            <NumberField label="Weight" unit="kg" value={form.weightKg} onChange={(value) => update('weightKg', value)} min={30} max={300} />
            <NumberField label="Height" unit="cm" value={form.heightCm} onChange={(value) => update('heightCm', value)} min={100} max={250} />
          </View>
        </Card>

        <Card>
          <SectionTitle title="Activity Level" subtitle="Used to calculate TDEE" />
          <View style={styles.list}>
            {ACTIVITY_LEVELS.map((level) => (
              <TouchableOpacity
                key={level.key}
                style={[styles.listItem, form.activity === level.key && styles.listItemActive]}
                onPress={() => update('activity', level.key)}
              >
                <Text style={[styles.listLabel, form.activity === level.key && { color: PALETTE.text }]}>
                  {ACTIVITY_LABELS[level.key] ?? level.label}
                </Text>
                <Text style={styles.listMeta}>×{level.factor}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        <Card>
          <SectionTitle title="Goal" />
          <View style={styles.goalList}>
            {GOAL_MODES.map((goal) => (
              <TouchableOpacity
                key={goal.key}
                style={[styles.goalItem, form.goal === goal.key && styles.goalItemActive]}
                onPress={() => update('goal', goal.key)}
              >
                <Text style={[styles.goalTitle, form.goal === goal.key && { color: PALETTE.text }]}>
                  {goal.label}
                </Text>
                <Text style={styles.goalMeta}>{goal.hint}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        <Card>
          <SectionTitle
            title="Your Targets"
            subtitle={`${formatCalories(targets.calories)} kcal per day`}
          />
          <View style={styles.stats}>
            <StatBox label="BMR" value={`${targets.bmr}`} accent="muted" icon="⚡" />
            <StatBox label="TDEE" value={`${targets.tdee}`} accent="muted" icon="🔥" />
            <StatBox label="Daily Target" value={`${targets.calories}`} accent="green" icon="🎯" />
          </View>
          <View style={styles.macroGrid}>
            <MacroTile label="Protein" value={targets.proteinG} unit="g" color={PALETTE.accent} />
            <MacroTile label="Carbs" value={targets.carbsG} unit="g" color="#38BDF8" />
            <MacroTile label="Fat" value={targets.fatG} unit="g" color={PALETTE.burn} />
          </View>
          <View style={styles.modeRow}>
            <Text style={styles.modeLabel}>Goal mode: {GOAL_LABELS[form.goal]}</Text>
          </View>
        </Card>

        <Card>
          <SectionTitle title="Body History" subtitle="Recent body metrics logged" />
          {loadingHistory ? (
            <ActivityIndicator color={PALETTE.accent} />
          ) : history.length === 0 ? (
            <Text style={styles.hint}>No body metric entries yet.</Text>
          ) : (
            history.slice(0, 5).map((entry) => (
              <View key={entry.id} style={styles.historyRow}>
                <Text style={styles.historyDate}>{entry.date}</Text>
                <Text style={styles.historyValue}>{entry.bodyWeightKg} kg</Text>
                {entry.waistCm ? <Text style={styles.historyMeta}>Waist {entry.waistCm} cm</Text> : null}
              </View>
            ))
          )}
        </Card>

        <Button
          title={saving ? 'Saving…' : saved ? 'Saved ✓' : 'Save Profile & Continue'}
          onPress={save}
          disabled={saving}
        />
        {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}

        <TouchableOpacity
          style={[styles.logoutButton, signingOut && { opacity: 0.6 }]}
          onPress={logout}
          disabled={signingOut}
        >
          {signingOut ? (
            <ActivityIndicator color={PALETTE.burn} size="small" />
          ) : (
            <Ionicons name="log-out-outline" size={18} color={PALETTE.burn} />
          )}
          <Text style={styles.logoutText}>{signingOut ? 'Logging out…' : 'Logout'}</Text>
        </TouchableOpacity>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const NumberField: React.FC<{
  label: string;
  unit: string;
  value: string;
  onChange: (value: string) => void;
  min: number;
  max: number;
}> = ({ label, unit, value, onChange, min, max }) => (
  <View style={styles.field}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <View style={styles.inputRow}>
      <TextInput
        style={styles.input}
        keyboardType="numeric"
        value={value}
        onChangeText={(text) => {
          const parsed = Number.parseInt(text.replace(/[^0-9]/g, '') || String(min), 10);
          onChange(String(Math.min(max, Math.max(min, Number.isNaN(parsed) ? min : parsed))));
        }}
      />
      <Text style={styles.unit}>{unit}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALETTE.bg },
  content: { padding: 18, gap: 14, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, paddingTop: 8 },
  eyebrow: { color: PALETTE.burn, fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  title: { color: PALETTE.text, fontSize: 28, fontWeight: '900', marginTop: 4 },
  subtitle: { color: PALETTE.muted, fontSize: 13, lineHeight: 19 },
  guestBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(249,115,22,0.12)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  guestText: { color: PALETTE.burn, fontSize: 12, fontWeight: '900' },
  field: { gap: 6, marginBottom: 12 },
  fieldLabel: { color: PALETTE.muted, fontSize: 12, fontWeight: '700' },
  input: {
    backgroundColor: '#0B1220',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: PALETTE.text,
    fontSize: 16,
    fontWeight: '800',
  },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  unit: { color: PALETTE.muted, fontSize: 12, fontWeight: '700' },
  hint: { color: PALETTE.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  errorText: { color: PALETTE.burn, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  fieldGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  list: { gap: 8 },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#0B1220',
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  listItemActive: { borderColor: PALETTE.accent, backgroundColor: 'rgba(34,197,94,0.08)' },
  listLabel: { color: PALETTE.muted, fontSize: 14, fontWeight: '600', flex: 1, paddingRight: 12 },
  listMeta: { color: PALETTE.muted, fontSize: 12 },
  goalList: { gap: 10 },
  goalItem: {
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#0B1220',
    borderWidth: 1,
    borderColor: PALETTE.border,
    gap: 4,
  },
  goalItemActive: { borderColor: PALETTE.burn },
  goalTitle: { color: PALETTE.muted, fontSize: 15, fontWeight: '800' },
  goalMeta: { color: PALETTE.muted, fontSize: 12 },
  stats: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  macroGrid: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modeRow: { marginTop: 12 },
  modeLabel: { color: PALETTE.muted, fontSize: 12, fontWeight: '700' },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.border,
  },
  historyDate: { color: PALETTE.text, fontSize: 14, fontWeight: '800', flex: 1 },
  historyValue: { color: PALETTE.accent, fontSize: 14, fontWeight: '900' },
  historyMeta: { color: PALETTE.muted, fontSize: 12 },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.burn,
    paddingVertical: 16,
    backgroundColor: 'rgba(249,115,22,0.08)',
  },
  logoutText: { color: PALETTE.burn, fontWeight: '900', fontSize: 15 },
});