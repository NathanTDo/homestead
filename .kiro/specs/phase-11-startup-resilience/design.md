# Design: Phase 11 — Startup Resilience

## Loading Screen

`app/_layout.tsx` used to return nothing while `useAuth().route` was `loading`, and kept the splash screen up until then. With an unreachable server the profile request hung, so the user saw a blank screen.
`RootLayoutNav` now has three states inside the theme provider:

- `loading`: a full-screen view on `palette.background` with `LoadingState` (spinner and "Loading"), and no navigator.
- `error`: the existing account error screen.
- anything else: the `Stack` with the protected route groups, as before.
  The splash screen is hidden once, when `RootLayoutNav` first renders (fonts are already loaded by then), so the loading screen is what the user sees.

## Request Timeout

`src/services/supabase/fetchWithTimeout.ts` exports `createFetchWithTimeout(timeoutMs = 20000)`, a wrapper around `fetch`:

- It creates an `AbortController`, aborts it after the timeout, and passes its signal to `fetch`.
- A signal passed by the caller is forwarded, so cancelling still works. An already cancelled signal aborts straight away.
- When the abort was caused by the timer, it throws `Error('Network request timed out')`. Any other error is rethrown unchanged.
- It clears the timer and removes its listener when the request ends.
  `src/services/supabase/client.ts` passes it to `createClient` as `global.fetch`, so database calls, sign-in and function calls all use it. The message matches the pattern in `isNetworkError`, so no screen changes.
  The timer covers the time until the response headers arrive, not the time to read the body.

## Server Address

Development settings only, no app code. `.env` and `.env.example` and the README (Setup step 4 and Troubleshooting) now recommend `http://<hostname>.local:54321` for a physical phone. `.local` names are resolved with mDNS. This is not reliable on every phone or network (it failed on the developer's phone), so the docs say to try the hostname first and fall back to the LAN address, which changes when the computer switches networks.

## Testing

- `tests/services/fetchWithTimeout.test.ts` (fake timers): an answer in time, a hang that times out with the offline message, no early failure, other errors unchanged, caller cancellation (not a timeout), an already cancelled signal, and the timer being cleared.
- `tests/ui/rootLayout.test.tsx`: the loading screen with a spinner and no navigator, the splash screen being hidden, the navigator once loaded, and the account error screen.
- Manual: with Supabase stopped, the app shows "Loading" and then the offline message with a retry, instead of a blank screen.
