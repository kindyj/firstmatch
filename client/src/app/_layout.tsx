import { SITE } from '@firstmatch/shared';
import { Stack } from 'expo-router';
import { DarkTheme, ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';

import { SeriesProvider } from '@/play';
import { deviceSaveFile, SavedGameProvider, useSaved } from '@/saved';
import { LookProvider, useLook } from '@/theme';

export default function RootLayout() {
  return (
    <SavedGameProvider file={deviceSaveFile}>
      <SeriesProvider>
        <ChosenLook />
      </SeriesProvider>
    </SavedGameProvider>
  );
}

function ChosenLook() {
  const { game } = useSaved();
  return (
    <LookProvider themeId={game?.themeId ?? 'arcade'} lighting={game?.lighting ?? 'dark'}>
      <Screens />
    </LookProvider>
  );
}

function Screens() {
  const { colors, lighting } = useLook();
  // The router paints its own background behind the screens.
  const router_theme = {
    ...DarkTheme,
    colors: { ...DarkTheme.colors, background: colors.ground },
  };
  return (
    <ThemeProvider value={router_theme}>
      <StatusBar style={lighting === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, title: SITE.name }} />
    </ThemeProvider>
  );
}
