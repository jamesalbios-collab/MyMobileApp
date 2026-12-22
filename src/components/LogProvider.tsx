import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Slot } from 'expo-router';
import { PALETTE } from '@/utils/fitness';
import { storage, type LogEntry } from '@/storage/store';
import { useAuth } from '@/context/AuthContext';
import {
  cardioLogsForUser,
  estimateWorkoutCalories,
  mealLogsForUser,
  waterLogsForUser,
  workoutLogsForUser,
} from '@/services/database';

type LogContextValue = {
  entries: LogEntry[];
  addEntry: (entry: LogEntry) => Promise<void>;
  removeEntry: (id: string) => Promise<void>;
  todayEntries: LogEntry[];
  caloriesBurned: number;
  caloriesConsumed: number;
  waterMl: number;
  loading: boolean;
};

const LogContext = createContext<LogContextValue | null>(null);

const entriesForToday = (entries: LogEntry[], date: string): LogEntry[] =>
  entries.filter((entry) => entry.date === date);

export const LogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, dataRevision } = useAuth();
  const userId = user?.id ?? '';
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!userId) return;
    Promise.all([
      storage.loadEntriesForUser(userId),
      workoutLogsForUser(userId),
      cardioLogsForUser(userId),
      mealLogsForUser(userId),
      waterLogsForUser(userId),
    ])
      .then(([legacy, workouts, cardio, meals, water]) => {
        if (!active) return;
        const merged = new Map<string, LogEntry>();
        workouts.forEach((log) =>
          merged.set(log.id, {
            id: log.id,
            userId,
            date: log.date,
            type: 'workout',
            label: log.routineName || log.exerciseName,
            calories: estimateWorkoutCalories(log),
            createdAt: log.createdAt,
          }),
        );
        cardio.forEach((log) =>
          merged.set(log.id, {
            id: log.id,
            userId,
            date: log.date,
            type: 'cardio',
            label: log.activityType,
            calories: log.caloriesBurned,
            minutes: log.durationMins,
            createdAt: log.createdAt,
          }),
        );
        meals.forEach((log) =>
          merged.set(log.id, {
            id: log.id,
            userId,
            date: log.date,
            type: 'meal',
            label: log.foodName,
            calories: log.calories,
            createdAt: log.createdAt,
          }),
        );
        water.forEach((log) =>
          merged.set(log.id, {
            id: log.id,
            userId,
            date: log.date,
            type: 'water',
            label: `Water +${log.milliliters}ml`,
            waterMl: log.milliliters,
            createdAt: log.createdAt,
          }),
        );
        legacy.forEach((entry) => {
          if (!merged.has(entry.id)) merged.set(entry.id, entry);
        });
        setEntries([...merged.values()].sort((a, b) => b.createdAt - a.createdAt));
      })
      .catch((error) => console.error('Unable to load workout and nutrition logs.', error))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, dataRevision]);

  const addEntry = useCallback(async (entry: LogEntry) => {
    const ownedEntry = { ...entry, userId };
    await storage.addEntry(ownedEntry);
    setEntries((previous) => [
      ownedEntry,
      ...previous.filter((item) => item.id !== ownedEntry.id),
    ]);
  }, [userId]);

  const removeEntry = useCallback(async (id: string) => {
    await storage.removeEntry(id);
    setEntries((previous) => previous.filter((entry) => entry.id !== id));
  }, []);

  const value = useMemo<LogContextValue>(() => {
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const currentEntries = userId
      ? entries.filter((entry) => entry.userId === userId)
      : [];
    const todays = entriesForToday(currentEntries, todayKey);
    return {
      entries: currentEntries,
      addEntry,
      removeEntry,
      todayEntries: todays,
      caloriesBurned: todays.filter((entry) => entry.type === 'cardio' || entry.type === 'workout')
        .reduce((sum, entry) => sum + (entry.calories ?? 0), 0),
      caloriesConsumed: todays.filter((entry) => entry.type === 'meal')
        .reduce((sum, entry) => sum + (entry.calories ?? 0), 0),
      waterMl: todays.filter((entry) => entry.type === 'water')
        .reduce((sum, entry) => sum + (entry.waterMl ?? 0), 0),
      loading,
    };
  }, [entries, addEntry, removeEntry, loading, userId]);

  return <LogContext.Provider value={value}>{children}</LogContext.Provider>;
};

export const useLogs = (): LogContextValue => {
  const context = useContext(LogContext);
  if (!context) throw new Error('useLogs must be used within LogProvider');
  return context;
};

export const LoadingScreen: React.FC = () => (
  <View style={styles.loading}>
    <ActivityIndicator color={PALETTE.accent} size="large" />
  </View>
);

export const RootLayout: React.FC = () => (
  <SafeAreaProvider>
    <LogProvider>
      <StatusBar style="light" />
      <Slot />
    </LogProvider>
  </SafeAreaProvider>
);

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: PALETTE.bg, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1, backgroundColor: PALETTE.bg },
  scrollContent: { padding: 18, paddingBottom: 140, gap: 14 },
  text: { color: PALETTE.text },
});