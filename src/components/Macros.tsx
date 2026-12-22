import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { PALETTE, GOALS, GoalKey } from '@/utils/fitness';

export const macroLabel = (value: number, decimals = 0): string =>
  `${Number(value.toFixed(decimals))}`;

export const MacroRow: React.FC<{
  protein: number;
  carbs: number;
  fat: number;
  proteinTarget?: number;
  carbsTarget?: number;
  fatTarget?: number;
}> = ({ protein, carbs, fat, proteinTarget, carbsTarget, fatTarget }) => (
  <View style={styles.wrap}>
    <MacroBar label="Protein" value={protein} target={proteinTarget} color={PALETTE.accent} />
    <MacroBar label="Carbs" value={carbs} target={carbsTarget} color="#38BDF8" />
    <MacroBar label="Fat" value={fat} target={fatTarget} color={PALETTE.burn} />
  </View>
);

export const MacroBar: React.FC<{
  label: string;
  value: number;
  target?: number;
  color: string;
}> = ({ label, value, target, color }) => {
  const percent = target && target > 0 ? Math.min(120, Math.round((value / target) * 100)) : undefined;
  return (
    <View style={styles.row}>
      <Text style={styles.name}>{label}</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${percent ?? Math.min(100, Math.round((value / 120) * 100))}%`, backgroundColor: color }]} />
      </View>
      <Text style={styles.value}>
        {value}g{target ? `/${target}g` : ''}
      </Text>
    </View>
  );
};

export const GoalBadge: React.FC<{ goal: GoalKey }> = ({ goal }) => (
  <View style={styles.badge}>
    <Text style={styles.badgeText}>{GOALS[goal].label}</Text>
  </View>
);

export const MacroSummary: React.FC<{
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}> = ({ calories, protein, carbs, fat }) => (
  <View style={styles.summary}>
    <View style={styles.summaryCell}>
      <Text style={styles.summaryValue}>{Math.round(calories)}</Text>
      <Text style={styles.summaryLabel}>Kcal</Text>
    </View>
    <View style={styles.summaryCell}>
      <Text style={[styles.summaryValue, { color: PALETTE.accent }]}>{protein}g</Text>
      <Text style={styles.summaryLabel}>Protein</Text>
    </View>
    <View style={styles.summaryCell}>
      <Text style={[styles.summaryValue, { color: '#38BDF8' }]}>{carbs}g</Text>
      <Text style={styles.summaryLabel}>Carbs</Text>
    </View>
    <View style={styles.summaryCell}>
      <Text style={[styles.summaryValue, { color: PALETTE.burn }]}>{fat}g</Text>
      <Text style={styles.summaryLabel}>Fat</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { color: PALETTE.text, fontSize: 12, fontWeight: '700', width: 64 },
  track: { flex: 1, height: 6, backgroundColor: '#0B1220', borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  value: { color: PALETTE.muted, fontSize: 11, width: 74, textAlign: 'right' },
  badge: { backgroundColor: PALETTE.cardElevated, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  badgeText: { color: PALETTE.muted, fontSize: 11, fontWeight: '800' },
  summary: {
    flexDirection: 'row',
    backgroundColor: PALETTE.cardElevated,
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 10,
  },
  summaryCell: { flex: 1, alignItems: 'center', paddingVertical: 10, gap: 2 },
  summaryValue: { color: PALETTE.text, fontSize: 15, fontWeight: '900' },
  summaryLabel: { color: PALETTE.muted, fontSize: 10, fontWeight: '700' },
});