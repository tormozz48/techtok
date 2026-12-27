import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Language, Topic } from '@techtok/shared';
import { Link, router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { List, Switch } from 'react-native-paper';
import { fetchSources } from '@/api/client';
import { useEntitlementQuery } from '@/api/useEntitlementQuery';
import { BuildInfo } from '@/components/BuildInfo';
import { LanguagePicker } from '@/components/LanguagePicker';
import { SelectableList } from '@/components/SelectableList';
import { TopicPicker } from '@/components/TopicPicker';
import { PLAY_STORE_URL, PRIVACY_POLICY_URL } from '@/constants/links';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useStrings } from '@/i18n/useStrings';
import { logError, serializeError } from '@/state/eventsQueue';
import { useHapticsStore } from '@/state/hapticsStore';
import { useLanguageStore } from '@/state/languageStore';
import { useMutedSourcesStore } from '@/state/mutedSourcesStore';
import { type ThemeMode, useThemeStore } from '@/state/themeStore';
import { useTopicsStore } from '@/state/topicsStore';
import { createStyles } from './settings.styles';

const THEME_MODES: readonly ThemeMode[] = ['system', 'light', 'dark'];

export default function SettingsScreen() {
  const queryClient = useQueryClient();
  const { topics, isLoading, load, setTopics } = useTopicsStore();
  const { language, setLanguage } = useLanguageStore();
  const { mode, setMode } = useThemeStore();
  const { enabled: hapticsEnabled, setEnabled: setHapticsEnabled } = useHapticsStore();
  const {
    mutedSources,
    isLoading: isMutedSourcesLoading,
    load: loadMutedSources,
    setMutedSources,
  } = useMutedSourcesStore();
  const sourcesQuery = useQuery({ queryKey: ['sources'], queryFn: fetchSources });
  const entitlementQuery = useEntitlementQuery();
  const strings = useStrings();
  const colors = useThemeColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const entitlement = entitlementQuery.data;
  const isPlusUser = entitlement?.plan === 'plus';
  const planDescription = entitlement
    ? entitlement.plan === 'plus'
      ? strings.quota.planPlus
      : `${strings.quota.planFree} · ${strings.quota.remaining(entitlement.quota.cardReads, entitlement.quota.cardReadsLimit)}`
    : undefined;

  useEffect(() => {
    load();
    loadMutedSources();
  }, [load, loadMutedSources]);

  const applyTopics = async (next: Topic[]) => {
    try {
      await setTopics(next);
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    } catch (error) {
      logError('applyTopics failed', serializeError(error), error);
    }
  };

  const applyLanguage = async (next: Language) => {
    try {
      await setLanguage(next);
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    } catch (error) {
      logError('applyLanguage failed', serializeError(error), error);
    }
  };

  const toggleMutedSource = async (sourceId: string) => {
    const next = mutedSources.includes(sourceId)
      ? mutedSources.filter((id) => id !== sourceId)
      : [...mutedSources, sourceId];
    try {
      await setMutedSources(next);
      queryClient.invalidateQueries({ queryKey: ['feed'] });
    } catch (error) {
      logError('toggleMutedSource failed', serializeError(error), error);
    }
  };

  const themeLabel = (themeMode: ThemeMode) =>
    ({
      system: strings.settings.themeSystem,
      light: strings.settings.themeLight,
      dark: strings.settings.themeDark,
    })[themeMode];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>{strings.settings.themeSectionTitle}</Text>
      <SelectableList
        items={THEME_MODES}
        isSelected={(themeMode) => mode === themeMode}
        label={themeLabel}
        onSelect={setMode}
        rowStyle={styles.row}
        rowSelectedStyle={styles.rowSelected}
        rowTextStyle={styles.rowText}
        checkIconColor={colors.text}
        testIDPrefix="settings-theme"
      />
      <Text style={[styles.sectionTitle, styles.sectionTitleSpaced]}>
        {strings.settings.languageSectionTitle}
      </Text>
      <LanguagePicker language={language} onChange={applyLanguage} />
      <List.Item
        title={strings.settings.hapticsLabel}
        description={strings.settings.hapticsHint}
        titleStyle={styles.rowText}
        descriptionStyle={styles.rowDescription}
        style={StyleSheet.flatten([styles.row, styles.sectionTitleSpaced])}
        onPress={() => setHapticsEnabled(!hapticsEnabled)}
        right={() => (
          <Switch
            value={hapticsEnabled}
            onValueChange={setHapticsEnabled}
            accessibilityLabel={strings.settings.hapticsLabel}
            testID="settings-haptics-switch"
          />
        )}
        testID="settings-haptics-row"
      />
      <Link href="/stats" asChild>
        <List.Item
          title={strings.stats.title}
          titleStyle={styles.rowText}
          style={styles.row}
          right={(props) => <List.Icon {...props} icon="chevron-right" color={colors.text} />}
          testID="settings-stats-link"
        />
      </Link>
      <Link href="/account" asChild>
        <List.Item
          title={strings.account.title}
          titleStyle={styles.rowText}
          style={styles.row}
          right={(props) => <List.Icon {...props} icon="chevron-right" color={colors.text} />}
          testID="settings-account-link"
        />
      </Link>
      <List.Item
        title={strings.settings.rateLabel}
        titleStyle={styles.rowText}
        style={styles.row}
        right={(props) => <List.Icon {...props} icon="star-outline" color={colors.text} />}
        onPress={() => openLink(PLAY_STORE_URL)}
        testID="settings-rate-link"
      />
      <List.Item
        title={strings.settings.privacyLabel}
        titleStyle={styles.rowText}
        style={styles.row}
        right={(props) => <List.Icon {...props} icon="open-in-new" color={colors.text} />}
        onPress={() => openLink(PRIVACY_POLICY_URL)}
        testID="settings-privacy-link"
      />
      <Link href="/paywall" asChild>
        <List.Item
          title={strings.paywall.title}
          description={planDescription}
          titleStyle={styles.rowText}
          descriptionStyle={styles.rowDescription}
          style={styles.row}
          right={(props) => <List.Icon {...props} icon="chevron-right" color={colors.text} />}
          testID="settings-paywall-link"
        />
      </Link>
      <TopicPicker
        topics={topics}
        language={language}
        isLoading={isLoading}
        hintAll={strings.settings.hintAll}
        hintSome={strings.settings.hintSome}
        onChange={applyTopics}
        testIDPrefix="settings-topic"
      />
      {sourcesQuery.data ? (
        <>
          <Text style={[styles.sectionTitle, styles.sectionTitleSpaced]}>
            {strings.settings.sourcesSectionTitle}
          </Text>
          <Text style={styles.hint}>{strings.settings.sourcesHint}</Text>
          <SelectableList
            items={sourcesQuery.data.sources.map((source) => source.sourceId)}
            isSelected={(sourceId) => !mutedSources.includes(sourceId)}
            label={(sourceId) =>
              sourcesQuery.data.sources.find((source) => source.sourceId === sourceId)?.name ??
              sourceId
            }
            onSelect={toggleMutedSource}
            isLocked={(sourceId) =>
              !isPlusUser &&
              (sourcesQuery.data.sources.find((source) => source.sourceId === sourceId)?.plusOnly ??
                false)
            }
            onLockedPress={() => router.push('/paywall')}
            lockedAccessibilityLabel={(sourceId) =>
              strings.a11y.sourcePlusOnly(
                sourcesQuery.data.sources.find((source) => source.sourceId === sourceId)?.name ??
                  sourceId,
              )
            }
            disabled={isMutedSourcesLoading}
            rowStyle={styles.row}
            rowSelectedStyle={styles.rowSelected}
            rowTextStyle={styles.rowText}
            checkIconColor={colors.text}
            testIDPrefix="settings-source"
          />
        </>
      ) : null}
      <View style={styles.sectionTitleSpaced}>
        <BuildInfo />
      </View>
    </ScrollView>
  );
}

function openLink(url: string) {
  Linking.openURL(url).catch((error) => logError('openLink failed', serializeError(error), error));
}
