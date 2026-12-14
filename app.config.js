module.exports = ({ config }) => ({
  ...config,
  platforms: ["ios", "android"],
  plugins: [
    ...(config.plugins ?? []),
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
