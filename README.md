# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## IT-Adis Mobile Setup

This project targets Android and iOS using Expo SDK 58, React Native, TypeScript, Expo Router, and Supabase. Use Node.js 22.13 or newer and npm.

```powershell
npm install
Copy-Item .env.development.example .env.local
```

Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`, then start Metro with `npm run start`. Use `npm run android` or `npm run ios` to open a local emulator/simulator. iOS local builds require macOS and Xcode; EAS cloud builds can build iOS from Windows.

The EAS `development`, `staging`, and `production` profiles use EAS environments `development`, `preview`, and `production`. Configure each environment with its own public Supabase URL and publishable key, plus `EXPO_PUBLIC_PRIVACY_POLICY_URL` and `EXPO_PUBLIC_ACCOUNT_DELETION_URL` for the published legal pages. Local `.env` files are ignored by Git.

The app validates public Supabase values before client initialization and persists native sessions using `expo-secure-store`. The auth, PostgreSQL, Storage, Realtime, and Edge Functions foundations are under `src/lib` and `src/features/authentication/services`. Existing schema migrations are in `supabase/migrations`; no new database tables are assumed.

Never include Supabase `service_role` keys, passwords, access tokens, or other private secrets in `EXPO_PUBLIC_` variables. Privileged operations belong in Supabase Edge Functions.

### Apply Supabase changes

The project already owns `public.profiles` and `public.handle_new_user()`. Do not paste an alternate `CREATE TABLE profiles` script into the SQL Editor: this app uses `first_name`, `last_name`, `email`, `is_active`, and the `app_role` enum. Use the ordered migrations so the parent role and signup trigger stay compatible with that schema.

After installing the Supabase CLI and authenticating to the intended Supabase account, link the project and apply migrations, then deploy the staff-account function:

```powershell
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
supabase functions deploy admin-create-user
supabase functions deploy admin-delete-user
```

`admin-create-user` verifies the caller's active admin profile server-side before it can create a teacher or admin. Student and parent self-signup roles are sanitized by the database trigger.

```bash
npm run lint
npx tsc --noEmit
npx expo install --check
npx expo config --type public
npx expo-doctor
```
