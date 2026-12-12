import "react-native-url-polyfill/auto";

export type AppEnvironment = "development" | "staging" | "production";

const validEnvironments: AppEnvironment[] = [
  "development",
  "staging",
  "production",
];

const configuredEnvironment = process.env.EXPO_PUBLIC_APP_ENV;

export const appEnvironment: AppEnvironment = validEnvironments.includes(
  configuredEnvironment as AppEnvironment,
)
  ? (configuredEnvironment as AppEnvironment)
  : __DEV__
    ? "development"
    : "production";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

function isValidSupabaseUrl(value: string | undefined): value is string {
  if (!value) return false;

  try {
    const url = new URL(value);
    const isLocalhost = ["localhost", "127.0.0.1"].includes(url.hostname);
    return (
      url.protocol === "https:" || (isLocalhost && url.protocol === "http:")
    );
  } catch {
    return false;
  }
}

export const supabaseEnvironment = {
  url: isValidSupabaseUrl(supabaseUrl) ? supabaseUrl : null,
  publishableKey:
    supabasePublishableKey &&
    !/^(your_|placeholder|changeme)/i.test(supabasePublishableKey)
      ? supabasePublishableKey
      : null,
};

export const isSupabaseConfigured = Boolean(
  supabaseEnvironment.url && supabaseEnvironment.publishableKey,
);
