import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ComponentProps } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type IconName = ComponentProps<typeof Ionicons>['name'];
import { SafeAreaView } from 'react-native-safe-area-context';
import { MOBILITY_GUIDE, ROUTINE_TEMPLATE } from '@/data/content';
import { useLogs } from '@/components/LogProvider';
import { useAuth } from '@/context/AuthContext';
import {
  logRoutineSession,
  routineForUser,
  saveRoutineForUser,
  type RoutineItem,
} from '@/services/database';
import { Card, SectionTitle, Chip, ProgressBar, Button } from '@/components/ui-kit';
import { PALETTE } from '@/utils/fitness';

const todayKey = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export default function RoutineScreen() {
  const [items, setItems] = useState<RoutineItem[]>([]);
  const [customLabel, setCustomLabel] = useState('');
  const [loaded, setLoaded] = useState(false);
  const { addEntry } = useLogs();
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const date = useMemo(() => todayKey(), []);

  useEffect(() => {
    let active = true;
    if (!userId) return;
    routineForUser(userId, date).then((value) => {
      if (!active) return;
      setItems(value);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [date, userId]);

  const persist = useCallback(
    async (next: RoutineItem[]) => {
      setItems(next);
      if (userId) await saveRoutineForUser(userId, date, next);
    },
    [date, userId],
  );

  const toggle = (id: string) =>
    persist(items.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));

  const addCustom = async () => {
    if (!customLabel.trim()) return;
    const item: RoutineItem = {
      id: `custom-${Date.now()}`,
      label: customLabel.trim(),
      done: false,
    };
    await persist([...items, item]);
    setCustomLabel('');
  };

  const remove = (id: string) => persist(items.filter((item) => item.id !== id));

  const resetDay = () =>
    persist(
      items.map((item) => ({ ...item, done: false })),
    );

  const completed = items.filter((item) => item.done).length;
  const progress = items.length > 0 ? completed / items.length : 0;

  const logCompleted = async () => {
    if (completed === 0 || !userId) return;
    const logId = `${Date.now()}-routine`;
    await logRoutineSession({
      userId,
      id: logId,
      date,
      routineName: 'Daily Routine Checklist',
      exerciseName: `${completed}/${items.length} routine items`,
      sets: completed,
      reps: 1,
      weightKg: 0,
      notes: `Routine checklist ${completed}/${items.length}`,
      createdAt: Date.now(),
    });
    await addEntry({
      id: logId,
      date,
      type: 'workout',
      label: `Routine checklist (${completed}/${items.length})`,
      calories: 60,
      minutes: 20,
      createdAt: Date.now(),
    });
  };

  const doneTemplate = useMemo(
    () =>
      ROUTINE_TEMPLATE.map((step) => ({
        id: `tpl-${step.time}`,
        label: `${step.time} · ${step.label}`,
        done: false,
      })),
    [],
  );

  useEffect(() => {
    if (!loaded || items.length !== 0) return;
    const timer = setTimeout(() => {
      void persist(doneTemplate).catch((error) =>
        console.error('Unable to initialize the daily routine.', error),
      );
    }, 0);
    return () => clearTimeout(timer);
  }, [doneTemplate, items.length, loaded, persist]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>Recovery</Text>
            <Text style={styles.title}>Daily Routine</Text>
          </View>
          <View style={styles.tabRow}>
            <Chip label="Routine" active color={PALETTE.accent} />
            <Chip label="Sleep" color={PALETTE.burn} />
          </View>
        </View>

        <Card>
          <SectionTitle title="Checklist" subtitle={`${completed} of ${items.length} done · resets each day`} />
          <ProgressBar label="Day progress" progress={progress} color={PALETTE.accent} valueLabel={`${completed}/${items.length}`} />
          <View style={{ marginTop: 12, gap: 8 }}>
            {items.map((item) => (
              <View key={item.id} style={styles.routineRow}>
                <TouchableOpacity
                  style={[styles.checkBox, item.done && styles.checkBoxDone]}
                  onPress={() => toggle(item.id)}
                >
                  {item.done ? <Text style={styles.checkMark}>✓</Text> : null}
                </TouchableOpacity>
                <TouchableOpacity style={styles.routineLabelWrap} onPress={() => toggle(item.id)}>
                  <Text style={[styles.routineLabel, item.done && styles.routineLabelDone]}>{item.label}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => remove(item.id)} hitSlop={10}>
                  <Ionicons name="close-circle-outline" size={20} color={PALETTE.muted} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
          <View style={styles.addRow}>
            <TextInput
              style={styles.textInput}
              placeholder="Add custom routine item"
              placeholderTextColor={PALETTE.muted}
              value={customLabel}
              onChangeText={setCustomLabel}
            />
            <TouchableOpacity style={styles.addButton} onPress={addCustom}>
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>
          <View style={{ marginTop: 12, gap: 10 }}>
            <Button title="Reset Day (uncheck all)" variant="ghost" onPress={resetDay} />
            <TouchableOpacity style={styles.logButton} onPress={logCompleted}>
              <Ionicons name="fitness-outline" size={18} color="#0F172A" />
              <Text style={styles.logButtonText}>Log Routine Completion (+60 kcal)</Text>
            </TouchableOpacity>
          </View>
        </Card>

        <Card>
          <SectionTitle title="Sleep & Recovery Tracker" subtitle="Rate 1–10 for your recovery" />
          <View style={styles.recoveryGrid}>
            <RecoveryMetric label="Sleep Quality" icon="moon-outline" color={PALETTE.burn} />
            <RecoveryMetric label="Energy" icon="flash-outline" color={PALETTE.accent} />
            <RecoveryMetric label="Soreness" icon="body-outline" color="#38BDF8" />
            <RecoveryMetric label="Hydration" icon="water-outline" color="#A78BFA" />
          </View>
        </Card>

        <Card>
          <SectionTitle title="Mobility & Stretching Guide" subtitle="10–15 minutes after training or before bed" />
          {MOBILITY_GUIDE.map((item) => (
            <View key={item.id} style={styles.mobilityRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.mobilityName}>{item.name}</Text>
                <Text style={styles.mobilityMeta}>{item.target} · {item.seconds}s</Text>
                <Text style={styles.mobilityCue}>{item.cue}</Text>
              </View>
            </View>
          ))}
        </Card>

        <Card>
          <SectionTitle title="Water & Habit Streak" subtitle="Build consistency across the day" />
          <View style={styles.habitRow}>
            <HabitChip icon="water-outline" label="Water" active />
            <HabitChip icon="fitness-outline" label="Training" active />
            <HabitChip icon="bed-outline" label="Sleep" />
            <HabitChip icon="nutrition-outline" label="Meals" />
          </View>
        </Card>

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const RecoveryMetric: React.FC<{ label: string; icon: IconName; color: string }> = ({ label, icon, color }) => (
  <View style={styles.recoveryCard}>
    <Ionicons name={icon} size={22} color={color} />
    <Text style={styles.recoveryLabel}>{label}</Text>
    <View style={styles.starsRow}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Text key={star} style={[styles.star, star <= 3 && { color: PALETTE.accent }]}>★</Text>
      ))}
    </View>
  </View>
);

const HabitChip: React.FC<{ icon: IconName; label: string; active?: boolean }> = ({ icon, label, active }) => (
  <View style={[styles.habitChip, active && { borderColor: PALETTE.accent }]}>
    <Ionicons name={icon} size={16} color={active ? PALETTE.accent : PALETTE.muted} />
    <Text style={[styles.habitLabel, active && { color: PALETTE.text }]}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALETTE.bg },
  content: { padding: 18, gap: 14, paddingBottom: 140 },
  header: { gap: 12, paddingTop: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  eyebrow: { color: PALETTE.burn, fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  title: { color: PALETTE.text, fontSize: 28, fontWeight: '900' },
  tabRow: { flexDirection: 'row', gap: 8 },
  routineRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  checkBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: PALETTE.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0B1220',
  },
  checkBoxDone: { backgroundColor: PALETTE.accent, borderColor: PALETTE.accent },
  checkMark: { color: '#0F172A', fontWeight: '900', fontSize: 16 },
  routineLabelWrap: { flex: 1 },
  routineLabel: { color: PALETTE.text, fontSize: 14, fontWeight: '700' },
  routineLabelDone: { color: PALETTE.muted, textDecorationLine: 'line-through' },
  addRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  textInput: {
    flex: 1,
    backgroundColor: '#0B1220',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: PALETTE.text,
    fontSize: 14,
    fontWeight: '700',
  },
  addButton: {
    backgroundColor: PALETTE.accent,
    borderRadius: 10,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  addButtonText: { color: '#0F172A', fontWeight: '900' },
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
  recoveryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  recoveryCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: '#0B1220',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
    gap: 6,
  },
  recoveryLabel: { color: PALETTE.text, fontSize: 13, fontWeight: '800' },
  starsRow: { flexDirection: 'row', gap: 2 },
  star: { color: PALETTE.border, fontSize: 14 },
  habitRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  habitChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0B1220',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  habitLabel: { color: PALETTE.muted, fontSize: 12, fontWeight: '800' },
  mobilityRow: {
    backgroundColor: '#0B1220',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
    marginBottom: 10,
    gap: 2,
  },
  mobilityName: { color: PALETTE.text, fontSize: 15, fontWeight: '900' },
  mobilityMeta: { color: PALETTE.burn, fontSize: 12, fontWeight: '800' },
  mobilityCue: { color: PALETTE.muted, fontSize: 13, lineHeight: 19 },
});