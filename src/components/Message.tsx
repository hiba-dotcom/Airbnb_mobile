import { StyleSheet, Text } from 'react-native';

import { colors, radius } from '@/theme';

export function Message({ text, kind = 'error' }: { text: string; kind?: 'error' | 'success' }) {
  return (
    <Text accessibilityRole="alert" style={[styles.base, kind === 'error' ? styles.error : styles.success]}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: { padding: 12, borderRadius: radius, fontSize: 14, overflow: 'hidden' },
  error: { backgroundColor: colors.dangerBg, color: colors.danger },
  success: { backgroundColor: colors.successBg, color: colors.success },
});
