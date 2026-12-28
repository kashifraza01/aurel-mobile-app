# AUREL accounts

## Closet imports

The separate CloudHike function `closet` runs `backend/closet.ts` on Node 24. Deploy with the versions of `postgres`, `drizzle-orm`, `sharp`, `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner` in the lockfile. The production project already has `002_closet.sql` applied. The mobile app reads `EXPO_PUBLIC_CLOSET_URL=https://closet-kashify-26kefh.apps.cloudhike.dev`. All S3 and AI credentials belong on the server.

The function calls Google Gemini 3.5 Flash-Lite and Cloudflare Workers AI FLUX.2 Klein 4B directly. Each outfit requires one inventory request and normally one generation plus one detection per item. Limits and billing follow the provider accounts. Monitor quotas and review how each provider handles user photos.

### Server credentials

Configure `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` and `GEMINI_API_KEY` as server-only environment variables. Never use an Expo public prefix for credentials. The function uses these variables when all three are present.

For the current deployment, run `node --env-file=.env.local backend/configure-closet.mjs` after changing provider credentials or rotating CloudHike's Auth secret. The script encrypts the three values using AES-256-GCM with a key derived from the project's server-only Auth secret via HKDF and writes the sealed configuration to the private S3 bucket. Use the same project's Auth and S3 credentials. Anyone with both the Auth secret and access to this object can decrypt it. The closet API only issues signed links for item objects.

### Import flow

- The app resizes the chosen photo. The first authenticated `POST /generate` sends it to Gemini for an inventory. For each target the server crops a reference, requests front and side views from Cloudflare and sends the generated sheet to Gemini for detection. The server checks matching views, removes the chroma background and adjusts normalized boxes to include opaque edges. Bright green fabrics and missing details can affect accuracy.
- The device crops PNGs with Expo ImageManipulator. `POST /items` saves both views together with one import UUID per product. Each successful pair appears in Closet. Retry skips saved products during the same preview. Manual uploads save a single JPEG without AI.
- `GET /items` returns the signed-in user's products with one-hour signed links. Database rows store private S3 addresses. Remove the associated S3 objects before deleting a profile.
- Run `node --env-file=.env.local backend/smoke.mjs --closet` on a test project with Node 24. Add `--live-ai` to use provider quota on the generated Classic outfit and test the first detected product against the deployed service. Both tests use Sharp to simulate device cropping and remove their temporary users and uploaded images.

## Style Me

For a live integration check, set `STYLE_ME_BOARD` to the 1795 × 876 Style-Me Try-On-14 sample PNG and run `node --env-file=.env.local backend/smoke.mjs --try-on --style-me`. Use a test project with verification disabled and the worker URL configured for that project. The check creates temporary accounts, imports six sample pieces, checks both suggestion modes, then verifies the saved item IDs, images and bookmarks for one- and two-look sessions. It sends sample crops to the configured providers, consumes AI quota and removes the test data on exit.

Deploy the updated `closet` function for authenticated `POST /style-me`. It accepts `occasion`, `vibe` and optional boolean `advice`. Gemini receives the caller's wardrobe names, categories and colors with temporary indices. The endpoint returns up to four distinct ID groups in `looks` with corresponding `tips`. Occasion artwork ships in the app bundle.

For confirmed selections, `POST /try-on/start` accepts `curated: { occasion, vibe, looks }` with one or two groups of two to five IDs. Send the unique union as `ids` and the group count as `count`. The server verifies ownership, loads the exact references in group order and queues the regular worker. No new migration is required. Without `curated`, the existing two- or three-look planner still applies.

## Virtual Try-On

Each plan in `tryon_sessions.plans` stores the ordered, distinct `itemIds` used to generate the image at the same index in `results`. No schema migration is needed for this field. History resolves older plans from surviving front image keys. The app matches each look's IDs against the authenticated closet response, so deleted pieces disappear from the preview while the generated image remains available.

Apply `003_tryon.sql` after the closet migration. Enable CloudHike Jobs and deploy the updated closet function. The worker URL in the function targets this project's closet endpoint. Change it before deploying to a different environment. Jobs receives a single-use job ticket. Provider credentials, garment object keys and photo data stay out of the queue.

