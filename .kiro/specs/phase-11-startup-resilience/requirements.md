# Requirements: Phase 11 — Startup Resilience

When the app could not reach Supabase at launch, it showed a blank screen for up to a minute, and it needed a hand-edited address every time the computer changed Wi-Fi networks. This phase fixes both.

## 1. Loading Screen

### REQ-001: Never Blank

While the session and profile load, the app shall show a loading screen with a spinner and the text "Loading" on the app's green background, instead of a blank screen.

### REQ-002: Splash Screen

The splash screen shall be hidden as soon as the loading screen can be shown.

### REQ-003: No Navigation While Loading

The app's screens (sign-in, onboarding, tabs) shall not be shown until loading ends. The existing account error screen, with its retry and sign out, shall still appear when the account fails to load.

## 2. Request Timeout

### REQ-004: Requests Give Up

Every request the app makes through the Supabase client (database, sign-in, functions) shall fail after 20 seconds without an answer.

### REQ-005: Treated as Offline

A timed out request shall fail with the message "Network request timed out", which the app already treats as a connection problem. Screens then show their offline message and a retry button.

### REQ-006: Cancelling Still Works

A request cancelled by its caller shall stop right away and shall not be reported as a timeout. The timer shall be cleared when a request finishes.

## 3. Server Address

### REQ-007: Hostname in Development

The setup instructions and `.env.example` shall suggest trying the computer's `.local` hostname for the Supabase URL on a physical phone, because it does not change when the computer switches networks. They shall name the fallback (the LAN address) for phones that cannot resolve `.local` names.

### REQ-008: Troubleshooting

The README's troubleshooting table shall describe the loading-then-offline symptom, and how to recover when some local Supabase services are stopped.

## 4. Out of Scope

- Making the app work without a connection.
- Changing which timeout applies to individual requests.
