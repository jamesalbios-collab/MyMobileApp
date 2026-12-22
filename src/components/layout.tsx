import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, type ViewStyle } from 'react-native';
import { PALETTE } from '@/utils/fitness';

export const Screen: React.FC<{
  children: React.ReactNode;
  contentContainerStyle?: ViewStyle;
  safe?: boolean;
}> = ({ children, contentContainerStyle, safe = true }) => (
  <View style={styles.screen}>
    <View style={styles.contentWrap}>
      <View style={[styles.content, contentContainerStyle]}>{children}</View>
    </View>
  </View>
);

export const Header: React.FC<{
  eyebrow?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}> = ({ eyebrow, title, subtitle, right }) => (
  <View style={styles.header}>
    <View style={{ flex: 1, gap: 4 }}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
    {right}
  </View>
);

export const PressableCard: React.FC<{
  onPress?: () => void;
  style?: ViewStyle;
  children: React.ReactNode;
}> = ({ onPress, style, children }) =>
  onPress ? (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={[styles.card, style]}>
      {children}
    </TouchableOpacity>
  ) : (
    <View style={[styles.card, style]}>{children}</View>
  );

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: PALETTE.bg },
  contentWrap: { flex: 1 },
  content: { padding: 18, paddingBottom: 140, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingTop: 8 },
  eyebrow: { color: PALETTE.burn, fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  title: { color: PALETTE.text, fontSize: 28, fontWeight: '900' },
  subtitle: { color: PALETTE.muted, fontSize: 13, lineHeight: 18 },
  card: {
    backgroundColor: PALETTE.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 16,
  },
});