import type { ReactNode } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Body, Display, Panel } from '@/components/ui';
import { colors, space } from '@/lib/theme/tokens';
import mark from '../assets/images/icon.png';

/** Plaster page with the house mark and one paper panel — sign in, join, pick who you are. */
export function AuthShell({ title, detail, children, footer }: { title: string; detail?: string; children: ReactNode; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + space[8], paddingBottom: insets.bottom + space[8] }]}
      >
        <View style={styles.inner}>
          <Image source={mark} style={styles.mark} accessibilityLabel="Home Hub" />
          <View style={{ gap: space[2] }}>
            <Display size="xl" align="center">
              {title}
            </Display>
            {detail ? (
              <Body color={colors.ink2} align="center">
                {detail}
              </Body>
            ) : null}
          </View>
          <Panel style={{ gap: space[4] }}>{children}</Panel>
          {footer}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: space[5] },
  inner: { width: '100%', maxWidth: 460, alignSelf: 'center', gap: space[6] },
  mark: { width: 88, height: 88, borderRadius: 22, alignSelf: 'center' },
});
