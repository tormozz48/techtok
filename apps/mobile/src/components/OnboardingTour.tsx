import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Icon } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Radius, Spacing, type ThemeColors, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useStrings } from '@/i18n/useStrings';

export interface OnboardingTourProps {
  readonly onFinish: () => void;
}

const ICON_SIZE = 72;

export function OnboardingTour({ onFinish }: OnboardingTourProps) {
  const strings = useStrings();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [index, setIndex] = useState(0);

  const slides = [
    {
      icon: 'gesture-swipe-vertical',
      title: strings.onboarding.tourSwipeTitle,
      body: strings.onboarding.tourSwipeBody,
    },
    {
      icon: 'volume-high',
      title: strings.onboarding.tourListenTitle,
      body: strings.onboarding.tourListenBody,
    },
    {
      icon: 'bookmark-outline',
      title: strings.onboarding.tourSaveTitle,
      body: strings.onboarding.tourSaveBody,
    },
  ];
  const slide = slides[index];
  const isLast = index === slides.length - 1;

  return (
    <View style={styles.container} testID="onboarding-tour">
      <View style={styles.skipRow}>
        <Button onPress={onFinish} testID="onboarding-skip">
          {strings.onboarding.skip}
        </Button>
      </View>
      <View style={styles.slide}>
        <View style={styles.iconCircle}>
          <Icon source={slide.icon} size={ICON_SIZE} color={colors.primary} />
        </View>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.body}>{slide.body}</Text>
        <View style={styles.dots}>
          {slides.map((item, dotIndex) => (
            <View
              key={item.icon}
              style={[styles.dot, dotIndex === index ? styles.dotActive : null]}
            />
          ))}
        </View>
      </View>
      <Button
        mode="contained"
        onPress={isLast ? onFinish : () => setIndex(index + 1)}
        style={[styles.cta, { marginBottom: Spacing.four + insets.bottom }]}
        testID={isLast ? 'onboarding-finish' : 'onboarding-tour-next'}
      >
        {isLast ? strings.onboarding.cta : strings.onboarding.next}
      </Button>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    skipRow: {
      alignItems: 'flex-end',
      paddingHorizontal: Spacing.three,
      paddingTop: Spacing.three,
    },
    slide: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: Spacing.five,
    },
    iconCircle: {
      width: ICON_SIZE * 2,
      height: ICON_SIZE * 2,
      borderRadius: Radius.md,
      backgroundColor: colors.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Spacing.four,
    },
    title: {
      color: colors.text,
      ...Typography.xl,
      fontWeight: '700',
      textAlign: 'center',
      marginBottom: Spacing.two,
    },
    body: {
      color: colors.textSecondary,
      ...Typography.base,
      textAlign: 'center',
    },
    dots: {
      flexDirection: 'row',
      gap: Spacing.two,
      marginTop: Spacing.four,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.backgroundSelected,
    },
    dotActive: {
      backgroundColor: colors.primary,
    },
    cta: {
      marginHorizontal: Spacing.four,
    },
  });
}
