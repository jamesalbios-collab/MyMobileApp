import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { PALETTE, ACTIVITY_LEVELS, GENDERS, calculateProfile } from '@/utils/fitness';
import { useAuth, type SignUpInput } from '@/context/AuthContext';
import { Button, Card, Chip, SectionTitle } from '@/components/ui-kit';
import { MacroTile } from '@/components/MacroTile';

type GoalMode = 'calorieDeficit' | 'maintenance' | 'leanBulk';

const ACTIVITY_KEYS = ACTIVITY_LEVELS.map((level) => level.key);
const GOAL_MODES: { key: GoalMode; label: string; hint: string }[] = [
  { key: 'calorieDeficit', label: 'Calorie Deficit', hint: 'Cut · burn more than you eat' },
  { key: 'maintenance', label: 'Maintenance', hint: 'Keep weight steady' },
  { key: 'leanBulk', label: 'Lean Bulk', hint: 'Slow surplus · build muscle' },
];

const ACTIVITY_LABELS: Record<string, string> = {
  sedentary: 'Sedentary',
  light: 'Lightly active',
  moderate: 'Moderately active',
  active: 'Very active',
  athlete: 'Extremely active',
};

const emptyForm = {
  email: '',
  password: '',
  name: '',
  gender: 'male' as 'male' | 'female',
  age: '30',
  heightCm: '178',
  weightKg: '75',
  activity: 'moderate',
  goal: 'calorieDeficit' as GoalMode,
};

