import React, { useEffect } from 'react';
import { Stack, router, useSegments } from 'expo-router';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { PALETTE } from '@/utils/fitness';
import { useAuth } from '@/context/AuthContext';

/**
 * Auth gate for the `(app)` group.
 *
 * Runs on every navigation: if there is no authenticated session and the user
 * is not already on `login`, we replace the stack with `/login`. Once signed in
 * (or continuing as guest) the app navigates to the `(app)` index and stays there across
 * restarts because the session is persisted in AsyncStorage by AuthProvider.
 */
export default function AppLayout() {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (isLoading) return;
    const onPublicRoute = segments[0] === 'login';
    if (!isAuthenticated && !onPublicRoute) {
      // replace so the back button cannot return to a protected screen
      router.replace('/login');
    } else if (isAuthenticated && onPublicRoute) {
      router.replace('/(app)');
    }
  }, [isAuthenticated, isLoading, segments]);

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={PALETTE.accent} size="large" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="workouts" />
      <Stack.Screen name="cardio" />
      <Stack.Screen name="meals" />
      <Stack.Screen name="routine" />
      <Stack.Screen name="profile" />
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: PALETTE.bg, alignItems: 'center', justifyContent: 'center' },
});