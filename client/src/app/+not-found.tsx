import { SITE } from '@firstmatch/shared';
import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { THEME } from '@/theme';

export const generateMetadata = () => ({ title: `Not found | ${SITE.name}` });

export default function NotFoundScreen() {
  return (
    <View style={styles.page}>
      <Text role="heading" style={styles.heading}>
        There is nothing at this address.
      </Text>
      <Link href="/" style={styles.link}>
        Go to the start
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 24 },
  heading: { color: THEME.text, fontSize: 22, fontWeight: '600', textAlign: 'center' },
  link: { color: THEME.accent, fontSize: 17, paddingVertical: 12 },
});
