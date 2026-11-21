import { AuthShell } from '@/components/AuthShell';
import { MemberPicker } from '@/components/MemberPicker';
import { Button } from '@/components/ui';
import { supabase } from '@/lib/supabase';

export default function Who() {
  return (
    <AuthShell
      title="Who are you?"
      detail="This phone will show your tasks, stars and plans."
      footer={<Button label="Sign out" variant="rail" pill style={{ alignSelf: 'center' }} onPress={() => void supabase.auth.signOut()} />}
    >
      <MemberPicker />
    </AuthShell>
  );
}
