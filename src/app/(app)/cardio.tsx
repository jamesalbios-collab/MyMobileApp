import React, { useEffect, useState } from 'react';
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
import {
  CARDIO_PROGRAMS,
  MOBILITY_GUIDE,
} from '@/data/content';
import { estimateCalories, PALETTE } from '@/utils/fitness';
import { useLogs } from '@/components/LogProvider';
import { useAuth } from '@/context/AuthContext';
import { logCardioSession, type CardioLog } from '@/services/database';
import { uid } from '@/storage/store';
import { Card, SectionTitle, Chip, EmptyState, Button } from '@/components/ui-kit';
import { CircularTimer } from '@/components/Timer';

type TabId = 'programs' | 'timer' | 'mobility';

const todayKey = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export default function CardioScreen() {
  const [tab, setTab] = useState<TabId>('programs');
  const [programId, setProgramId] = useState<string>(CARDIO_PROGRAMS[0].id);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [logged, setLogged] = useState(false);
  const { entries, addEntry } = useLogs();
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const [weightKg, setWeightKg] = useState(user?.weightKg ?? 75);
  const [newLabel, setNewLabel] = useState('');
  const [newMinutes, setNewMinutes] = useState(30);
  const [logDate, setLogDate] = useState(todayKey());

  const program = CARDIO_PROGRAMS.find((p) => p.id === programId) ?? CARDIO_PROGRAMS[0];

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (next >= program.durationMin * 60) {
          setRunning(false);
          setLogged(true);
          return program.durationMin * 60;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, program.durationMin]);

  const elapsedMin = elapsed / 60;
  const projectedCalories = estimateCalories(program.met, weightKg, elapsedMin);
  const fullCalories = estimateCalories(program.met, weightKg, program.durationMin);

  const reset = () => {
    setRunning(false);
    setElapsed(0);
    setLogged(false);
  };

  const complete = async () => {
    if (!userId) return;
    const now = new Date();
    const date = logDate;
    const log: CardioLog = {
      id: uid(),
      userId,
      date,
      activityType: program.name,
      durationMins: program.durationMin,
      caloriesBurned: Math.round(fullCalories),
      intensity: elapsed >= program.durationMin * 60 ? 'high' : 'moderate',
      createdAt: now.getTime(),
    };
    await logCardioSession(log);
    await addEntry({
      id: log.id,
      date,
      type: 'cardio',
      label: program.name,
      calories: log.caloriesBurned,
      minutes: program.durationMin,
      met: program.met,
      createdAt: now.getTime(),
    });
    setLogged(true);
  };

  const logCustom = async () => {
    if (!userId || !newLabel.trim()) return;
    const minutes = Math.min(240, Math.max(1, newMinutes));
    const now = new Date();
    const log: CardioLog = {
      id: uid(),
      userId,
      date: logDate,
      activityType: newLabel.trim(),
      durationMins: minutes,
      caloriesBurned: Math.round(estimateCalories(program.met, weightKg, minutes)),
      intensity: minutes > 45 ? 'high' : 'moderate',
      createdAt: now.getTime(),
    };
    await logCardioSession(log);
    await addEntry({
      id: log.id,
      date: logDate,
      type: 'cardio',
      label: newLabel.trim(),
      calories: log.caloriesBurned,
      minutes,
      met: program.met,
      createdAt: now.getTime(),
    });
    setNewLabel('');
  };

  const todayEntries = entries.filter((entry) => entry.date === logDate && entry.type === 'cardio');

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>Cardio & Burn</Text>
            <Text style={styles.title}>Cardio</Text>
          </View>
          <View style={styles.tabRow}>
            {(
              [
                ['programs', 'Programs'],
                ['timer', 'Live Timer'],
                ['mobility', 'Mobility'],
              ] as const
            ).map(([id, label]) => (
              <TouchableOpacity
                key={id}
                style={[styles.tab, tab === id && styles.tabActive]}
                onPress={() => setTab(id)}
              >
                <Text style={[styles.tabText, tab === id && { color: '#0F172A' }]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {tab === 'programs' ? (
          <>
            <Card>
              <SectionTitle title="Body Weight" subtitle="Used for the MET calorie formula" />
              <View style={styles.weightRow}>
                <TextInputLike value={weightKg} onChange={(text) => setWeightKg(Number.parseInt(text || '0', 10) || 0)} />
                <Text style={styles.weightUnit}>kg</Text>
              </View>
            </Card>

            <Card>
              <SectionTitle title="Cardio Programs" subtitle="Pick a program and open the live timer" />
              <View style={styles.programList}>
                {CARDIO_PROGRAMS.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.programCard, programId === item.id && styles.programCardActive]}
                    onPress={() => {
                      setProgramId(item.id);
                      setTab('timer');
                    }}
                  >
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={[styles.programName, programId === item.id && { color: PALETTE.text }]}>
                        {item.name}
                      </Text>
                      <Text style={styles.programMeta}>
                        {item.category} · MET {item.met} · {item.durationMin} min
                      </Text>
                      <Text style={styles.programDesc}>{item.description}</Text>
                    </View>
                    <View style={styles.programStats}>
                      <Text style={styles.programCalories}>{Math.round(estimateCalories(item.met, weightKg, item.durationMin))}</Text>
                      <Text style={styles.programCaloriesLabel}>kcal</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          </>
        ) : tab === 'timer' ? (
          <>
            <Card>
              <SectionTitle title="Live Cardio Timer" subtitle={`${program.name} · MET ${program.met}`} />
              <CircularTimer
                totalSeconds={program.durationMin * 60}
                running={running}
                onToggle={() => (running ? setRunning(false) : setRunning(true))}
                onReset={reset}
                label={program.category}
              />
              <View style={styles.calcGrid}>
                <CalcCell label="Duration" value={`${elapsedMin.toFixed(1)} / ${program.durationMin} min`} />
                <CalcCell label="Calories burned" value={`${Math.round(projectedCalories)} kcal`} accent={PALETTE.burn} />
                <CalcCell label="At full session" value={`${Math.round(fullCalories)} kcal`} />
                <CalcCell label="MET × weight × hours" value={`${program.met} × ${weightKg} kg × ${elapsedMin.toFixed(2)} h`} small />
              </View>
              <View style={{ marginTop: 14, gap: 10 }}>
                <Button
                  title={logged ? 'Session Logged ✓' : running ? 'Paused — Resume' : 'Start Session'}
                  onPress={logged ? () => setLogged(false) : () => setRunning((prev) => !prev)}
                />
                <TouchableOpacity style={styles.logButton} onPress={complete}>
                  <Ionicons name="checkmark-circle-outline" size={18} color="#0F172A" />
                  <Text style={styles.logButtonText}>
                    {logged ? 'Logged to Dashboard ✓' : 'Log Completed Session to Dashboard'}
                  </Text>
                </TouchableOpacity>
              </View>
            </Card>

            <Card>
              <SectionTitle title="Log a Cardio Session" subtitle="Custom session or date" />
              <View style={styles.formRow}>
                <TextInputLike value={newLabel} onChange={setNewLabel} placeholder="e.g. Stair climber intervals" />
                <View style={styles.minutesRow}>
                  <TextInputLike value={`${newMinutes}`} onChange={(value) => setNewMinutes(Number.parseInt(value || '0', 10) || 0)} />
                  <Text style={styles.minutesUnit}>min</Text>
                </View>
              </View>
              <View style={styles.formRow}>
                <Text style={styles.formLabel}>Date</Text>
                <View style={styles.dateRow}>
                  {[todayKey(), addDays(1), addDays(-1)].map((date) => (
                    <Chip
                      key={date}
                      label={formatShortDate(date)}
                      active={logDate === date}
                      color={PALETTE.burn}
                      onPress={() => setLogDate(date)}
                    />
                  ))}
                </View>
              </View>
              <Button title="Log Session" onPress={logCustom} />
            </Card>

            <Card>
              <SectionTitle title="Logged Cardio" subtitle={`${todayEntries.length} session${todayEntries.length === 1 ? '' : 's'} on ${formatShortDate(logDate)}`} />
              {todayEntries.length === 0 ? (
                <EmptyState title="No cardio logged" hint="Run the live timer and log the session to update your dashboard burn total." />
              ) : (
                todayEntries.map((entry) => (
                  <View key={entry.id} style={styles.logRow}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={styles.logLabel}>{entry.label}</Text>
                      <Text style={styles.logMeta}>
                        {entry.minutes} min · MET {entry.met ?? program.met}
                      </Text>
                    </View>
                    <Text style={styles.logValue}>{entry.calories ?? 0} kcal</Text>
                  </View>
                ))
              )}
            </Card>
          </>
        ) : (
          <Card>
            <SectionTitle title="Mobility & Stretching Guide" subtitle="Use after training or before bed" />
            {MOBILITY_GUIDE.map((item) => (
              <View key={item.id} style={styles.mobilityRow}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.mobilityName}>{item.name}</Text>
                  <Text style={styles.mobilityMeta}>{item.target} · {item.seconds}s</Text>
                  <Text style={styles.mobilityCue}>{item.cue}</Text>
                </View>
              </View>
            ))}
          </Card>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const TextInputLike: React.FC<{
  value: string | number;
  onChange: (value: string) => void;
  placeholder?: string;
}> = ({ value, onChange, placeholder }) => (
  <TextInput
    style={styles.textInput}
    value={`${value}`}
    placeholder={placeholder}
    placeholderTextColor={PALETTE.muted}
    keyboardType={typeof value === 'number' ? 'numeric' : 'default'}
    onChangeText={onChange}
  />
);

const CalcCell: React.FC<{ label: string; value: string; accent?: string; small?: boolean }> = ({ label, value, accent = PALETTE.text, small }) => (
  <View style={styles.calcCell}>
    <Text style={styles.calcLabel}>{label}</Text>
    <Text style={[styles.calcValue, { color: accent, fontSize: small ? 12 : 16 }]}>{value}</Text>
  </View>
);

const addDays = (days: number): string => {
  const now = new Date();
  now.setDate(now.getDate() + days);
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const formatShortDate = (key: string): string => {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALETTE.bg },
  content: { padding: 18, gap: 14, paddingBottom: 140 },
  header: { gap: 12, paddingTop: 8 },
  eyebrow: { color: PALETTE.burn, fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  title: { color: PALETTE.text, fontSize: 28, fontWeight: '900' },
  tabRow: { flexDirection: 'row', gap: 8 },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: PALETTE.cardElevated,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  tabActive: { backgroundColor: PALETTE.burn, borderColor: PALETTE.burn },
  tabText: { color: PALETTE.muted, fontSize: 13, fontWeight: '800' },
  weightRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  weightUnit: { color: PALETTE.muted, fontWeight: '800' },
  programList: { gap: 10 },
  programCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#0B1220',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
  },
  programCardActive: { borderColor: PALETTE.burn },
  programName: { color: PALETTE.muted, fontSize: 15, fontWeight: '900' },
  programMeta: { color: PALETTE.burn, fontSize: 12, fontWeight: '800' },
  programDesc: { color: PALETTE.muted, fontSize: 12, lineHeight: 17, marginTop: 4 },
  programStats: { alignItems: 'flex-end', justifyContent: 'center' },
  programCalories: { color: PALETTE.text, fontSize: 20, fontWeight: '900' },
  programCaloriesLabel: { color: PALETTE.muted, fontSize: 11, fontWeight: '700' },
  calcGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  calcCell: {
    flex: 1,
    minWidth: 140,
    backgroundColor: '#0B1220',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 12,
    gap: 4,
  },
  calcLabel: { color: PALETTE.muted, fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  calcValue: { fontWeight: '900' },
  formRow: { gap: 8, marginBottom: 12 },
  formLabel: { color: PALETTE.muted, fontSize: 12, fontWeight: '800' },
  minutesRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  minutesUnit: { color: PALETTE.muted, fontWeight: '800' },
  dateRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  textInput: {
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
  logRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  logLabel: { color: PALETTE.text, fontSize: 14, fontWeight: '700' },
  logMeta: { color: PALETTE.muted, fontSize: 11, marginTop: 2 },
  logValue: { color: PALETTE.muted, fontSize: 13, fontWeight: '900' },
  mobilityRow: {
    backgroundColor: '#0B1220',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
    marginBottom: 10,
    gap: 4,
  },
  mobilityName: { color: PALETTE.text, fontSize: 15, fontWeight: '900' },
  mobilityMeta: { color: PALETTE.burn, fontSize: 12, fontWeight: '800' },
  mobilityCue: { color: PALETTE.muted, fontSize: 13, lineHeight: 19 },
});