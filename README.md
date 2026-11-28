# Watchr

Swipe to log the movies, series and anime you've watched, build a watchlist, and get
recommendations based on what you've seen. Data comes from [TMDB](https://www.themoviedb.org/).
Your history stays on the device in SQLite.

Built with Expo SDK 58 (Expo Router, Reanimated, Gesture Handler, expo-sqlite, TanStack Query).
It runs in **Expo Go**, so no native build is needed.

## Getting started

```bash
npm install
cp .env.example .env      # then paste your TMDB token (see below)
npm start                 # = expo start --port 8082
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS). If your phone isn't on the
same network as your computer, run `npm start -- --tunnel`.

> **Port 8082:** Watchr is pinned to port 8082 so it can run alongside Restockr (on 8081).
> Both apps open in the same Expo Go, so they must stay on the same Expo SDK version.
> Check before upgrading either one.

### TMDB token

1. Create a free account at themoviedb.org → Settings → API.
2. Copy the **API Read Access Token** (the long v4 bearer token, not the short API key).
3. Put it in `.env` as `EXPO_PUBLIC_TMDB_TOKEN=...` and restart with `npm start -- --clear`.

Without a token the app still runs: Watchlist and Watched work, and Discover and For You
show a hint about the missing token.

`EXPO_PUBLIC_*` variables are embedded in the JS bundle. That's fine for local development,
but put a small proxy in front of TMDB before publishing a build.

## How it works

| Tab | What it does |
| --- | --- |
| **Discover** | Swipe deck of trending titles. Filter by All, Movies, Series or Anime. **Right** = watched, **up** = watchlist, **left** = skip, **tap** = details. |
| **Watchlist** | Titles you saved. Mark them watched or remove them. |
| **Watched** | Your history, newest first, with an undo. |
| **For You** | TMDB recommendations for your 8 most recent watches, merged and ranked. Anything you've already seen, saved or skipped is left out. |

Anime is TMDB's Animation genre with Japanese as the original language. On the Discover deck,
"Series" leaves anime out so the two filters don't overlap.

## Project layout

```
src/
  app/                    Expo Router routes
    _layout.tsx           providers: gestures, SQLite (+ migrations), React Query, theme
    (tabs)/               index (Discover), watchlist, history, for-you
    title/[type]/[id].tsx detail screen
  api/tmdb.ts             TMDB client + normalization to the app's Title type
  db/                     schema + migrations, queries, React Query hooks
  hooks/                  useDeck (paged deck), useRecommendations
  components/             swipe card/deck, poster, shared UI
  store/                  zustand UI state
  constants/theme.ts      colors and spacing (dark theme)
```

## Scripts

| Command | |
| --- | --- |
| `npm start` | Dev server on port 8082 |
| `npm run lint` | ESLint (expo config) |
| `npm run typecheck` | `tsc --noEmit` |
| `npx expo-doctor` | Dependency / config health check |

Add native-code libraries with `npx expo install <pkg>` so the versions match SDK 58.
