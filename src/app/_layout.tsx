import React, { useEffect } from 'react';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LogProvider } from '@/components/LogProvider';
import { AuthProvider } from '@/context/AuthContext';

/**
 * Root layout: providers + router slot.
 *
 * - AuthProvider restores the persisted AsyncStorage session before the first
 *   screen renders (survives restarts; supports guest mode).
 * - LogProvider supplies the daily aggregate totals used by the dashboard.
 * - The `(app)` group layout acts as the auth guard: unauthenticated visitors
 *   are redirected to `/login`, authenticated ones stay in the `(app)` group.
 */
export default function RootLayout() {
  useEffect(() => {
    StatusBar.setHidden(false);
  }, []);

  return (
    <AuthProvider>
      <LogProvider>
        <StatusBar style="light" />
        <Slot />
      </LogProvider>
    </AuthProvider>
  );
}