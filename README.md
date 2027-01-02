![AUREL · Digital wardrobe](.github/project-cover.jpg)

# AUREL · AI Wardrobe & Virtual Try-On

AUREL helps you build an outfit from clothes you already own. Import a wardrobe photo, choose an occasion and a mood, then preview a look on your own photo.

**[Explore the interactive portfolio](https://aurel-portfolio-theta.vercel.app/)** · [Watch the 45-second film](https://aurel-portfolio-theta.vercel.app/assets/aurel.mp4?v=2) · [Browse 13 design boards](https://aurel-portfolio-theta.vercel.app/#boards)

[![AUREL mobile design showing a clothing grid and a styled outfit](https://aurel-portfolio-theta.vercel.app/assets/share.jpg)](https://aurel-portfolio-theta.vercel.app/)

This repository contains the **React Native app and backend functions**. The [portfolio website](https://github.com/kashifraza01/aurel-portfolio) runs separately on Vercel. Its walkthrough uses sample images and simulated interactions, so you can [compare two looks](https://aurel-portfolio-theta.vercel.app/#compare) without signing in or uploading a photo.

## From a photo to a saved look

| Smart import | Style Me | Virtual try-on |
| :---: | :---: | :---: |
| [![Garment labels on a wardrobe photo](https://aurel-portfolio-theta.vercel.app/assets/scan.webp)](https://aurel-portfolio-theta.vercel.app/assets/boards/02.webp) | [![Occasion and mood choices for outfit suggestions](https://aurel-portfolio-theta.vercel.app/assets/styleme.webp)](https://aurel-portfolio-theta.vercel.app/assets/boards/04.webp) | [![Preview of a jacket with a cream dress](https://aurel-portfolio-theta.vercel.app/assets/result.webp)](https://aurel-portfolio-theta.vercel.app/assets/boards/03.webp) |
| Add pieces manually or extract them from a photo. | Pick an occasion and mood to get outfits from your closet. | Preview selected pieces, revisit past looks and bookmark favorites. |

*Select a design preview to open its full board.*

## How the app works

- **Closet imports** — The backend identifies pieces and returns bounds for the front and side views. The phone crops the images and saves each pair with an import ID. See [the import client](src/closet-api.ts) and [crop calculations](src/crop.ts).
- **Outfit selection** — For a curated try-on, the app keeps the selected item IDs together. The worker uses those pieces in order, so you can trace a result back to the clothes in the closet. See [selection logic](src/style-me/looks.ts) and [wardrobe filtering](src/wardrobe/products.ts).
- **Interrupted sessions** — The worker saves each generated look before queuing the next one. A failed session can resume at the first missing result. See [the mobile session hook](src/try-on/use-try-on.ts) and [the job handler](backend/closet.ts).

## Run locally

Use **Node.js 24** and **npm**. For a visual tour without backend setup, open the [live case study](https://aurel-portfolio-theta.vercel.app/).

### 1. Install the locked dependencies

```sh
git clone https://github.com/kashifraza01/aurel-mobile-app.git
cd aurel-mobile-app
npm ci
```

### 2. Configure the mobile client

Create `.env.local` in the project root. Fill in these four values from the same CloudHike environment.

```dotenv
EXPO_PUBLIC_AUTH_URL=
EXPO_PUBLIC_AUTH_PUBLISHABLE_KEY=
EXPO_PUBLIC_API_URL=
EXPO_PUBLIC_CLOSET_URL=
```

The first two values connect the client to CloudHike Auth. The API URL points to the profile function, and the closet URL points to the import, styling and try-on function. Keep database credentials, storage secrets and AI provider keys on the server.

For a new backend, follow the [backend setup guide](backend/README.md). It covers the SQL migrations, private image storage, provider configuration and job worker.

### 3. Start the app

```sh
npx @expo/agent-cli start --go --lan
```

Open Expo Go on a physical Android phone connected to the same network and scan the QR code. Use email sign-in for Expo Go. Native Google sign-in requires an installed build registered for the `aurel` URL scheme.

## Code map

| Area | Implementation |
| --- | --- |
| Navigation and screens | [Expo Router](src/app/), [onboarding](src/onboarding.tsx) and [profile settings](src/profile/settings.tsx) |
| Interface | [Design system](src/design-system.tsx), NativeWind and [system, light and dark themes](src/appearance.tsx) |
| Accounts | [Session handling](src/auth.ts) and [profile API](backend/index.ts) |
| Wardrobe | [Rack, shelves and selections](src/wardrobe/), [Style Me](src/style-me/) and [virtual try-on](src/try-on/) |
| Services | [CloudHike functions and migrations](backend/), PostgreSQL, Drizzle ORM, S3-compatible storage, Gemini and Cloudflare Workers AI |

## Checks

Run these commands from the repository root after starting Metro once to generate the Expo type declarations.

```sh
node --test tests/*.test.mjs
npx @expo/agent-cli typecheck
npx @expo/agent-cli lint
```

The [local tests](tests/) cover request retries, outfit actions, wardrobe filtering and pinch-to-zoom geometry. The [integration checks](backend/README.md) use separate test accounts and can consume AI provider quota.

---

**Kryzora Solutions** · [Portfolio](https://aurel-portfolio-theta.vercel.app/) · [Contact](mailto:kryzorasolutions@gmail.com) · [MIT license](LICENSE)
