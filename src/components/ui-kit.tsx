import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { PALETTE } from '@/utils/fitness';

type CardProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padding?: number;
};

export const Card: React.FC<CardProps> = ({ children, style, padding = 16 }) => (
  <View style={[styles.card, { padding }, style]}>{children}</View>
);

type SectionTitleProps = {
  title: string;
  subtitle?: string;
  icon?: string;
  right?: React.ReactNode;
};

export const SectionTitle: React.FC<SectionTitleProps> = ({ title, subtitle, icon, right }) => (
  <View style={styles.sectionHeader}>
    <View style={styles.sectionTitleWrap}>
      {icon ? <Text style={styles.sectionIcon}>{icon}</Text> : null}
      <View>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
    </View>
    {right}
  </View>
);

type ChipProps = {
  label: string;
  active?: boolean;
  onPress?: () => void;
  color?: string;
};

export const Chip: React.FC<ChipProps> = ({ label, active, onPress, color = PALETTE.accent }) => {
  const content = (
    <View style={[styles.chip, active && { backgroundColor: color, borderColor: color }]}>
      <Text style={[styles.chipText, active && { color: '#0F172A' }]}>{label}</Text>
    </View>
  );
  if (!onPress) return content;
  return <Text onPress={onPress}>{content}</Text>;
};

export const Button: React.FC<{
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'burn' | 'ghost';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({ title, onPress, variant = 'primary', disabled, style }) => {
  const backgroundColor = variant === 'ghost' ? 'transparent' : variant === 'burn' ? PALETTE.burn : PALETTE.accent;
  const color = variant === 'ghost' ? PALETTE.text : '#0F172A';
  return (
    <View
      style={[
        styles.button,
        { backgroundColor },
        disabled && styles.buttonDisabled,
        style,
      ]}
    >
      <Text onPress={onPress} suppressHighlighting style={[styles.buttonText, { color }]}>
        {title}
      </Text>
    </View>
  );
};

export const StatBox: React.FC<{
  label: string;
  value: string;
  delta?: string;
  accent?: 'green' | 'orange' | 'muted';
  icon?: string;
}> = ({ label, value, delta, accent = 'muted', icon }) => {
  const accentColor = accent === 'green' ? PALETTE.accent : accent === 'orange' ? PALETTE.burn : PALETTE.muted;
  return (
    <View style={[styles.stat, { borderColor: accentColor }]}>
      {icon ? <Text style={styles.statIcon}>{icon}</Text> : null}
      <Text style={[styles.statValue, { color: accentColor }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {delta ? <Text style={styles.statDelta}>{delta}</Text> : null}
    </View>
  );
};

export const ProgressBar: React.FC<{
  progress: number;
  color?: string;
  height?: number;
  label?: string;
  valueLabel?: string;
}> = ({ progress, color = PALETTE.accent, height = 10, label, valueLabel }) => {
  const clamped = Math.max(0, Math.min(1, progress));
  return (
    <View>
      {label || valueLabel ? (
        <View style={styles.progressHeader}>
          {label ? <Text style={styles.progressLabel}>{label}</Text> : null}
          {valueLabel ? <Text style={styles.progressValue}>{valueLabel}</Text> : null}
        </View>
      ) : null}
      <View style={[styles.progressTrack, { height }]}>
        <View style={[styles.progressFill, { width: `${clamped * 100}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
};

export const EmptyState: React.FC<{ title: string; hint?: string; icon?: string }> = ({ title, hint, icon }) => (
  <View style={styles.empty}>
    <Text style={styles.emptyIcon}>{icon ?? '💡'}</Text>
    <Text style={styles.emptyTitle}>{title}</Text>
    {hint ? <Text style={styles.emptyHint}>{hint}</Text> : null}
  </View>
);

export const CardHeader: React.FC<{ title: string; right?: React.ReactNode }> = ({ title, right }) => (
  <View style={styles.cardHeader}>
    <Text style={styles.cardHeaderTitle}>{title}</Text>
    {right}
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: PALETTE.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
    marginBottom: 10,
  },
  sectionTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  sectionIcon: { fontSize: 22 },
  sectionTitle: { color: PALETTE.text, fontSize: 18, fontWeight: '800' },
  sectionSubtitle: { color: PALETTE.muted, fontSize: 12, marginTop: 2 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: PALETTE.border,
    backgroundColor: PALETTE.cardElevated,
  },
  chipText: { color: PALETTE.text, fontSize: 13, fontWeight: '700' },
  button: {
    backgroundColor: PALETTE.accent,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  buttonDisabled: { opacity: 0.45 },
  stat: {
    flex: 1,
    backgroundColor: PALETTE.card,
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 14,
    gap: 4,
    minWidth: 120,
  },
  statIcon: { fontSize: 20 },
  statValue: { fontSize: 24, fontWeight: '900' },
  statLabel: { color: PALETTE.muted, fontSize: 12, fontWeight: '700' },
  statDelta: { color: PALETTE.muted, fontSize: 11 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressLabel: { color: PALETTE.text, fontSize: 13, fontWeight: '700' },
  progressValue: { color: PALETTE.muted, fontSize: 12 },
  progressTrack: { backgroundColor: '#0B1220', borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
  empty: { alignItems: 'center', paddingVertical: 28, gap: 6 },
  emptyIcon: { fontSize: 34 },
  emptyTitle: { color: PALETTE.text, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  emptyHint: { color: PALETTE.muted, fontSize: 13, textAlign: 'center', paddingHorizontal: 24 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 8 },
  cardHeaderTitle: { color: PALETTE.text, fontSize: 15, fontWeight: '800' },
});