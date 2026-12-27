import type { Language } from '@techtok/shared';

export interface ChromeStrings {
  feed: {
    error: string;
    retry: string;
    empty: string;
  };
  history: {
    title: string;
    error: string;
    empty: string;
    searchPlaceholder: string;
    noResults: string;
  };
  saved: {
    title: string;
    error: string;
    empty: string;
    searchPlaceholder: string;
    noResults: string;
  };
  settings: {
    title: string;
    hintAll: string;
    hintSome: (selected: number, total: number) => string;
    languageSectionTitle: string;
    themeSectionTitle: string;
    themeSystem: string;
    themeLight: string;
    themeDark: string;
    hapticsLabel: string;
    hapticsHint: string;
    sourcesSectionTitle: string;
    sourcesHint: string;
    rateLabel: string;
    privacyLabel: string;
  };
  build: {
    sectionTitle: string;
    source: string;
    sourceEmbedded: string;
    sourceOta: string;
    bundleVersion: string;
    updateId: string;
    publishedAt: string;
    channel: string;
    runtimeVersion: string;
  };
  onboarding: {
    title: string;
    languageStepTitle: string;
    hintAll: string;
    hintSome: (selected: number, total: number) => string;
    cta: string;
    next: string;
    skip: string;
    tourSwipeTitle: string;
    tourSwipeBody: string;
    tourListenTitle: string;
    tourListenBody: string;
    tourSaveTitle: string;
    tourSaveBody: string;
  };
  auth: {
    title: string;
    subtitle: string;
    signInCta: string;
    signingIn: string;
    error: string;
  };
  account: {
    title: string;
    signedInAs: (email: string) => string;
    signOut: string;
    deleteAccount: string;
    deleteAccountConfirmTitle: string;
    deleteAccountConfirmMessage: string;
    deleteAccountConfirmCta: string;
    deleteAccountError: string;
    cancel: string;
  };
  paywall: {
    title: string;
    subtitle: string;
    freePlanTitle: string;
    freePlanFeatureCardReads: (limit: number) => string;
    freePlanFeatureReaderOpens: (limit: number) => string;
    plusPlanTitle: string;
    plusPlanPriceMonthly: string;
    plusPlanPriceYearly: string;
    plusPlanFeatureUnlimited: string;
    plusPlanFeatureAllSources: string;
    subscribeMonthlyCta: (price: string) => string;
    subscribeYearlyCta: (price: string) => string;
    restoreCta: string;
    manageCta: string;
    plusActiveTitle: string;
    plusActiveMessage: (renewsOn: string) => string;
    purchaseFailed: string;
    billingUnavailable: string;
    quotaExhaustedTitle: string;
    quotaExhaustedMessage: (resetTime: string) => string;
  };
  quota: {
    planFree: string;
    planPlus: string;
    cardReadsLabel: string;
    readerOpensLabel: string;
    remaining: (used: number, limit: number) => string;
    unlimited: string;
    upgradeCta: string;
  };
  card: {
    translatedBadge: string;
    sourceCount: (count: number) => string;
  };
  reader: {
    error: string;
    readOriginal: string;
    showOriginal: string;
    showTranslated: string;
    loading: string;
  };
  speech: {
    listen: string;
    stopListening: string;
  };
  stats: {
    title: string;
    error: string;
    empty: string;
    thisWeek: string;
    thisMonth: string;
    streak: string;
    topTopics: string;
    topSources: string;
  };
  time: {
    justNow: string;
    minutesAgo: (n: number) => string;
    hoursAgo: (n: number) => string;
    daysAgo: (n: number) => string;
    weeksAgo: (n: number) => string;
  };
  a11y: {
    bookmarkAdd: string;
    bookmarkRemove: string;
    share: string;
    copyText: string;
    copyTextDone: string;
    openSaved: string;
    openHistory: string;
    openSettings: string;
    removeSaved: string;
    sourcePlusOnly: (name: string) => string;
  };
  crash: {
    title: string;
    message: string;
    retry: string;
  };
}

