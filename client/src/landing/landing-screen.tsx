import { SITE } from '@firstmatch/shared';
import { Link } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { LAUNCH } from '@/theme';

const PITCH = 'Write a short list of rules for a bot. Then watch it play.';

/** What a search engine reads of the page, beside its words. */
export function landingMetadata() {
  return { title: SITE.name, description: PITCH };
}

/** The website's first page, rendered to HTML when the website is built. */
export function LandingScreen() {
  return (
    <ScrollView style={styles.ground} contentContainerStyle={styles.page}>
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
  ground: { backgroundColor: LAUNCH.ground },
  page: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 640,
    marginHorizontal: 'auto',
    padding: 24,
    gap: 24,
  },
  name: { color: LAUNCH.quiet, fontSize: 17 },
  pitch: { color: LAUNCH.text, fontSize: 36, fontWeight: '700' },
  open: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 22,
    backgroundColor: LAUNCH.accent,
    color: LAUNCH.on_accent,
    fontSize: 17,
    fontWeight: '600',
  },
  contact: { color: LAUNCH.quiet, fontSize: 15 },
});
