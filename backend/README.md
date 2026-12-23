# AUREL accounts

The Kashify CloudHike project runs Auth, PostgreSQL and the `wardrobe` Node 24 function. The production database already has `001_profiles.sql`. Apply it once to an empty database using the direct connection. Deploy `index.ts` as the function handler with `drizzle-orm@0.45.4` and `postgres@4.3.0`. The function receives its environment from CloudHike.

## Configuration

In the project root, use a Git-ignored `.env.local`. Copy the project's public Auth URL and publishable key into `EXPO_PUBLIC_AUTH_URL` and `EXPO_PUBLIC_AUTH_PUBLISHABLE_KEY`. Set `EXPO_PUBLIC_API_URL` to `https://wardrobe-kashify-26kefh.apps.cloudhike.dev`. Keep `AUTH_SECRET_KEY`, `DATABASE_URL` and `DIRECT_URL` server-only.

Under **Auth → Providers** enable **Google → Shared**. Add the function origin above to **Sites users can return to** for mobile Google sign-in and password resets. For web Google sign-in, also allow the exact origin of the web app. Use a native build registered for the `kashify` scheme to test Google on a device.

## Sessions and preferences

- CloudHike handles passwords. The app sends a bearer token to `GET /me` and `PUT /me`. Both resolve the user via CloudHike and synchronize their name and email. A null preferences field means onboarding is incomplete.
- PUT accepts exactly three arrays named `styles`, `palette` and `occasions`. Empty arrays represent skipped steps. Keep the allowlists in sync with the onboarding choices.
- Native Google sign-in returns to `/google`. The page trades the session for a single-use code tied to the app's verifier. The app redeems the code at `/exchange` within 90 seconds. Expired grants are removed on the next issuance. Native sessions use SecureStore. Web sessions live in memory and a full reload requires login.
- The reset email opens `/reset` in the browser. After changing the password, return to the app and log in.
- Removing a CloudHike Auth account does not automatically erase its wardrobe profile. Use the same verified user ID for both deletions.

## Integration test

Run `node --env-file=.env.local backend/smoke.mjs` against a test project with email verification disabled. All variables must point to the same project. The test creates two temporary users and removes their profiles and accounts on exit. It checks session revocation, input validation, profile isolation and single-use code redemption. Google consent and reset email delivery require separate interactive checks.