export const STRINGS: Record<Language, ChromeStrings> = {
  en: {
    feed: {
      error: 'Failed to load the feed.',
      retry: 'Try again',
      empty: 'No stories yet — check back after the next ingest run.',
    },
    history: {
      title: 'History',
      error: 'Failed to load history.',
      empty: 'Nothing read yet — swipe through the feed first.',
      searchPlaceholder: 'Search history',
      noResults: 'No matches in your history.',
    },
    saved: {
      title: 'Saved',
      error: 'Failed to load saved posts.',
      empty: 'Nothing saved yet — bookmark a card from the feed.',
      searchPlaceholder: 'Search saved',
      noResults: 'No matches in your saved posts.',
    },
    settings: {
      title: 'Settings',
      hintAll: 'Showing all topics. Select any to narrow your feed.',
      hintSome: (selected, total) => `Showing ${selected} of ${total} topics.`,
      languageSectionTitle: 'Language',
      themeSectionTitle: 'Appearance',
      themeSystem: 'System',
      themeLight: 'Light',
      themeDark: 'Dark',
      hapticsLabel: 'Vibration',
      hapticsHint: 'Buzz when a card is marked read.',
      sourcesSectionTitle: 'Sources',
      sourcesHint: 'Tap a source to mute it — muted sources are hidden from your feed.',
      rateLabel: 'Rate TechTok',
      privacyLabel: 'Privacy policy',
    },
    build: {
      sectionTitle: 'Build',
      source: 'Running',
      sourceEmbedded: 'Bundle shipped with the app',
      sourceOta: 'Over-the-air update',
      bundleVersion: 'Bundle version',
      updateId: 'Update ID',
      publishedAt: 'Published (UTC)',
      channel: 'Channel',
      runtimeVersion: 'Runtime version',
    },
    onboarding: {
      title: 'Welcome to TechTok',
      languageStepTitle: 'Choose your language',
      hintAll: 'Pick the topics you care about, or leave everything on to see it all.',
      hintSome: (selected, total) => `Showing ${selected} of ${total} topics.`,
      cta: 'Get started',
      next: 'Next',
      skip: 'Skip',
      tourSwipeTitle: 'Swipe through cards',
      tourSwipeBody:
        'Swipe up for the next story. Each card is a short summary with why it matters.',
      tourListenTitle: 'Listen instead of reading',
      tourListenBody: 'Tap the speaker on a card or in the reader to hear it read aloud.',
      tourSaveTitle: 'Save what you like',
      tourSaveBody: 'Tap the bookmark to keep a story. Find it later under Saved.',
    },
    auth: {
      title: 'Welcome to TechTok',
      subtitle: 'Sign in with Google to start swiping.',
      signInCta: 'Sign in with Google',
      signingIn: 'Signing in…',
      error: 'Sign-in failed. Please try again.',
    },
    account: {
      title: 'Account',
      signedInAs: (email) => `Signed in as ${email}`,
      signOut: 'Sign out',
      deleteAccount: 'Delete account',
      deleteAccountConfirmTitle: 'Delete your account?',
      deleteAccountConfirmMessage:
        'This permanently deletes your reading history, bookmarks, and preferences. This cannot be undone.',
      deleteAccountConfirmCta: 'Delete',
      deleteAccountError: 'Failed to delete your account. Please try again.',
      cancel: 'Cancel',
    },
    paywall: {
      title: 'Upgrade to Plus',
      subtitle: 'Unlimited reading, no daily limits.',
      freePlanTitle: 'Free',
      freePlanFeatureCardReads: (limit) => `${limit} cards a day`,
      freePlanFeatureReaderOpens: (limit) => `${limit} articles a day`,
      plusPlanTitle: 'Plus',
      plusPlanPriceMonthly: '€2.99/mo',
      plusPlanPriceYearly: '€24.99/yr',
      plusPlanFeatureUnlimited: 'Unlimited cards and articles',
      plusPlanFeatureAllSources: 'Access to every source, including Plus-only ones',
      subscribeMonthlyCta: (price) => `Subscribe — ${price}/mo`,
      subscribeYearlyCta: (price) => `Subscribe — ${price}/yr`,
      restoreCta: 'Restore purchase',
      manageCta: 'Manage subscription',
      plusActiveTitle: 'Plus is active',
      plusActiveMessage: (renewsOn) => `Your plan runs until ${renewsOn}.`,
      purchaseFailed: 'That did not go through. Nothing was charged.',
      billingUnavailable: 'Subscriptions are not available on this device.',
      quotaExhaustedTitle: "You've hit today's limit",
      quotaExhaustedMessage: (resetTime) => `Resets at ${resetTime}`,
    },
    quota: {
      planFree: 'Free plan',
      planPlus: 'Plus',
      cardReadsLabel: 'Cards today',
      readerOpensLabel: 'Articles today',
      remaining: (used, limit) => `${used}/${limit}`,
      unlimited: 'Unlimited',
      upgradeCta: 'Upgrade',
    },
    card: {
      translatedBadge: 'Translated',
      sourceCount: (count) => `Covered by ${count} sources`,
    },
    reader: {
      error: "Couldn't prepare this article.",
      readOriginal: 'Read original',
      showOriginal: 'Show original',
      showTranslated: 'Show translation',
      loading: 'Preparing article…',
    },
    speech: {
      listen: 'Listen',
      stopListening: 'Stop listening',
    },
    stats: {
      title: 'Stats',
      error: 'Failed to load your reading stats.',
      empty: 'Nothing read yet — your stats will show up here.',
      thisWeek: 'This week',
      thisMonth: 'This month',
      streak: 'Day streak',
      topTopics: 'Top topics',
      topSources: 'Top sources',
    },
    time: {
      justNow: 'just now',
      minutesAgo: (n) => `${n}m ago`,
      hoursAgo: (n) => `${n}h ago`,
      daysAgo: (n) => `${n}d ago`,
      weeksAgo: (n) => `${n}w ago`,
    },
    a11y: {
      bookmarkAdd: 'Save',
      bookmarkRemove: 'Remove from saved',
      share: 'Share',
      copyText: 'Copy article text',
      copyTextDone: 'Copied',
      openSaved: 'Open saved',
      openHistory: 'Open history',
      openSettings: 'Open settings',
      removeSaved: 'Remove from saved',
      sourcePlusOnly: (name) => `${name} is Plus-only — tap to upgrade`,
    },
    crash: {
      title: 'Something went wrong',
      message: 'The app hit an unexpected error. Restarting the screen should fix it.',
      retry: 'Try again',
    },
  },
  ru: {
    feed: {
      error: 'Не удалось загрузить ленту.',
      retry: 'Повторить',
      empty: 'Пока нет новостей — загляните после следующего обновления.',
    },
    history: {
      title: 'История',
      error: 'Не удалось загрузить историю.',
      empty: 'Пока ничего не прочитано — сначала полистайте ленту.',
      searchPlaceholder: 'Поиск по истории',
      noResults: 'Совпадений в истории не найдено.',
    },
    saved: {
      title: 'Сохранённое',
      error: 'Не удалось загрузить сохранённое.',
      empty: 'Пока ничего не сохранено — добавьте карточку из ленты.',
      searchPlaceholder: 'Поиск по сохранённому',
      noResults: 'Совпадений в сохранённом не найдено.',
    },
    settings: {
      title: 'Настройки',
      hintAll: 'Показаны все темы. Выберите нужные, чтобы сузить ленту.',
      hintSome: (selected, total) => `Показано ${selected} из ${total} тем.`,
      languageSectionTitle: 'Язык',
      themeSectionTitle: 'Оформление',
      themeSystem: 'Как в системе',
      themeLight: 'Светлая',
      themeDark: 'Тёмная',
      hapticsLabel: 'Вибрация',
      hapticsHint: 'Вибрировать, когда карточка отмечена прочитанной.',
      sourcesSectionTitle: 'Источники',
      sourcesHint: 'Нажмите на источник, чтобы скрыть его из ленты.',
      rateLabel: 'Оценить TechTok',
      privacyLabel: 'Политика конфиденциальности',
    },
    build: {
      sectionTitle: 'Сборка',
      source: 'Запущено из',
      sourceEmbedded: 'Сборка из установленного приложения',
      sourceOta: 'Обновление «по воздуху» (OTA)',
      bundleVersion: 'Версия сборки',
      updateId: 'ID обновления',
      publishedAt: 'Опубликовано (UTC)',
      channel: 'Канал',
      runtimeVersion: 'Версия рантайма',
    },
    onboarding: {
      title: 'Добро пожаловать в TechTok',
      languageStepTitle: 'Выберите язык',
      hintAll: 'Выберите интересные вам темы или оставьте всё включённым.',
      hintSome: (selected, total) => `Показано ${selected} из ${total} тем.`,
      cta: 'Начать',
      next: 'Далее',
      skip: 'Пропустить',
      tourSwipeTitle: 'Листайте карточки',
      tourSwipeBody:
        'Свайп вверх открывает следующую новость. Каждая карточка — короткое резюме и «почему это важно».',
      tourListenTitle: 'Слушайте вместо чтения',
      tourListenBody: 'Нажмите на динамик на карточке или в читалке, чтобы услышать текст вслух.',
      tourSaveTitle: 'Сохраняйте нужное',
      tourSaveBody:
        'Нажмите на закладку, чтобы сохранить новость. Потом найдёте её в «Сохранённом».',
    },
    auth: {
      title: 'Добро пожаловать в TechTok',
      subtitle: 'Войдите через Google, чтобы начать.',
      signInCta: 'Войти через Google',
      signingIn: 'Выполняется вход…',
      error: 'Не удалось войти. Попробуйте снова.',
    },
    account: {
      title: 'Аккаунт',
      signedInAs: (email) => `Вы вошли как ${email}`,
      signOut: 'Выйти',
      deleteAccount: 'Удалить аккаунт',
      deleteAccountConfirmTitle: 'Удалить аккаунт?',
      deleteAccountConfirmMessage:
        'Это навсегда удалит вашу историю чтения, закладки и настройки. Отменить это действие нельзя.',
      deleteAccountConfirmCta: 'Удалить',
      deleteAccountError: 'Не удалось удалить аккаунт. Попробуйте снова.',
      cancel: 'Отмена',
    },
    paywall: {
      title: 'Перейти на Plus',
      subtitle: 'Неограниченное чтение без дневных лимитов.',
      freePlanTitle: 'Бесплатный',
      freePlanFeatureCardReads: (limit) => `${limit} карточек в день`,
      freePlanFeatureReaderOpens: (limit) => `${limit} статей в день`,
      plusPlanTitle: 'Plus',
      plusPlanPriceMonthly: '€2.99/мес',
      plusPlanPriceYearly: '€24.99/год',
      plusPlanFeatureUnlimited: 'Неограниченно карточек и статей',
      plusPlanFeatureAllSources: 'Доступ ко всем источникам, включая эксклюзивные для Plus',
      subscribeMonthlyCta: (price) => `Подписаться — ${price}/мес`,
      subscribeYearlyCta: (price) => `Подписаться — ${price}/год`,
      restoreCta: 'Восстановить покупку',
      manageCta: 'Управлять подпиской',
      plusActiveTitle: 'Plus активен',
      plusActiveMessage: (renewsOn) => `Ваш план действует до ${renewsOn}.`,
      purchaseFailed: 'Не удалось оформить. Списания не было.',
      billingUnavailable: 'Подписки недоступны на этом устройстве.',
      quotaExhaustedTitle: 'Вы достигли дневного лимита',
      quotaExhaustedMessage: (resetTime) => `Сброс в ${resetTime}`,
    },
    quota: {
      planFree: 'Бесплатный план',
      planPlus: 'Plus',
      cardReadsLabel: 'Карточек сегодня',
      readerOpensLabel: 'Статей сегодня',
      remaining: (used, limit) => `${used}/${limit}`,
      unlimited: 'Без ограничений',
      upgradeCta: 'Перейти на Plus',
    },
    card: {
      translatedBadge: 'Перевод',
      sourceCount: (count) => `Освещается в ${count} источниках`,
    },
    reader: {
      error: 'Не удалось подготовить статью.',
      readOriginal: 'Читать оригинал',
      showOriginal: 'Показать оригинал',
      showTranslated: 'Показать перевод',
      loading: 'Готовим статью…',
    },
    speech: {
      listen: 'Слушать',
      stopListening: 'Остановить',
    },
    stats: {
      title: 'Статистика',
      error: 'Не удалось загрузить статистику чтения.',
      empty: 'Пока ничего не прочитано — статистика появится здесь.',
      thisWeek: 'За неделю',
      thisMonth: 'За месяц',
      streak: 'Дней подряд',
      topTopics: 'Популярные темы',
      topSources: 'Популярные источники',
    },
    time: {
      justNow: 'только что',
      minutesAgo: (n) => `${n} мин. назад`,
      hoursAgo: (n) => `${n} ч. назад`,
      daysAgo: (n) => `${n} дн. назад`,
      weeksAgo: (n) => `${n} нед. назад`,
    },
    a11y: {
      bookmarkAdd: 'Сохранить',
      bookmarkRemove: 'Убрать из сохранённого',
      share: 'Поделиться',
      copyText: 'Скопировать текст статьи',
      copyTextDone: 'Скопировано',
      openSaved: 'Открыть сохранённое',
      openHistory: 'Открыть историю',
      openSettings: 'Открыть настройки',
      removeSaved: 'Убрать из сохранённого',
      sourcePlusOnly: (name) => `${name} доступен только в Plus — нажмите, чтобы оформить`,
    },
    crash: {
      title: 'Что-то пошло не так',
      message: 'Приложение столкнулось с неожиданной ошибкой. Перезапуск экрана должен помочь.',
      retry: 'Повторить',
    },
  },
  uk: {
    feed: {
      error: 'Не вдалося завантажити стрічку.',
      retry: 'Повторити',
      empty: 'Поки що немає новин — зазирніть після наступного оновлення.',
    },
    history: {
      title: 'Історія',
      error: 'Не вдалося завантажити історію.',
      empty: 'Поки що нічого не прочитано — спершу погортайте стрічку.',
      searchPlaceholder: 'Пошук в історії',
      noResults: 'Збігів в історії не знайдено.',
    },
    saved: {
      title: 'Збережене',
      error: 'Не вдалося завантажити збережене.',
      empty: 'Поки що нічого не збережено — додайте картку зі стрічки.',
      searchPlaceholder: 'Пошук у збереженому',
      noResults: 'Збігів у збереженому не знайдено.',
    },
    settings: {
      title: 'Налаштування',
      hintAll: 'Показано всі теми. Оберіть потрібні, щоб звузити стрічку.',
      hintSome: (selected, total) => `Показано ${selected} з ${total} тем.`,
      languageSectionTitle: 'Мова',
      themeSectionTitle: 'Оформлення',
      themeSystem: 'Як у системі',
      themeLight: 'Світла',
      themeDark: 'Темна',
      hapticsLabel: 'Вібрація',
      hapticsHint: 'Вібрувати, коли картку позначено прочитаною.',
      sourcesSectionTitle: 'Джерела',
      sourcesHint: 'Торкніться джерела, щоб приховати його зі стрічки.',
      rateLabel: 'Оцінити TechTok',
      privacyLabel: 'Політика конфіденційності',
    },
    build: {
      sectionTitle: 'Збірка',
      source: 'Запущено з',
      sourceEmbedded: 'Збірка зі встановленого застосунку',
      sourceOta: 'Оновлення «по повітрю» (OTA)',
      bundleVersion: 'Версія збірки',
      updateId: 'ID оновлення',
      publishedAt: 'Опубліковано (UTC)',
      channel: 'Канал',
      runtimeVersion: 'Версія рантайму',
    },
    onboarding: {
      title: 'Ласкаво просимо до TechTok',
      languageStepTitle: 'Оберіть мову',
      hintAll: 'Оберіть теми, які вам цікаві, або залиште все увімкненим.',
      hintSome: (selected, total) => `Показано ${selected} з ${total} тем.`,
      cta: 'Почати',
      next: 'Далі',
      skip: 'Пропустити',
      tourSwipeTitle: 'Гортайте картки',
      tourSwipeBody:
        'Свайп угору відкриває наступну новину. Кожна картка — коротке резюме і «чому це важливо».',
      tourListenTitle: 'Слухайте замість читання',
      tourListenBody: 'Торкніться динаміка на картці або в читалці, щоб почути текст уголос.',
      tourSaveTitle: 'Зберігайте потрібне',
      tourSaveBody: 'Торкніться закладки, щоб зберегти новину. Потім знайдете її в «Збережених».',
    },
    auth: {
      title: 'Ласкаво просимо до TechTok',
      subtitle: 'Увійдіть через Google, щоб почати.',
      signInCta: 'Увійти через Google',
      signingIn: 'Виконується вхід…',
      error: 'Не вдалося увійти. Спробуйте ще раз.',
    },
    account: {
      title: 'Обліковий запис',
      signedInAs: (email) => `Ви увійшли як ${email}`,
      signOut: 'Вийти',
      deleteAccount: 'Видалити обліковий запис',
      deleteAccountConfirmTitle: 'Видалити обліковий запис?',
      deleteAccountConfirmMessage:
        'Це назавжди видалить вашу історію читання, закладки та налаштування. Цю дію не можна скасувати.',
      deleteAccountConfirmCta: 'Видалити',
      deleteAccountError: 'Не вдалося видалити обліковий запис. Спробуйте ще раз.',
      cancel: 'Скасувати',
    },
    paywall: {
      title: 'Перейти на Plus',
      subtitle: 'Необмежене читання без денних лімітів.',
      freePlanTitle: 'Безкоштовний',
      freePlanFeatureCardReads: (limit) => `${limit} карток на день`,
      freePlanFeatureReaderOpens: (limit) => `${limit} статей на день`,
      plusPlanTitle: 'Plus',
      plusPlanPriceMonthly: '€2.99/міс',
      plusPlanPriceYearly: '€24.99/рік',
      plusPlanFeatureUnlimited: 'Необмежено карток і статей',
      plusPlanFeatureAllSources: 'Доступ до всіх джерел, включно з ексклюзивними для Plus',
      subscribeMonthlyCta: (price) => `Підписатися — ${price}/міс`,
      subscribeYearlyCta: (price) => `Підписатися — ${price}/рік`,
      restoreCta: 'Відновити покупку',
      manageCta: 'Керувати підпискою',
      plusActiveTitle: 'Plus активний',
      plusActiveMessage: (renewsOn) => `Ваш план діє до ${renewsOn}.`,
      purchaseFailed: 'Не вдалося оформити. Кошти не списано.',
      billingUnavailable: 'Підписки недоступні на цьому пристрої.',
      quotaExhaustedTitle: 'Ви досягли денного ліміту',
      quotaExhaustedMessage: (resetTime) => `Скидання о ${resetTime}`,
    },
    quota: {
      planFree: 'Безкоштовний план',
      planPlus: 'Plus',
      cardReadsLabel: 'Карток сьогодні',
      readerOpensLabel: 'Статей сьогодні',
      remaining: (used, limit) => `${used}/${limit}`,
      unlimited: 'Без обмежень',
      upgradeCta: 'Перейти на Plus',
    },
    card: {
      translatedBadge: 'Переклад',
      sourceCount: (count) => `Висвітлюється у ${count} джерелах`,
    },
    reader: {
      error: 'Не вдалося підготувати статтю.',
      readOriginal: 'Читати оригінал',
      showOriginal: 'Показати оригінал',
      showTranslated: 'Показати переклад',
      loading: 'Готуємо статтю…',
    },
    speech: {
      listen: 'Слухати',
      stopListening: 'Зупинити',
    },
    stats: {
      title: 'Статистика',
      error: 'Не вдалося завантажити статистику читання.',
      empty: 'Поки що нічого не прочитано — статистика зʼявиться тут.',
      thisWeek: 'За тиждень',
      thisMonth: 'За місяць',
      streak: 'Днів поспіль',
      topTopics: 'Популярні теми',
      topSources: 'Популярні джерела',
    },
    time: {
      justNow: 'щойно',
      minutesAgo: (n) => `${n} хв тому`,
      hoursAgo: (n) => `${n} год тому`,
      daysAgo: (n) => `${n} дн тому`,
      weeksAgo: (n) => `${n} тиж тому`,
    },
    a11y: {
      bookmarkAdd: 'Зберегти',
      bookmarkRemove: 'Прибрати зі збереженого',
      share: 'Поділитися',
      copyText: 'Скопіювати текст статті',
      copyTextDone: 'Скопійовано',
      openSaved: 'Відкрити збережене',
      openHistory: 'Відкрити історію',
      openSettings: 'Відкрити налаштування',
      removeSaved: 'Прибрати зі збереженого',
      sourcePlusOnly: (name) => `${name} доступне лише в Plus — торкніться, щоб оформити`,
    },
    crash: {
      title: 'Щось пішло не так',
      message: 'Додаток зіткнувся з неочікуваною помилкою. Перезапуск екрана має допомогти.',
      retry: 'Спробувати ще раз',
    },
  },
  pl: {
    feed: {
      error: 'Nie udało się wczytać kanału.',
      retry: 'Spróbuj ponownie',
      empty: 'Brak historii — zajrzyj ponownie po kolejnej aktualizacji.',
    },
    history: {
      title: 'Historia',
      error: 'Nie udało się wczytać historii.',
      empty: 'Nic jeszcze nie przeczytano — najpierw przewiń kanał.',
      searchPlaceholder: 'Szukaj w historii',
      noResults: 'Brak wyników w historii.',
    },
    saved: {
      title: 'Zapisane',
      error: 'Nie udało się wczytać zapisanych wpisów.',
      empty: 'Nic jeszcze nie zapisano — dodaj kartę z kanału.',
      searchPlaceholder: 'Szukaj w zapisanych',
      noResults: 'Brak wyników w zapisanych.',
    },
    settings: {
      title: 'Ustawienia',
      hintAll: 'Wyświetlane są wszystkie tematy. Wybierz, aby zawęzić kanał.',
      hintSome: (selected, total) => `Wyświetlono ${selected} z ${total} tematów.`,
      languageSectionTitle: 'Język',
      themeSectionTitle: 'Wygląd',
      themeSystem: 'Systemowy',
      themeLight: 'Jasny',
      themeDark: 'Ciemny',
      hapticsLabel: 'Wibracje',
      hapticsHint: 'Wibruj, gdy karta zostanie oznaczona jako przeczytana.',
      sourcesSectionTitle: 'Źródła',
      sourcesHint: 'Dotknij źródła, aby ukryć je z kanału.',
      rateLabel: 'Oceń TechTok',
      privacyLabel: 'Polityka prywatności',
    },
    build: {
      sectionTitle: 'Kompilacja',
      source: 'Uruchomiono z',
      sourceEmbedded: 'Paczka dołączona do aplikacji',
      sourceOta: 'Aktualizacja OTA',
      bundleVersion: 'Wersja paczki',
      updateId: 'ID aktualizacji',
      publishedAt: 'Opublikowano (UTC)',
      channel: 'Kanał',
      runtimeVersion: 'Wersja środowiska',
    },
    onboarding: {
      title: 'Witaj w TechTok',
      languageStepTitle: 'Wybierz język',
      hintAll: 'Wybierz interesujące Cię tematy albo zostaw wszystkie włączone.',
      hintSome: (selected, total) => `Wyświetlono ${selected} z ${total} tematów.`,
      cta: 'Zaczynajmy',
      next: 'Dalej',
      skip: 'Pomiń',
      tourSwipeTitle: 'Przeglądaj karty',
      tourSwipeBody:
        'Przesuń w górę, aby zobaczyć kolejną wiadomość. Każda karta to krótkie streszczenie i „dlaczego to ważne”.',
      tourListenTitle: 'Słuchaj zamiast czytać',
      tourListenBody: 'Dotknij głośnika na karcie lub w czytniku, aby odsłuchać tekst.',
      tourSaveTitle: 'Zapisuj, co lubisz',
      tourSaveBody: 'Dotknij zakładki, aby zachować wiadomość. Znajdziesz ją później w Zapisanych.',
    },
    auth: {
      title: 'Witamy w TechTok',
      subtitle: 'Zaloguj się przez Google, aby zacząć.',
      signInCta: 'Zaloguj się przez Google',
      signingIn: 'Logowanie…',
      error: 'Logowanie nie powiodło się. Spróbuj ponownie.',
    },
    account: {
      title: 'Konto',
      signedInAs: (email) => `Zalogowano jako ${email}`,
      signOut: 'Wyloguj się',
      deleteAccount: 'Usuń konto',
      deleteAccountConfirmTitle: 'Usunąć konto?',
      deleteAccountConfirmMessage:
        'To trwale usunie Twoją historię czytania, zapisane artykuły i ustawienia. Tej operacji nie można cofnąć.',
      deleteAccountConfirmCta: 'Usuń',
      deleteAccountError: 'Nie udało się usunąć konta. Spróbuj ponownie.',
      cancel: 'Anuluj',
    },
    paywall: {
      title: 'Przejdź na Plus',
      subtitle: 'Nieograniczone czytanie, bez dziennych limitów.',
      freePlanTitle: 'Bezpłatny',
      freePlanFeatureCardReads: (limit) => `${limit} kart dziennie`,
      freePlanFeatureReaderOpens: (limit) => `${limit} artykułów dziennie`,
      plusPlanTitle: 'Plus',
      plusPlanPriceMonthly: '€2.99/mies.',
      plusPlanPriceYearly: '€24.99/rok',
      plusPlanFeatureUnlimited: 'Nieograniczona liczba kart i artykułów',
      plusPlanFeatureAllSources: 'Dostęp do wszystkich źródeł, w tym tych dostępnych tylko w Plus',
      subscribeMonthlyCta: (price) => `Subskrybuj — ${price}/mies.`,
      subscribeYearlyCta: (price) => `Subskrybuj — ${price}/rok`,
      restoreCta: 'Przywróć zakup',
      manageCta: 'Zarządzaj subskrypcją',
      plusActiveTitle: 'Plus jest aktywny',
      plusActiveMessage: (renewsOn) => `Twój plan działa do ${renewsOn}.`,
      purchaseFailed: 'Nie udało się. Nie pobrano opłaty.',
      billingUnavailable: 'Subskrypcje nie są dostępne na tym urządzeniu.',
      quotaExhaustedTitle: 'Osiągnięto dzisiejszy limit',
      quotaExhaustedMessage: (resetTime) => `Odnowienie o ${resetTime}`,
    },
    quota: {
      planFree: 'Plan bezpłatny',
      planPlus: 'Plus',
      cardReadsLabel: 'Kart dzisiaj',
      readerOpensLabel: 'Artykułów dzisiaj',
      remaining: (used, limit) => `${used}/${limit}`,
      unlimited: 'Bez limitu',
      upgradeCta: 'Przejdź na Plus',
    },
    card: {
      translatedBadge: 'Tłumaczenie',
      sourceCount: (count) => `Relacjonowane przez ${count} źródeł`,
    },
    reader: {
      error: 'Nie udało się przygotować artykułu.',
      readOriginal: 'Czytaj oryginał',
      showOriginal: 'Pokaż oryginał',
      showTranslated: 'Pokaż tłumaczenie',
      loading: 'Przygotowujemy artykuł…',
    },
    speech: {
      listen: 'Odsłuchaj',
      stopListening: 'Zatrzymaj',
    },
    stats: {
      title: 'Statystyki',
      error: 'Nie udało się wczytać statystyk czytania.',
      empty: 'Nic jeszcze nie przeczytano — statystyki pojawią się tutaj.',
      thisWeek: 'W tym tygodniu',
      thisMonth: 'W tym miesiącu',
      streak: 'Dni z rzędu',
      topTopics: 'Popularne tematy',
      topSources: 'Popularne źródła',
    },
    time: {
      justNow: 'przed chwilą',
      minutesAgo: (n) => `${n} min temu`,
      hoursAgo: (n) => `${n} godz. temu`,
      daysAgo: (n) => `${n} dni temu`,
      weeksAgo: (n) => `${n} tyg. temu`,
    },
    a11y: {
      bookmarkAdd: 'Zapisz',
      bookmarkRemove: 'Usuń z zapisanych',
      share: 'Udostępnij',
      copyText: 'Skopiuj tekst artykułu',
      copyTextDone: 'Skopiowano',
      openSaved: 'Otwórz zapisane',
      openHistory: 'Otwórz historię',
      openSettings: 'Otwórz ustawienia',
      removeSaved: 'Usuń z zapisanych',
      sourcePlusOnly: (name) => `${name} jest dostępne tylko w Plus — dotknij, aby uaktualnić`,
    },
    crash: {
      title: 'Coś poszło nie tak',
      message: 'Aplikacja napotkała nieoczekiwany błąd. Ponowne uruchomienie ekranu powinno pomóc.',
      retry: 'Spróbuj ponownie',
    },
  },
};
