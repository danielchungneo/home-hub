import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ThemeColorToken } from '@hub/shared';
import { colors, space, tokenTheme } from '@/lib/theme/tokens';
import { IconButton } from './Button';
import { Display, Label } from './Text';

/** Phone gutters, iPad gets wider margins and a readable max width (not a stretched phone). */
export function useLayout() {
  const { width } = useWindowDimensions();
  const wide = width >= 744;
  return { wide, gutter: wide ? space[10] : space[5], maxWidth: wide ? 1040 : undefined, width };
}

interface ScreenProps {
  title: string;
  eyebrow?: string;
  /** Washes the page with this section's tint, like the kiosk AppShell. */
  tab?: ThemeColorToken;
  /** Shows a back chevron (stack screens under More). */
  back?: boolean;
  right?: ReactNode;
  children: ReactNode;
  onRefresh?: () => Promise<unknown>;
  /** Render without the outer ScrollView (screen manages its own list). */
  fixed?: boolean;
  footer?: ReactNode;
}

export function Screen({ title, eyebrow, tab, back, right, children, onRefresh, fixed, footer }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { gutter, maxWidth } = useLayout();
  const [refreshing, setRefreshing] = useState(false);
  const wash = tab ? tokenTheme(tab).tint : colors.bg;

  const header = (
    <View style={[styles.header, { paddingHorizontal: gutter, maxWidth, paddingTop: insets.top + space[3] }]}>
      <View style={styles.headerRow}>
        {back ? <IconButton icon="chevron-left" label="Back" onPress={() => router.back()} variant="rail" /> : null}
        <View style={{ flex: 1 }}>
          {eyebrow ? <Label>{eyebrow}</Label> : null}
          <Display size="lg" numberOfLines={1} adjustsFontSizeToFit>
            {title}
          </Display>
        </View>
        {right}
      </View>
    </View>
  );

  const refresh = onRefresh
    ? async () => {
        setRefreshing(true);
        try {
          await onRefresh();
        } finally {
          setRefreshing(false);
        }
      }
    : undefined;

  return (
    <View style={[styles.root, { backgroundColor: wash }]}>
      {fixed ? (
        <>
          {header}
          <View style={[styles.body, { paddingHorizontal: gutter, maxWidth }]}>{children}</View>
        </>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: space[12] }}
          keyboardShouldPersistTaps="handled"
          refreshControl={refresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.ink3} /> : undefined}
        >
          {header}
          <View style={[styles.body, { paddingHorizontal: gutter, maxWidth }]}>{children}</View>
        </ScrollView>
      )}
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    width: '100%',
    alignSelf: 'center',
    paddingBottom: space[4],
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  body: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    gap: space[4],
  },
});
