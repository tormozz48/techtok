import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { OnboardingTour } from './OnboardingTour';

const meta: Meta<typeof OnboardingTour> = {
  title: 'components/OnboardingTour',
  component: OnboardingTour,
  args: { onFinish: () => undefined },
};

export default meta;

type Story = StoryObj<typeof OnboardingTour>;

export const Default: Story = {};
