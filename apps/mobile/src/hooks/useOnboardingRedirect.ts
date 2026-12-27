import { router } from 'expo-router';
import { useEffect } from 'react';
import { hasSeenOnboarding } from '@/state/onboardingStore';

export function useOnboardingRedirect(isReady: boolean): void {
  useEffect(() => {
    if (isReady && !hasSeenOnboarding()) router.replace('/onboarding');
  }, [isReady]);
}
