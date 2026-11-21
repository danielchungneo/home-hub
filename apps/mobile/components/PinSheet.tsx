import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Body, Sheet } from '@/components/ui';
import { colors, fonts, radii, space } from '@/lib/theme/tokens';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'] as const;

interface PinSheetProps {
  visible: boolean;
  title: string;
  detail?: string;
  /** Resolve true when the PIN is right. */
  check: (pin: string) => Promise<boolean>;
  onSuccess: (pin: string) => void;
  onClose: () => void;
}

/** Household parent PIN (same 4 digits as the kiosk). */
export function PinSheet({ visible, title, detail, check, onSuccess, onClose }: PinSheetProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [wasVisible, setWasVisible] = useState(visible);

  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (!visible) {
      setPin('');
      setError(null);
    }
  }

  const submit = (value: string) => {
    setChecking(true);
    void check(value)
      .then((ok) => {
        if (ok) {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          onSuccess(value);
        } else {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          setError('That PIN didn’t match. Try again.');
          setPin('');
        }
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Couldn’t check the PIN');
        setPin('');
      })
      .finally(() => setChecking(false));
  };

  const press = (key: (typeof KEYS)[number]) => {
    if (checking || !key) return;
    void Haptics.selectionAsync();
    setError(null);
    const next = key === 'back' ? pin.slice(0, -1) : pin.length < 4 ? pin + key : pin;
    setPin(next);
    if (key !== 'back' && next.length === 4) submit(next);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={title} eyebrow="Parent PIN">
      {detail ? (
        <Body color={colors.ink2} align="center">
          {detail}
        </Body>
      ) : null}
      <View style={styles.dots} accessible accessibilityLabel={`${pin.length} of 4 digits entered`}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.dot, i < pin.length && styles.dotFilled]} />
        ))}
      </View>
      <View style={{ minHeight: 24, alignItems: 'center' }}>
        {checking ? (
          <ActivityIndicator color={colors.ink3} />
        ) : error ? (
          <Body size="sm" weight="bold" color={colors.alert}>
            {error}
          </Body>
        ) : null}
      </View>
      <View style={styles.pad}>
        {KEYS.map((key, i) =>
          key ? (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={key === 'back' ? 'Delete' : key}
              onPress={() => press(key)}
              style={({ pressed }) => [styles.key, { transform: [{ scale: pressed ? 0.94 : 1 }] }]}
            >
              {key === 'back' ? (
                <Icon name="backspace" size={26} color={colors.ink} />
              ) : (
                <Body style={styles.keyText}>{key}</Body>
              )}
            </Pressable>
          ) : (
            <View key={i} style={styles.keySpacer} />
          ),
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: space[4],
    paddingTop: space[4],
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2.5,
    borderColor: colors.borderStrong,
  },
  dotFilled: { backgroundColor: colors.ink, borderColor: colors.ink },
  pad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space[3],
    maxWidth: 300,
    alignSelf: 'center',
  },
  key: {
    width: 84,
    height: 64,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceSunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keySpacer: { width: 84, height: 64 },
  keyText: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36 },
});
