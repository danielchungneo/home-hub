import Constants from 'expo-constants';
import { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { MemberPicker } from '@/components/MemberPicker';
import { Body, Button, Display, Label, Panel, Screen, useToast } from '@/components/ui';
import { useAuth } from '@/context/auth-context';
import { useMember } from '@/context/member-context';
import { useHousehold } from '@/hooks/use-household';
import { supabase } from '@/lib/supabase';
import { colors, radii, space } from '@/lib/theme/tokens';

export default function SettingsScreen() {
  const { session } = useAuth();
  const { me } = useMember();
  const household = useHousehold();
  const toast = useToast();
  const [switching, setSwitching] = useState(false);
  const code = household.data?.invite_code;

  return (
    <Screen title="Settings" eyebrow={household.data?.name ?? 'Home Hub'} back>
      <Panel style={{ gap: space[3] }}>
        <Label>This phone</Label>
        <Body>
          Signed in as <Body weight="heavy">{session?.user.email}</Body>
          {me ? ` · showing ${me.name}` : ''}
        </Body>
        {switching ? (
          <MemberPicker
            onLinked={(m) => {
              setSwitching(false);
              toast(`This phone is now ${m.name}`);
            }}
          />
        ) : null}
        <Button
          label={switching ? 'Done' : 'Switch person'}
          variant="secondary"
          block
          onPress={() => setSwitching((s) => !s)}
        />
      </Panel>

      <Panel style={{ gap: space[3] }}>
        <Label>Household code</Label>
        <Body size="sm" color={colors.ink2}>
          Anyone in the family can join from their own phone with this code.
        </Body>
        {code ? (
          <View style={styles.code} accessible accessibilityLabel={`Household code ${code.split('').join(' ')}`}>
            <Display size="lg" style={{ letterSpacing: 6 }}>
              {code}
            </Display>
          </View>
        ) : (
          <Body size="sm" color={colors.ink3}>
            {household.isPending ? 'Loading…' : 'No code yet'}
          </Body>
        )}
        {code ? (
          <Button
            label="Share code"
            icon="share"
            variant="secondary"
            block
            onPress={() => void Share.share({ message: `Join our Home Hub with code ${code}` })}
          />
        ) : null}
      </Panel>

      <Button label="Sign out" icon="logout" variant="rail" block onPress={() => void supabase.auth.signOut()} />
      <Body size="xs" color={colors.ink3} align="center">
        Home Hub {Constants.expoConfig?.version ?? ''}
      </Body>
    </Screen>
  );
}

const styles = StyleSheet.create({
  code: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: radii.lg,
    paddingVertical: space[4],
    alignItems: 'center',
  },
});
