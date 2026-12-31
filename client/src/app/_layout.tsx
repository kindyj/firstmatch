import { SITE } from '@firstmatch/shared';
import { Stack } from 'expo-router';
import { DarkTheme, ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';

import { THEME } from '@/theme';

// The router paints its own background behind the screens.
const ROUTER_THEME = { ...DarkTheme, colors: { ...DarkTheme.colors, background: THEME.ground } };

export default function RootLayout() {
  return (
    <ThemeProvider value={ROUTER_THEME}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, title: SITE.name }} />
    </ThemeProvider>
  );
}