export default function LoginScreen() {
  const { signIn, signUp, continueAsGuest } = useAuth();
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signUp');
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };

  const submit = async () => {
    setError(null);
    if (!form.email.trim() || !form.password.trim()) {
      setError('Email and password are required.');
      return;
    }
    if (mode === 'signUp') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        setError('Enter a valid email address.');
        return;
      }
      if (form.password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      if (!form.name.trim()) {
        setError('Please enter your name.');
        return;
      }
      if (Number(form.age) < 12 || Number(form.age) > 100) {
        setError('Age must be between 12 and 100.');
        return;
      }
      if (Number(form.weightKg) < 30 || Number(form.weightKg) > 300) {
        setError('Weight must be between 30 and 300 kg.');
        return;
      }
      if (Number(form.heightCm) < 100 || Number(form.heightCm) > 250) {
        setError('Height must be between 100 and 250 cm.');
        return;
      }
    }
    setSubmitting(true);
    try {
      if (mode === 'signIn') {
        await signIn({ email: form.email.trim(), password: form.password });
      } else {
        const payload: SignUpInput = {
          email: form.email.trim(),
          password: form.password,
          name: form.name.trim(),
          gender: form.gender,
          age: Number(form.age),
          heightCm: Number(form.heightCm),
          weightKg: Number(form.weightKg),
          activity: form.activity as SignUpInput['activity'],
          goal: form.goal,
        };
        await signUp(payload);
      }
      router.replace('/(app)');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const guest = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await continueAsGuest('Guest');
      router.replace('/(app)');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to continue as guest.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Ionicons name="fitness" size={28} color="#0F172A" />
          </View>
          <View>
            <Text style={styles.brand}>FitTrack</Text>
            <Text style={styles.tagline}>Train, eat, recover — all in one place</Text>
          </View>
        </View>

        <Card>
          <SectionTitle
            title={mode === 'signUp' ? 'Create your account' : 'Welcome back'}
            subtitle={
              mode === 'signUp'
                ? 'Tell us about yourself so we can set your targets'
                : 'Sign in to pick up where you left off'
            }
          />

          <View style={styles.segmented}>
            <TouchableOpacity
              style={[styles.segment, mode === 'signIn' && styles.segmentActive]}
              onPress={() => {
                setMode('signIn');
                setError(null);
              }}
            >
              <Text style={[styles.segmentText, mode === 'signIn' && { color: '#0F172A' }]}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segment, mode === 'signUp' && styles.segmentActive]}
              onPress={() => {
                setMode('signUp');
                setError(null);
              }}
            >
              <Text style={[styles.segmentText, mode === 'signUp' && { color: '#0F172A' }]}>Sign Up</Text>
            </TouchableOpacity>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={16} color={PALETTE.burn} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={form.email}
              onChangeText={(value) => update('email', value)}
              placeholder="you@example.com"
              placeholderTextColor={PALETTE.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              value={form.password}
              onChangeText={(value) => update('password', value)}
              placeholder="••••••••"
              placeholderTextColor={PALETTE.muted}
              secureTextEntry
              autoComplete="password"
            />
          </View>

          {mode === 'signUp' ? (
            <>
              <View style={styles.field}>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={form.name}
                  onChangeText={(value) => update('name', value)}
                  placeholder="Alex"
                  placeholderTextColor={PALETTE.muted}
                  autoComplete="name"
                />
              </View>

              <View>
                <Text style={styles.label}>Gender</Text>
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
              </View>

              <View style={styles.row}>
                <NumberField
                  label="Age"
                  unit="yrs"
                  value={form.age}
                  onChange={(value) => update('age', value)}
                  min={12}
                  max={100}
                />
                <NumberField
                  label="Height"
                  unit="cm"
                  value={form.heightCm}
                  onChange={(value) => update('heightCm', value)}
                  min={100}
                  max={250}
                />
                <NumberField
                  label="Weight"
                  unit="kg"
                  value={form.weightKg}
                  onChange={(value) => update('weightKg', value)}
                  min={30}
                  max={300}
                />
              </View>

              <View>
                <Text style={styles.label}>Activity Level</Text>
                <View style={styles.list}>
                  {ACTIVITY_KEYS.map((key) => (
                    <TouchableOpacity
                      key={key}
                      style={[styles.listItem, form.activity === key && styles.listItemActive]}
                      onPress={() => update('activity', key)}
                    >
                      <Text style={[styles.listLabel, form.activity === key && { color: PALETTE.text }]}>
                        {ACTIVITY_LABELS[key] ?? key}
                      </Text>
                      {form.activity === key ? (
                        <Ionicons name="checkmark" size={16} color={PALETTE.accent} />
                      ) : null}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View>
                <Text style={styles.label}>Goal</Text>
                <View style={styles.goalGrid}>
                  {GOAL_MODES.map((goal) => (
                    <TouchableOpacity
                      key={goal.key}
                      style={[styles.goalCard, form.goal === goal.key && styles.goalCardActive]}
                      onPress={() => update('goal', goal.key)}
                    >
                      <Text style={[styles.goalTitle, form.goal === goal.key && { color: PALETTE.text }]}>
                        {goal.label}
                      </Text>
                      <Text style={styles.goalHint}>{goal.hint}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View>
                <Text style={styles.label}>Estimated Daily Target</Text>
                <View style={styles.macroRow}>
                  <MacroTile label="Calories" value={targets.calories} unit=" kcal" color={PALETTE.burn} />
                  <MacroTile label="Protein" value={targets.proteinG} unit=" g" color={PALETTE.accent} />
                  <MacroTile label="Carbs" value={targets.carbsG} unit=" g" color="#38BDF8" />
                  <MacroTile label="Fat" value={targets.fatG} unit=" g" color={PALETTE.burn} />
                </View>
              </View>
            </>
          ) : null}

          <Button
            title={submitting ? 'One moment…' : mode === 'signUp' ? 'Create Account' : 'Sign In'}
            onPress={submit}
            disabled={submitting}
          />
        </Card>

        <TouchableOpacity style={styles.guestButton} onPress={guest} disabled={submitting}>
          <Ionicons name="person-outline" size={18} color={PALETTE.text} />
          <Text style={styles.guestText}>Continue as Guest</Text>
        </TouchableOpacity>

        <Text style={styles.footnote}>
          Guest mode logs everything locally on this device. You can create an account later from
          the profile tab.
        </Text>

        <View style={{ height: 20 }} />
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
  <View style={styles.numberField}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.numberInputRow}>
      <TextInput
        style={styles.numberInput}
        value={value}
        keyboardType="numeric"
        onChangeText={(text) => {
          const parsed = Number.parseInt(text.replace(/[^0-9]/g, '') || String(min), 10);
          onChange(String(Math.min(max, Math.max(min, Number.isNaN(parsed) ? min : parsed))));
        }}
      />
      <Text style={styles.numberUnit}>{unit}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALETTE.bg },
  content: { padding: 20, gap: 16, paddingBottom: 40 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 8 },
  logoBadge: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: PALETTE.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { color: PALETTE.text, fontSize: 24, fontWeight: '900' },
  tagline: { color: PALETTE.muted, fontSize: 12, marginTop: 2 },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#0B1220',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 4,
    marginBottom: 14,
  },
  segment: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 9 },
  segmentActive: { backgroundColor: PALETTE.accent },
  segmentText: { color: PALETTE.muted, fontWeight: '900', fontSize: 13 },
  field: { gap: 6, marginBottom: 12 },
  label: { color: PALETTE.muted, fontSize: 12, fontWeight: '800' },
  input: {
    backgroundColor: '#0B1220',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: PALETTE.text,
    fontSize: 15,
    fontWeight: '700',
  },
  row: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 10 },
  numberField: { flex: 1, minWidth: 100, gap: 6 },
  numberInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B1220',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 12,
  },
  numberInput: {
    flex: 1,
    color: PALETTE.text,
    fontSize: 16,
    fontWeight: '900',
    paddingVertical: 12,
  },
  numberUnit: { color: PALETTE.muted, fontSize: 11, fontWeight: '800' },
  list: { gap: 8, marginTop: 6 },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#0B1220',
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  listItemActive: { borderColor: PALETTE.accent },
  listLabel: { color: PALETTE.muted, fontSize: 14, fontWeight: '700', flex: 1, paddingRight: 12 },
  goalGrid: { flexDirection: 'row', gap: 10, marginTop: 6 },
  goalCard: {
    flex: 1,
    minWidth: 130,
    backgroundColor: '#0B1220',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
    gap: 6,
  },
  goalCardActive: { borderColor: PALETTE.burn, backgroundColor: 'rgba(249,115,22,0.08)' },
  goalTitle: { color: PALETTE.muted, fontSize: 14, fontWeight: '900' },
  goalHint: { color: PALETTE.muted, fontSize: 11, lineHeight: 16 },
  macroRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(249,115,22,0.12)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { color: PALETTE.burn, fontSize: 13, fontWeight: '700', flex: 1 },
  guestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: PALETTE.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingVertical: 16,
  },
  guestText: { color: PALETTE.text, fontWeight: '900', fontSize: 15 },
  footnote: { color: PALETTE.muted, fontSize: 12, lineHeight: 18, textAlign: 'center' },
});