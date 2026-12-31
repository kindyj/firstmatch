import { SITE } from '@firstmatch/shared';
import { Link } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { THEME } from '@/theme';

const PITCH = 'One sentence that says what this app does for a person.';

/** What a search engine reads of the page, beside its words. */
export function landingMetadata() {
  return { title: SITE.name, description: PITCH };
}

/** The website's first page, rendered to HTML when the website is built. */
export function LandingScreen() {
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.name}>{SITE.name}</Text>
      <Text role="heading" aria-level={1} style={styles.pitch}>
        {PITCH}
      </Text>
      <Link href="/home" style={styles.open}>
        Open the app
      </Link>
      <Text style={styles.contact}>{SITE.contact}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 640,
    marginHorizontal: 'auto',
    padding: 24,
    gap: 24,
  },
  name: { color: THEME.quiet, fontSize: 17 },
  pitch: { color: THEME.text, fontSize: 36, fontWeight: '700' },
  open: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 22,
    backgroundColor: THEME.accent,
    color: THEME.on_accent,
    fontSize: 17,
    fontWeight: '600',
  },
  contact: { color: THEME.quiet, fontSize: 15 },
});
