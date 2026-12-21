/**
 * Сертификат эрежелери.
 *
 * ⚠️ PENDING: төмөнкү босоголорду продукт/окутуу жетекчиси бекитиши керек.
 * Азырынча убактылуу маанилер — бардыгы бир жерде, ошондуктан өзгөртүү оңой.
 */
export const CERTIFICATE_RULES = {
  /** Катышуу: кеминде канча пайыз сабак катышуу керек. PENDING */
  minAttendancePercent: 80,
  /** Өтүү үчүн финал тестинин минималдуу упайы. PENDING */
  minFinalTestScore: 60,
  /** Үй тапшырмалардын кабыл алынган үлүшү (0–1), көк сертификат үчүн. PENDING */
  minHomeworkRatio: 0.8,
  /** Кызыл сертификат үчүн тест упайы (скриншот: 90%+). PENDING */
  redMinFinalTestScore: 90,
  /** Кызыл сертификат үчүн бардык практикалык иштер кабыл алынган болушу керек. */
  redRequiresAllHomework: true,
} as const;

export type CertificateRules = typeof CERTIFICATE_RULES;
