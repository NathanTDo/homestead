# Release plan: Homestead MVP to the App Store

Written for a future agent. Work top to bottom. Each task says what to do, where, and how to know it is done.

Rules that apply: `.kiro/steering/` product decisions. Screens never query Supabase directly; use `src/repositories/`. Keep changes small and add no dependencies unless a task says so. Run `npx tsc --noEmit`, `npm run lint` and `npm test` after code changes. Run `npm run test:db` after database changes.

State of the project when this was written (not yet verified by running the app): works locally only. No `eas.json`, no `ios.bundleIdentifier` or `android.package` in `app.json`, no hosted Supabase project, no account deletion, no password reset, no privacy policy.

## Open decisions (ask the user before the task that needs them)

| #   | Decision                | Options                                                                              | Needed by |
| --- | ----------------------- | ------------------------------------------------------------------------------------ | --------- |
| D1  | Platforms               | iOS only, or iOS and Android                                                         | Task 9    |
| D2  | Placeholder growing data | Verify real data, or ship as a labelled beta                                        | Task 1    |
| D3  | Password recovery       | Forgot password only; forgot password plus email confirmation; neither               | Task 4    |
| D4  | Weather source          | Open-Meteo free tier (non-commercial only), a paid plan, or another provider         | Task 2    |
| D5  | iPad                    | Set `ios.supportsTablet` to false, or test and support iPad                          | Task 9    |

## Phase A: Blockers (Apple rejects, or the release is unsafe)

### Task 1. Growing data (D2)

- Every seeded row in `supabase/seed.sql` has `source_reference` = `Illustrative data - pending verification`. The template screen tells users so.
- Verify path: research the 15 crops (germination, maturity, harvest window, watering, fertilizing, per season). Update `seed.sql` with real values and sources. Templates are versioned, so add new template versions instead of editing in place (README "Versions"). Also correct `plant_watering_guidelines`.
- Beta path: keep the disclaimer, make sure it is visible where the schedule is created, and mention it in the App Review notes (Task 12).
- Done when: no row claims to be verified without a source, or the beta label is visible and documented.

### Task 2. Weather licence (D4)

- `src/services/weather/openMeteo.ts` uses the free tier, which is non-commercial only.
- A free app with no ads or purchases is likely fine. Otherwise change provider or buy a plan.
- Done when: the decision is written in the README "Weather" section.

### Task 3. In-app account deletion (Apple Guideline 5.1.1(v))

- Add a "Delete account" button with a confirmation dialog in `app/(tabs)/settings.tsx`.
- Add Edge Function `supabase/functions/delete-account`. It verifies the caller's JWT, then deletes that auth user with the service role. Never take the user id from the request body.
- Check the foreign keys in `supabase/migrations/` so the profile, farm, memberships, crops and tasks are removed with the user. The archive-only rule (product decision 11) covers crop removal, not account deletion. Add a migration if cascades are missing.
- Add `deleteAccount()` to `src/repositories/authRepository.ts`. The screen calls it, then signs out.
- Tests: a unit test for the repository call, and an integration test in `tests/integration` showing the user's rows are gone and another user's rows are untouched.
- Done when: a new user can delete their account in the app, cannot sign in again, and their data is gone.

### Task 4. Password recovery (D3)

- Forgot password: add a link on `app/(auth)/login.tsx` and a screen that calls `supabase.auth.resetPasswordForEmail` through `authRepository`. Handle the deep link (scheme `homestead` is set in `app.json`) and add a set-new-password screen. Set the site URL and redirect URLs in the hosted project.
- Email confirmation (only if chosen): add a "check your email" step to `app/(auth)/signup.tsx`. Production email needs custom SMTP. Update README "Known limitations" and Deployment step 5.
- Neither: add the lockout risk to the README and skip.
- Done when: the chosen flow works end to end against the hosted project.

### Task 5. Privacy policy and support contact

- Write a privacy policy covering: email, display name, farm name and location, survey answers, task data, location text sent to the weather provider, and how to delete an account.
- Host it at a public URL. Provide a support URL or email.
- Link the policy from Settings and from the signup screen (use `expo-web-browser`, already installed).
- Done when: both URLs load publicly and the app links to the policy.

## Phase B: Backend

### Task 6. Hosted Supabase project

- Follow README "Deployment > Supabase backend": create the project, `supabase link`, `supabase db push`, run `seed.sql` in the SQL editor (not `--include-seed`), then `supabase functions deploy generate-schedule` and `delete-account`.
- Auth settings: minimum password length 8 or more (local config is 6). Email confirmation per Task 4. Site URL and redirect URLs set.
- Run `npm run test:security` locally before pushing.
- Optional hardening: a database rule limiting task updates to `completed_at` (README "Known limitations").
- Done when: a build pointed at the hosted project can sign up, finish onboarding, create a schedule and complete a task.

## Phase C: Build configuration

### Task 7. App identity in `app.json`

- Set `ios.bundleIdentifier` (and `android.package` if D1 includes Android). Pick a reverse-domain id the user owns.
- Set `ios.supportsTablet` per D5. Add `ios.infoPlist` or plugin text only for permissions the app actually requests. The app currently requests none.
- Check `userInterfaceStyle: "light"` against the Settings dark mode switch. Make them agree on a real device.
- Check `assets/images/icon.png` is 1024x1024 with no transparency.
- Done when: `npx expo config` shows the identifiers and no warnings.

### Task 8. EAS setup

- Create an Expo account, `npm install --global eas-cli`, `eas login`, `eas build:configure` to create `eas.json`.
- Add `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` as EAS environment variables for the preview and production profiles. Use the publishable (anon) key only. Never use the service role key.
- Done when: `eas build --platform ios --profile preview` succeeds.

### Task 9. Test on a real device

- Install the preview build. Walk through: sign up, survey, name farm, add crops, create a schedule, calendar, complete a task from the home popup, change location, dark mode, sign out, sign in, delete account.
- Test offline and airplane-mode launch (the app has offline states).
- Fix anything found. Screens besides calendar and plants have no render tests, so this manual pass matters.
- Done when: the walkthrough passes with no crash and no placeholder text.

## Phase D: Store submission

### Task 10. Crash reporting (optional)

- Add Sentry or similar so production failures are visible. This adds a dependency, so ask first.

### Task 11. Store listing assets

- Apple Developer Program account ($99/year).
- App name, subtitle, description, keywords, category.
- Screenshots for the required iPhone sizes (and iPad if `supportsTablet` is true).
- Privacy nutrition label: email, name, coarse location, user content; linked to the user; not used for tracking.
- Age rating questionnaire.
- Privacy policy URL and support URL from Task 5.

### Task 12. Review and release

- Create a demo account for App Review and put its credentials in the review notes. Mention the placeholder-data status if Task 1 took the beta path.
- `eas build --platform ios --profile production`, then `eas submit --platform ios`.
- Upload to TestFlight first and test the production build.
- Submit for review. Respond to any rejection with a fix, not an argument.
- If D1 includes Android: Google Play developer account, `eas build --platform android`, Play Console listing, data safety form.

## Final checks before submitting

- `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run test:db` all pass.
- README Deployment section updated to match what was actually run, and the "Not yet exercised" note removed.
- No secrets in git. `.env` is already gitignored.
