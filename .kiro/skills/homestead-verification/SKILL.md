---
name: homestead-verification
description: Verify Homestead changes against their requirements and run the right existing tests. Use when asked to verify, check, review or test a change, before a commit or PR, or for a release regression run.
---

# Homestead verification

Verification only. Do not edit application code, tests or config unless the user says so. Do not fix unrelated failures; report them.

## Choosing a mode

Invoke with `/homestead-verification`, or ask in plain words. Text after the command is passed as context, for example `/homestead-verification full regression`. If the user does not name a mode, use **Standard**. Use **Full regression** when the user mentions a release, regression or "everything".

## Before running anything

1. Read `docs/TESTING.md`. It lists the commands, the database test setup and which test files cover each phase. Use it to pick tests. Do not restate it.
2. Find the change (`git status`, `git diff`) and its phase in `.kiro/specs/`. Read that phase's `requirements.md` and `tasks.md`.
3. Read `.kiro/steering/product-decisions.md` when the change touches app behavior, architecture, data access or scheduling.
4. Write down the expected behavior from the requirements before looking at the tests. Then read the tests and check that they assert that behavior. A test written during the implementation can pass while the requirement is unmet. List requirements that no test covers.

## Standard mode

Pick the smallest set that covers the change, using the commands in `docs/TESTING.md`:

| Change | Run |
| --- | --- |
| Small, isolated | Only the targeted test files (`npx jest <path>`), plus `npx tsc --noEmit` and `npm run lint` |
| New feature | Targeted tests, the unit tests for the folders it touches, `npx tsc --noEmit`, `npm run lint` |
| Shared business logic | Full `npm test` |
| Dates or calendar | Also `TZ=Pacific/Auckland npm test` |
| Database, repository, Edge Function, migration | Follow the "Database tests" section of `docs/TESTING.md` (`npm run test:db`, or the integration or security subset) |

## Full regression mode

Run all of these and report each result:

1. `npx tsc --noEmit`
2. `npm run lint`
3. `npx prettier --check .` (not `npm run format`, which rewrites files)
4. `npm test`
5. `TZ=Pacific/Auckland npm test`
6. `npm run test:db`, following `docs/TESTING.md`

Then compare every phase section in `docs/TESTING.md` with the requirements of the specs for the phases affected since the last release, and list the "Manual" items that were not run.

## Database safety

- Never run `supabase db reset` or `supabase stop --no-backup`, or any command that deletes data, unless the user explicitly authorizes that exact command in this conversation.
- Check that Docker, `supabase start` and `supabase functions serve` are running before `npm run test:db`. If they are not, mark the database tests **not available** and say why. Do not start or restart services without asking.
- Do not point the tests at a remote database.

## Honesty rules

- Never say a screen, device or end-to-end flow was tested manually unless you actually ran it. Items marked "Manual" in `docs/TESTING.md` are **not run** by this skill.
- Label every check with exactly one status: **passed**, **failed**, **skipped** (you chose not to run it, with the reason) or **not available** (it cannot run here, with the reason).
- Quote the real command output summary (counts, first failure). Do not infer a result.

## Final report

Use these headings:

1. **Requirements verified**: each requirement checked, and whether code and tests support it.
2. **Tests executed**: command, status, counts.
3. **Tests skipped**: what and why, including **not available** ones.
4. **Potential regressions**: areas the change touches that the executed tests do not cover.
5. **Untested scenarios**: requirements without a test, and manual or end-to-end checks that were not performed.
6. **Remaining risks**: what could still be wrong.

Also check the change against `product-decisions.md` where relevant: 5 active crops, soft delete only, generation key format, repository-only data access, no schedule regeneration.

End with the Ponytail closing line: what you skipped or did not check, and any risk the user must know.
