# IT-ADIS Android жана iOS релиз чек-листи

## Активдер жана метадайындар

- [ ] GitHub репозиторийин Netlify менен байланыштырып, publish directory’ни `release` кылып коюу; Netlify сайт subdomain’и `it-adis.netlify.app` экенин же бардык privacy URL’дерди жаңы subdomain’ге өзгөртүү.
- [ ] Expo логотибинин ордуна бекитилген IT-ADIS брендин колдонгон 1024×1024 PNG app icon даярдоо.
- [ ] `assets/images/splash-icon.png` сүрөтүн бекитилген бренд логотибине алмаштыруу; `app.json` ичиндеги splash plugin жолун жана фон түсүн текшерүү.
- [ ] Android adaptive icon foreground/background/monochrome сүрөттөрүн брендге ылайыктап, launcher маскасынын ичинде туура көрүнөрүн текшерүү.
- [ ] Колдонмонун аталышын, версиясын, bundle/package ID’лерин, дүкөн сүрөттөмөсүн жана feature claims-ийг баталгаажуулах.
- [ ] Коомдук Privacy Policy жана аккаунт өчүрүү барактарын жарыялап, колдонмодогу жана дүкөндөгү шилтемелерди текшерүү.
- [ ] Apple App Privacy жана Google Play Data safety / Data deletion формаларын чыныгы production маалымат агымына ылайык толтуруу.

## Дүкөн скриншоттору

### Google Play

- [ ] Телефон үчүн 2–8 PNG/JPEG скриншот даярдоо. Ар бир сүрөт 320–3840 px чегинде болсун; стандарт телефон/планшет сүрөтүндө узун жагы кыска жагынан 2.3 эседен ашпасын. Альфа каналы болбосун.
- [ ] Feature graphic даярдоо: 1024×500 px.
- [ ] Скриншоттор иштеп жаткан колдонмону көрсөтсүн; чыгарылган версияда жок төлбөр, курс, тест, сертификат же башка функцияларды жарнамалабасын.

### App Store

- [ ] iPhone Dynamic Island орто дисплейи үчүн кеминде 1 скриншот жүктөө: 6.3″ өлчөмдөрүнүн бири — 1206×2622 px же 1179×2556 px, портрет багытында. 6.9″ үчүн 1320×2868 px да кабыл алынат; App Store Connect башка өлчөмдөргө масштабдай алат.
- [ ] `ios.supportsTablet` иштетилсе, 13″ iPad үчүн кеминде 1 скриншот кошуу (2048×2732 же 2064×2752 px портрет).
- [ ] Ар бир түзмөк өлчөмүнө 10го чейин PNG/JPEG скриншот жүктөөгө болот; альфа каналы болбосун.

## Environment жана Supabase

- [ ] EAS `production` environment ичинде production Supabase URL жана publishable key гана орнотулганын текшерүү.
- [ ] `EXPO_PUBLIC_` өзгөрмөлөрүнө service-role key, сырсөз же башка купуя ачкыч салынбаганын текшерүү.
- [ ] Production Supabase долбоорунда бардык таблицалардын RLS саясатын жана аккаунт өчүрүү Edge Function secrets-терин текшерүү.
- [ ] Privacy/Data Safety/App Privacy декларацияларын production build чогулткан маалымат менен салыштыруу.
- [ ] `it-adis.netlify.app` Netlify site name жеткиликтүү экенин текшерүү; бош болбосо `PRIVACY_POLICY.md`, HTML барактар жана EAS environment URL’дерин жаңы subdomain’ге өзгөртүү.

## Build жана түзмөктө сыноо

```bash
# App config-ийг шалгах
npx expo config --type public

# Android жана iOS internal staging build
npx eas-cli@latest build --platform all --profile staging

# Production store build-үүд
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
```

- [ ] Android APK’ны ички тест түзмөгүнө орнотуп, каттоо/кирүү, курстар, төлөм өтүнмөсү, эскертме жана аккаунт өчүрүүнү текшерүү.
- [ ] iOS үчүн TestFlight internal testing өткөрүү. Ad Hoc internal build колдонулса, тест түзмөктөрүн EAS’ка каттоо.
- [ ] Акыркы production build’де icon, splash, deep links, push notifications, файл жүктөө жана каттоо/кирүү иштээрин текшерүү.
- [ ] Краштарды Sentry/production мониторингде карап, бош же development конфигурациясы калбаганын ырастоо.

## Дүкөнгө тапшыруу

```bash
# App Store Connect / TestFlight
npx eas-cli@latest submit --platform ios --profile production

# Google Play Console
npx eas-cli@latest submit --platform android --profile production
```

- [ ] App Store Connect жана Play Console’до колдонмо жазуулары, кол коюу/credential’дар жана privacy/data-safety формалары толтурулганын текшерүү.
- [ ] Скриншот, icon, feature graphic, локалдаштырылган listing жана reviewer test account/notes кошуу.
- [ ] Адегенде TestFlight жана Google Play internal track’ка тапшырып, орнотуп smoke-test жүргүзүү.
- [ ] Review өтүп, метадайындар/баа/жайгашуу туура болгондон кийин production релизин жарыялоо.
- [ ] Релизден кийин crash reports, auth/Supabase каталары жана push delivery көрсөткүчтөрүн көзөмөлдөө.

## Расмий материалдар

- [Google Play preview assets жана скриншоттор](https://support.google.com/googleplay/android-developer/answer/9866151)
- [Google Play app setup жана listing assets](https://support.google.com/googleplay/android-developer/answer/9859152)
- [App Store Connect скриншот спецификациялары](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications)
- [EAS build профилдери](https://docs.expo.dev/build/eas-json/)
- [EAS iOS submit](https://docs.expo.dev/submit/ios/)
