import { SITE } from '@firstmatch/shared';
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api, ApiError } from '@/api';
import { THEME } from '@/theme';

export function homeMetadata() {
  return { title: SITE.name };
}

/** Holds the place of the app's first screen, and shows that the server can be reached. */
export function HomeScreen() {
  const [status, setStatus] = useState('Asking the server');

  useEffect(() => {
    api.getHealth().then(
      () => setStatus('The server answers.'),
      (error: unknown) =>
        setStatus(error instanceof ApiError ? error.message : 'The server gave no usable answer.'),
    );
  }, []);

  return (
    <SafeAreaView style={styles.page}>
      <Text role="heading" style={styles.heading}>
        {SITE.name}
      </Text>
      <Text style={styles.words}>Nothing is built here yet.</Text>
      <Text role="status" style={styles.words}>
        {status}
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: THEME.ground,
  },
  heading: { color: THEME.text, fontSize: 28, fontWeight: '700', textAlign: 'center' },
  words: { color: THEME.quiet, fontSize: 17, textAlign: 'center' },
});
