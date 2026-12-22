import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PALETTE } from '@/utils/fitness';

export const MacroTile: React.FC<{ label: string; value: number; unit: string; color: string }> = ({ label, value, unit, color }) => (
  <View style={[styles.macroTile, { borderColor: color }]}>
    <Text style={[styles.macroTileValue, { color }]}>
      {value}
      {unit}
    </Text>
    <Text style={styles.macroTileLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  macroTile: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: '#0B1220',
    paddingVertical: 14,
    alignItems: 'center',
    gap: 4,
  },
  macroTileValue: { fontSize: 18, fontWeight: '900' },
  macroTileLabel: { color: PALETTE.muted, fontSize: 11, fontWeight: '700' },
});