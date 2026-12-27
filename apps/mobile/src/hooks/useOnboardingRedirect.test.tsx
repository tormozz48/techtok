import { Stack } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { hasSeenOnboarding } from '@/state/onboardingStore';
import { useOnboardingRedirect } from './useOnboardingRedirect';

jest.mock('@/state/onboardingStore', () => ({ hasSeenOnboarding: jest.fn() }));

let signIn: () => void = () => undefined;

function Layout() {
  const [isSignedIn, setIsSignedIn] = useState(false);
  useEffect(() => {
    signIn = () => setIsSignedIn(true);
  }, []);
  useOnboardingRedirect(isSignedIn);
  return (
    <Stack>
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="auth" />
      </Stack.Protected>
    </Stack>
  );
}

const routes = {
  _layout: Layout,
  index: () => <Text>FEED</Text>,
  onboarding: () => <Text>ONBOARDING</Text>,
  auth: () => <Text>AUTH</Text>,
};

describe('useOnboardingRedirect', () => {
  it('opens onboarding right after sign-in when it has not been seen', async () => {
    jest.mocked(hasSeenOnboarding).mockReturnValue(false);
    await renderRouter(routes);
    await act(async () => signIn());
    expect(screen.getByText('ONBOARDING')).toBeTruthy();
  });

  it('keeps an onboarded user on the feed after sign-in', async () => {
    jest.mocked(hasSeenOnboarding).mockReturnValue(true);
    await renderRouter(routes);
    await act(async () => signIn());
    expect(screen.getByText('FEED')).toBeTruthy();
  });
});
