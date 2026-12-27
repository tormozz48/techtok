import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OnboardingTour } from './OnboardingTour';

const metrics = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderTour(onFinish: () => void) {
  return render(
    <SafeAreaProvider initialMetrics={metrics}>
      <OnboardingTour onFinish={onFinish} />
    </SafeAreaProvider>,
  );
}

describe('OnboardingTour', () => {
  it('walks through all slides and finishes on the last one', async () => {
    const onFinish = jest.fn();
    await renderTour(onFinish);
    await fireEvent.press(screen.getByTestId('onboarding-tour-next'));
    await fireEvent.press(screen.getByTestId('onboarding-tour-next'));
    expect(onFinish).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('onboarding-finish'));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('can be skipped from the first slide', async () => {
    const onFinish = jest.fn();
    await renderTour(onFinish);
    await fireEvent.press(screen.getByTestId('onboarding-skip'));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
