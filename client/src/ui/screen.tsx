import { SITE } from '@firstmatch/shared';
import { useRouter } from 'expo-router';
import { createContext, use, useState, type ReactNode } from 'react';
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
  /** Stays at the bottom while the rest scrolls. */
  footer?: ReactNode;
};

const VisibleHeightContext = createContext(0);

/** How much of a screen's content is seen without scrolling. 0 until it was measured. */
export function useVisibleHeight(): number {
  return use(VisibleHeightContext);
}

/** The frame of every screen. It stays empty until the saved game was read from the device. */
export function Screen({ title, isFirst = false, children, footer }: Props) {
  const router = useRouter();
  const { colors, shape } = useLook();
  const { game, isUnsaved } = useSaved();
  const [visibleHeight, setVisibleHeight] = useState(0);
  if (game === null) return <View style={[styles.page, { backgroundColor: colors.ground }]} />;

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.ground }]}>
      <PageTitle title={isFirst ? SITE.name : `${title} | ${SITE.name}`} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.column}
      >
        <View style={styles.heading}>
          {!isFirst && <IconButton icon="back" label="Back" onPress={goBack} />}
          <Words role="heading" size="title" style={styles.title}>
            {title}
          </Words>
        </View>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          onLayout={({ nativeEvent }) => setVisibleHeight(nativeEvent.layout.height)}
        >
          {isUnsaved && (
            <Words role="status" tone="danger">
              This device does not let the app save. What you do here is lost when you close it.
            </Words>
          )}
          <VisibleHeightContext value={visibleHeight}>{children}</VisibleHeightContext>
        </ScrollView>
        {footer && (
          <View
            style={[
              styles.footer,
              { borderTopColor: colors.line, borderTopWidth: shape.borderWidth },
            ]}
          >
            {footer}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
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
  footer: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, gap: 10 },
});
