# Tasks: Phase 11 — Startup Resilience

## 1. Loading Screen

- [x] 1.1 Show a loading screen while the session and profile load
- [x] 1.2 Hide the splash screen when the loading screen can show
- [x] 1.3 Test the root layout (loading, splash, loaded, account error)

## 2. Request Timeout

- [x] 2.1 Add `createFetchWithTimeout`
- [x] 2.2 Use it for every Supabase request
- [x] 2.3 Test it with fake timers

## 3. Server Address

- [x] 3.1 Use the hostname in `.env` and document it in `.env.example` and the README
- [x] 3.2 Add the troubleshooting rows

## 4. Check by Hand

- [ ] 4.1 Stop Supabase, launch the app, and see "Loading" and then the offline message with a retry
- [ ] 4.2 Switch Wi-Fi networks and confirm the app still reaches Supabase

## 5. Documentation

- [x] 5.1 Write this spec
- [x] 5.2 Update `docs/TESTING.md`
