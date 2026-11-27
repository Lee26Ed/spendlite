import { router } from 'expo-router';

import { Calculator } from '@/components/Calculator';
import { LockScreen } from '@/components/LockScreen';
import { SheetContent } from '@/components/ui';
import { useAuth } from '@/lib/auth';

export default function CalculatorScreen() {
  const { status } = useAuth();
  if (status !== 'unlocked') return <LockScreen />;

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <SheetContent title="Calculator" onClose={close} swipeToDismiss>
      <Calculator />
    </SheetContent>
  );
}