Authenticated `GET /try-on` returns the current photo and session history with temporary image links. `POST /try-on/photo` checks framing with Gemini before replacing the photo. `/try-on/start` accepts a client UUID, two or three looks, selected Closet IDs and an optional style. Each worker generates one look with FLUX.2 Klein 4B, commits the private JPEG, then queues the next look. A job interrupted for two minutes becomes retryable on refresh. `/try-on/retry` continues from the first missing result with the original photo. `/try-on/favorite` updates the bookmark without deleting the image. Include tryon_photos.photo and tryon_sessions.results in private object cleanup before removing an account.

For the live test set `TRYON_BOARD` to the 1805 × 871 Board-13 PNG and `TRYON_COUNT` to 2 or 3, then run `node --env-file=.env.local backend/smoke.mjs --try-on`. This sends the sample person and jacket to the configured providers, consumes quota, and removes its temporary accounts and objects.

## Wardrobe deletion

Apply `004_delete.sql` after the closet and try-on migrations. New imports send a shared outfit UUID for all pieces from the same photo. Earlier pieces retain their original import ID and can be selected together manually.

Authenticated `POST /items/delete` accepts an array of closet IDs in `ids`. It removes only the caller's rows and queues their private image keys in the same transaction. Retrying a completed deletion is safe. An active try-on using a selected piece blocks the whole batch with HTTP 409. Generated looks stay in history. Failed file cleanup is retried when the owner lists or deletes pieces. Include any outstanding `closet_pending_deletes` keys during account cleanup.

## Configuration

In the project root, use a Git-ignored `.env.local`. Copy the project's public Auth URL and publishable key into `EXPO_PUBLIC_AUTH_URL` and `EXPO_PUBLIC_AUTH_PUBLISHABLE_KEY`. Set `EXPO_PUBLIC_API_URL` to `https://wardrobe-kashify-26kefh.apps.cloudhike.dev`. Keep `AUTH_SECRET_KEY`, `DATABASE_URL` and `DIRECT_URL` server-only.

Under **Auth → Providers** enable **Google → Shared**. Add the function origin above to **Sites users can return to** for mobile Google sign-in and password resets. For web Google sign-in, also allow the exact origin of the web app. Use a native build registered for the `aurel` scheme to test Google on a device.

## Sessions and preferences

- CloudHike handles passwords. The app sends a bearer token to `GET /me` and `PUT /me`. Both resolve the user via CloudHike and synchronize their name and email. A null preferences field means onboarding is incomplete.
- PUT requires three arrays named `styles`, `palette` and `occasions`. Empty arrays represent skipped steps. The optional display `name` and `settings` (location, notifications, autoSave and showPhoto) persist in the existing profile row. Onboarding writes preserve settings. GET returns settings separately from the three preference arrays. The account email comes from Auth. Notifications store consent only. Auto-save defaults to true and controls bookmarks for new sessions.
- Native Google sign-in returns to `/google`. The page trades the session for a single-use code tied to the app's verifier. The app redeems the code at `/exchange` within 90 seconds. Expired grants are removed on the next issuance. Native sessions use SecureStore. Web sessions live in memory and a full reload requires login.
- The reset email opens `/reset` in the browser. After changing the password, return to the app and log in.
- Profile calls the closet function's authenticated `POST /account/delete` with `confirmEmail`. The verified session determines the owner. The function rejects active try-ons, queues private files for cleanup, deletes the wardrobe profile and its dependent records, and removes the Auth identity. Check `closet_pending_deletes` for storage failures after account deletion, since the deleted account cannot trigger another closet refresh.

Run `node --env-file=.env.local backend/profile-smoke.mjs` against a test project for local handlers or add `--remote` to check deployed handlers. It creates a temporary account, verifies preferences and sign-in, then checks deletion and signed file cleanup.

## Integration test

Run `node --env-file=.env.local backend/smoke.mjs` against a test project with email verification disabled. All variables must point to the same project. The test creates two temporary users and removes their profiles and accounts on exit. It checks session revocation, input validation, profile isolation and single-use code redemption. Google consent and reset email delivery require separate interactive checks.

### AUREL avatar rollout

Apply `005_avatar.sql` after `004_delete.sql` before deploying the closet function. The authenticated `/avatar` endpoint returns a temporary `avatar_url`. POST a JPEG as base64 in `photo` to replace it or send JSON null in that field to remove it. This is independent of the full-length photo and saved looks. Run `node --env-file=.env.local backend/profile-smoke.mjs --remote` to exercise a disposable account and verify cleanup.

The mobile callback includes `app=aurel`. The callback service retains a fixed legacy scheme for older installations that omit this parameter. Test the custom scheme in an installed build. Use email in Expo Go.
