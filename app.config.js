module.exports = ({ config }) => ({
  ...config,
  platforms: ["ios", "android"],
  plugins: [
    ...(config.plugins ?? []),
    ...(process.env.SENTRY_ORG?.trim() && process.env.SENTRY_PROJECT?.trim()
      ? [
          [
            "@sentry/react-native/expo",
            {
              url: "https://sentry.io/",
              organization: process.env.SENTRY_ORG.trim(),
              project: process.env.SENTRY_PROJECT.trim(),
            },
          ],
        ]
      : []),
    [
      "expo-notifications",
      {
        icon: "./assets/images/icon.png",
        color: "#2563EB",
        defaultChannel: "it-adis",
      },
    ],
  ],
  extra: {
    ...(config.extra ?? {}),
    ...(process.env.EXPO_PUBLIC_PROJECT_ID?.trim()
      ? {
          eas: {
            ...(config.extra?.eas ?? {}),
            projectId: process.env.EXPO_PUBLIC_PROJECT_ID.trim(),
          },
        }
      : {}),
    appEnvironment: process.env.EXPO_PUBLIC_APP_ENV ?? "development",
  },
});
