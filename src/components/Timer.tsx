import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { PALETTE, formatTime } from '@/utils/fitness';

export const useCountdown = (initialSeconds: number) => {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clear = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => clear, [clear]);

  const start = useCallback(() => {
    if (seconds <= 0) return;
    setRunning(true);
  }, [seconds]);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          clear();
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return clear;
  }, [running, clear]);

  const reset = useCallback(() => {
    clear();
    setRunning(false);
    setSeconds(initialSeconds);
  }, [initialSeconds, clear]);

  const pause = useCallback(() => setRunning(false), []);
  const setDuration = useCallback((value: number) => {
    clear();
    setRunning(false);
    setSeconds(value);
  }, [clear]);

  return { seconds, running, start, pause, reset, setDuration, formatted: formatTime(seconds) };
};

export const RestTimer: React.FC<{ duration: number; onComplete?: () => void }> = ({ duration, onComplete }) => {
  const { seconds, running, start, pause, reset, formatted } = useCountdown(duration);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    if (seconds === 0 && running === false && picked !== null && duration > 0) {
      onComplete?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds, running]);

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <Text style={styles.label}>Rest Timer</Text>
        <Text style={styles.time}>{formatted}</Text>
      </View>
      <View style={styles.presets}>
        {([30, 60, 90, 120] as const).map((value) => (
          <TouchableOpacity
            key={value}
            style={[styles.preset, picked === value && styles.presetActive]}
            onPress={() => {
              setPicked(value);
              reset();
              void duration;
            }}
          >
            <Text style={[styles.presetText, picked === value && { color: '#0F172A' }]}>{value}s</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.action, running && styles.actionSecondary]}
          onPress={() => (running ? pause() : start())}
        >
          <Text style={[styles.actionText, running && { color: PALETTE.text }]}>
            {running ? 'Pause' : 'Start'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.action, styles.actionSecondary]} onPress={() => { reset(); setPicked(null); }}>
          <Text style={styles.actionText}>Reset</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export const CircularTimer: React.FC<{
  totalSeconds: number;
  running: boolean;
  onToggle: () => void;
  onReset: () => void;
  label?: string;
}> = ({ totalSeconds, running, onToggle, onReset, label = 'Cardio' }) => {
  const elapsed = Math.max(0, totalSeconds);
  const progress = totalSeconds > 0 ? Math.min(1, elapsed / totalSeconds) : 0;
  return (
    <View style={styles.circularWrap}>
      <View style={[styles.circularRing, { borderColor: running ? PALETTE.accent : PALETTE.border }]}>
        <Text style={styles.circularTime}>{formatTime(elapsed)}</Text>
        <Text style={styles.circularLabel}>{label}</Text>
      </View>
      <View style={[styles.circularBar, { height: 6 }]}>
        <View style={[styles.circularFill, { width: `${progress * 100}%`, backgroundColor: PALETTE.burn }]} />
      </View>
      <View style={styles.circularActions}>
        <TouchableOpacity style={[styles.circularBtn, { backgroundColor: running ? PALETTE.cardElevated : PALETTE.accent }]} onPress={onToggle}>
          <Text style={{ color: '#0F172A', fontWeight: '900' }}>{running ? 'Pause' : 'Start'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.circularBtn, { backgroundColor: PALETTE.cardElevated }]} onPress={onReset}>
          <Text style={{ color: PALETTE.text, fontWeight: '800' }}>Reset</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 12 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { color: PALETTE.muted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  time: { color: PALETTE.text, fontSize: 40, fontWeight: '900', fontVariant: ['tabular-nums'] },
  presets: { flexDirection: 'row', gap: 8 },
  preset: {
    flex: 1,
    backgroundColor: PALETTE.cardElevated,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  presetActive: { backgroundColor: PALETTE.burn, borderColor: PALETTE.burn },
  presetText: { color: PALETTE.text, fontWeight: '800', fontSize: 14 },
  actions: { flexDirection: 'row', gap: 10 },
  action: {
    flex: 1,
    backgroundColor: PALETTE.accent,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  actionSecondary: { backgroundColor: PALETTE.cardElevated, borderWidth: 1, borderColor: PALETTE.border },
  actionText: { color: '#0F172A', fontWeight: '900', fontSize: 15 },
  circularWrap: { alignItems: 'center', gap: 14, paddingVertical: 8 },
  circularRing: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PALETTE.cardElevated,
  },
  circularTime: { color: PALETTE.text, fontSize: 44, fontWeight: '900', fontVariant: ['tabular-nums'] },
  circularLabel: { color: PALETTE.muted, fontSize: 13, fontWeight: '700', marginTop: 4 },
  circularBar: { width: '88%', backgroundColor: '#0B1220', borderRadius: 999, overflow: 'hidden' },
  circularFill: { height: '100%', borderRadius: 999 },
  circularActions: { flexDirection: 'row', gap: 12 },
  circularBtn: { paddingHorizontal: 28, paddingVertical: 12, borderRadius: 12, minWidth: 140, alignItems: 'center' },
});