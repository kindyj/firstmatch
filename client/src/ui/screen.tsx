import { SITE } from '@firstmatch/shared';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSaved } from '@/saved';
import { useLook } from '@/theme';

import { IconButton } from './button';
import { PageTitle } from './page-title';
import { Words } from './words';

type Props = {
  title: string;
  /** The app's first screen has nothing to go back to. */
  isFirst?: boolean;
  children: ReactNode;
};

type PageProps = { title: string; isFirst?: boolean; children: ReactNode };

/** What is around every screen. It stays empty until the saved game was read from the device. */
export function Page({ title, isFirst = false, children }: PageProps) {
  const { colors } = useLook();
  const { game } = useSaved();
  if (game === null) return <View style={[styles.page, { backgroundColor: colors.ground }]} />;
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.ground }]}>
      <PageTitle title={isFirst ? SITE.name : `${title} | ${SITE.name}`} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.column}
      >
        {children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Goes back to where the player came from, or to the home when the screen was opened by address. */
export function BackButton() {
  const router = useRouter();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  return <IconButton icon="back" label="Back" onPress={goBack} />;
}

/** Says so when the device keeps nothing. */
export function UnsavedNotice() {
  const { isUnsaved } = useSaved();
  if (!isUnsaved) return null;
  return (
    <Words role="status" tone="danger">
      This device does not let the app save. What you do here is lost when you close it.
    </Words>
  );
}

/** A screen with its title on top, whose content scrolls. */
export function Screen({ title, isFirst = false, children }: Props) {
  return (
    <Page title={title} isFirst={isFirst}>
      <View style={styles.heading}>
        {!isFirst && <BackButton />}
        <Words role="heading" size="title" style={styles.title}>
          {title}
        </Words>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <UnsavedNotice />
        {children}
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center' },
  column: { flex: 1, width: '100%', maxWidth: 560 },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  title: { flexShrink: 1 },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 28, gap: 14 },
});
