import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ACTIVITY_LEVELS,
  GENDERS,
  GOALS,
  PALETTE,
  calculateProfile,
  formatCalories,
} from '@/utils/fitness';
import { defaultProfile, storage, type ProfileInput } from '@/storage/store';
import { useAuth } from '@/context/AuthContext';
import { Button, Card, Chip, SectionTitle, StatBox } from '@/components/ui-kit';
import { MacroTile } from '@/components/MacroTile';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSaved?: () => void;
  initial?: Partial<ProfileInput>;
};

export const ProfileModal: React.FC<Props> = ({ visible, onClose, onSaved, initial }) => {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState<ProfileInput>({
    gender: initial?.gender ?? user?.gender ?? 'male',
    age: initial?.age ?? user?.age ?? 30,
    weightKg: initial?.weightKg ?? user?.weightKg ?? 75,
    heightCm: initial?.heightCm ?? user?.heightCm ?? 178,
    activity: initial?.activity ?? user?.activity ?? 'moderate',
    goal:
      initial?.goal ??
      (user?.goal === 'leanBulk'
        ? 'muscleGain'
        : user?.goal === 'maintenance'
          ? 'recomp'
          : 'fatLoss'),
  });
  const [saveError, setSaveError] = useState<string | null>(null);

  const targets = calculateProfile(
    form.gender,
    form.age,
    form.weightKg,
    form.heightCm,
    form.activity,
    form.goal,
  );

  const update = <K extends keyof ProfileInput>(key: K, value: ProfileInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    setSaveError(null);
    try {
      await storage.saveProfile(defaultProfile(form));
      if (user) {
        await updateProfile({
          gender: form.gender,
          age: form.age,
          weightKg: form.weightKg,
          heightCm: form.heightCm,
          activity: form.activity,
          goal:
            form.goal === 'muscleGain'
              ? 'leanBulk'
              : form.goal === 'recomp'
                ? 'maintenance'
                : 'calorieDeficit',
        });
      }
      onSaved?.();
      onClose();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save the profile.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <SafeAreaView style={styles.sheetWrapper} edges={['top', 'bottom']}>
          <View style={styles.sheet}>
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
              <View style={styles.headerRow}>
                <Text style={styles.title}>Profile & Calorie Calculator</Text>
                <TouchableOpacity onPress={onClose} style={styles.close}>
                  <Text style={styles.closeText}>✕</Text>
                </TouchableOpacity>
              </View>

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
                <SectionTitle title="Body Metrics" />
                <View style={styles.grid}>
                  <Field label="Age" unit="yrs" value={form.age} onChange={(v) => update('age', v)} min={12} max={100} />
                  <Field label="Weight" unit="kg" value={form.weightKg} onChange={(v) => update('weightKg', v)} min={30} max={300} />
                  <Field label="Height" unit="cm" value={form.heightCm} onChange={(v) => update('heightCm', v)} min={100} max={250} />
                </View>
              </Card>

              <Card>
                <SectionTitle title="Activity Level" />
                <View style={styles.list}>
                  {ACTIVITY_LEVELS.map((level) => (
                    <TouchableOpacity
                      key={level.key}
                      style={[styles.listItem, form.activity === level.key && styles.listItemActive]}
                      onPress={() => update('activity', level.key)}
                    >
                      <Text style={[styles.listLabel, form.activity === level.key && { color: PALETTE.text }]}>
                        {level.label}
                      </Text>
                      <Text style={styles.listMeta}>×{level.factor}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </Card>

              <Card>
                <SectionTitle title="Goal" />
                <View style={styles.list}>
                  {Object.keys(GOALS).map((key) => {
                    const goal = key as keyof typeof GOALS;
                    return (
                      <TouchableOpacity
                        key={goal}
                        style={[styles.listItem, form.goal === goal && styles.listItemActive]}
                        onPress={() => update('goal', goal)}
                      >
                        <Text style={[styles.listLabel, form.goal === goal && { color: PALETTE.text }]}>
                          {GOALS[goal].label}
                        </Text>
                        <Text style={styles.listMeta}>
                          {goal === 'fatLoss' ? 'Deficit' : goal === 'muscleGain' ? 'Surplus' : 'Maintenance'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </Card>

              <Card>
                <SectionTitle title="Estimated Targets" subtitle={`${formatCalories(targets.calories)} kcal/day`} />
                <View style={styles.stats}>
                  <StatBox label="BMR" value={`${targets.bmr}`} accent="muted" icon="⚡" />
                  <StatBox label="TDEE" value={`${targets.tdee}`} accent="muted" icon="🔥" />
                  <StatBox label="Target" value={`${targets.calories}`} accent="green" icon="🎯" />
                </View>
                <View style={styles.macroGrid}>
                  <MacroTile label="Protein" value={targets.proteinG} unit="g" color={PALETTE.accent} />
                  <MacroTile label="Carbs" value={targets.carbsG} unit="g" color="#38BDF8" />
                  <MacroTile label="Fat" value={targets.fatG} unit="g" color={PALETTE.burn} />
                </View>
              </Card>

              {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}
              <Button title="Save Profile" onPress={save} />
              <View style={{ height: 8 }} />
            </ScrollView>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const Field: React.FC<{
  label: string;
  unit: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}> = ({ label, unit, value, onChange, min = 0, max = 1000 }) => (
  <View style={styles.field}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <View style={styles.fieldInputRow}>
      <TextInput
        style={styles.fieldInput}
        keyboardType="numeric"
        value={`${value}`}
        onChangeText={(text) => {
          const parsed = Number.parseInt(text.replace(/[^0-9]/g, '') || '0', 10);
          onChange(Math.min(max, Math.max(min, Number.isNaN(parsed) ? min : parsed)));
        }}
      />
      <Text style={styles.fieldUnit}>{unit}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(2,6,23,0.85)', justifyContent: 'flex-end' },
  sheetWrapper: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'transparent' },
  sheet: {
    backgroundColor: PALETTE.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: PALETTE.border,
    maxHeight: '92%',
  },
  content: { padding: 18, gap: 14, paddingBottom: 32 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { color: PALETTE.text, fontSize: 20, fontWeight: '900', flex: 1 },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: PALETTE.cardElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { color: PALETTE.text, fontSize: 16, fontWeight: '900' },
  errorText: { color: PALETTE.burn, fontSize: 13, fontWeight: '700', lineHeight: 18 },
  row: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  field: { flex: 1, minWidth: 140, gap: 8 },
  fieldLabel: { color: PALETTE.muted, fontSize: 12, fontWeight: '700' },
  fieldInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B1220',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 12,
  },
  fieldInput: { color: PALETTE.text, fontSize: 18, fontWeight: '800', flex: 1, paddingVertical: 12 },
  fieldUnit: { color: PALETTE.muted, fontSize: 12, fontWeight: '700' },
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
  stats: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  macroGrid: { flexDirection: 'row', gap: 10, marginTop: 12 },
});