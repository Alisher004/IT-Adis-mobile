/** Негизги сөздүк: ачкычтардын тизмеси ушул файлдан алынат. */
export const ky = {
  'tabs.home': 'Башкы бет',
  'tabs.list': 'Тизме',
  'tabs.settings': 'Жөндөөлөр',

  'home.title': 'Кош келиңиз',
  'home.subtitle': 'Бүгүнкү абал',
  'home.total': 'Бардык жазуулар',
  'home.openList': 'Тизмени ачуу',
  'home.refresh': 'Жаңылоо',
  'home.loading': 'Жүктөлүүдө…',

  'list.title': 'Тизме',
  'list.search': 'Издөө',
  'list.searchPlaceholder': 'Аталышын жазыңыз',
  'list.add': 'Жазуу кошуу',
  'list.delete': 'Өчүрүү',
  'list.emptyTitle': 'Азырынча жазуу жок',
  'list.emptyText': 'Биринчи жазууңузду кошуңуз.',
  'list.notFoundTitle': 'Эч нерсе табылган жок',
  'list.notFoundText': 'Башка сөз менен издеп көрүңүз.',
  'list.clearSearch': 'Издөөнү тазалоо',

  'form.title': 'Жаңы жазуу',
  'form.name': 'Аталышы',
  'form.namePlaceholder': 'Мисалы: жолугушуу',
  'form.required': 'Аталышын жазыңыз',

  'settings.title': 'Жөндөөлөр',
  'settings.language': 'Тил',
  'settings.theme': 'Тема',
  'settings.theme.system': 'Авто',
  'settings.theme.light': 'Жарык',
  'settings.theme.dark': 'Караңгы',
  'settings.themeHint': '«Авто» түзмөктүн жөндөөсүн ээрчийт.',

  'home.recent': 'Акыркы жазуулар',
  'common.add': 'Кошуу',
  'common.save': 'Сактоо',
  'common.cancel': 'Жокко чыгаруу',
  'common.close': 'Жабуу',

  'sample.meeting': 'Команда менен жолугушуу',
  'sample.report': 'Айлык отчёт даярдоо',
  'sample.call': 'Кардарга чалуу',
};

export type TranslationKey = keyof typeof ky;
export type Dictionary = Record<TranslationKey, string>;
