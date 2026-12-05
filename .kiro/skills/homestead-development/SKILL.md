---
name: homestead-development
description: Develop Homestead features and changes through a lightweight lifecycle of understand, inspect, plan, implement, review, verify and report. Use when asked to build, add, change or fix a Homestead feature, screen, repository, migration or Edge Function.
---
# Homestead development

The Ponytail rules (`.kiro/steering/ponytail.md`) and `.kiro/steering/product-decisions.md` already apply. Do not restate them here. Where they conflict with an assumption, they win. Text after `/homestead-development` is the request.

## Size the work first

Pick the lightest row that fits and say which one you chose. Move up a row if the inspection shows more impact than you expected.

| Size | Examples | Process |
| --- | --- | --- |
| Small | Copy, style, one component, a local bug | Brief inspection, two or three line plan, implement, targeted verification |
| Feature | New screen, hook, repository method | Phases 1 to 7 below |
| Shared or data | Shared logic, migration, RLS, Edge Function, scheduling | Phases 1 to 7, plus impact analysis of every caller and the database tests |
| Architectural | New layer, library, data flow, change to a product decision | Compare options with trade-offs and get explicit approval before any code |

## 1. Understand

- State the objective and the expected behavior in your own words.
- List ambiguities, missing requirements and edge cases. Ask only about what blocks the work, in as few questions as possible.
- Do not invent product requirements. Mark each item as required or optional, and do only the required ones.

## 2. Inspect

Read the code, not only the specs. The implementation may differ from them.

- Find the phase spec in `.kiro/specs/phase-*/` (`requirements.md`, `design.md`, `tasks.md`) for the area you touch. Read it.
- Read the real source: components, hooks, repositories, types, migrations and the tests that cover them.
- Grep every caller of anything you will change.
- Look for something to reuse before writing something new.
- Note regressions and compatibility risks, including data that already exists.
- Follow the repository pattern. Supabase queries stay in `src/repositories/`, schedule generation stays in the Edge Function, and UI components hold no queries.
- Read `docs/TESTING.md` for the tests that already cover the area.

Read what the change needs and no more. Do not re-read files you already have.

## 3. Plan

Present a plan proportional to the size. Include only the parts that apply:

- Requirements and acceptance criteria.
- Files expected to change.
- Approach and data flow.
- Edge cases and failure handling.
- Testing strategy.
- Risks and trade-offs, and any new complexity with the reason it can't be avoided.

**Approval gate.** Stop after the plan and wait for the user's approval. Skip the wait only when the user has asked you to implement directly. For a planning-only request, change no files.

Spec upkeep: update the existing phase spec and `docs/TESTING.md` when your change alters documented behavior. Write a new spec folder only when the feature is complex enough to need its own requirements and design. Do not write one for a minor change.

## 4. Implement

- Make the smallest complete change, using existing names, structure and formatting.
- Cover loading, success, error and empty states where the change has them. Consider accessibility (roles, labels, state) and touch behavior on a phone.
- Add or update tests for meaningful behavior, including the callers and fixtures your change breaks.
- Do not change dependencies without explaining why and getting approval.
- Do not touch unrelated code or change a product decision silently. If the work needs one changed, stop and ask.
- Database safety: never run `supabase db reset` or `supabase stop --no-backup`, or any command that deletes data, unless the user authorizes that exact command. Add a new migration. Do not edit an applied one.

## 5. Review

Before verifying, read the full `git diff` and check:

- Every acceptance criterion is met by the code.
- No unrelated edits, dead code, duplicated logic, leftover debugging or accidental config changes.
- Error handling and edge cases are present.
- The tests assert the requirement, not just the implementation.
- Which regressions remain possible.

Report unrelated problems you notice and leave them alone.

## 6. Verify

Run `/homestead-verification` for the change. It chooses and runs the tests, so do not list or run them here. Pass it the change, the phase and any known risk. Run each check once, and do not repeat what it already ran.

Never say a test, manual UI check or end-to-end flow passed unless it ran. If the verification marks something **not available** or **skipped**, carry that through to the report unchanged.

If the user declines verification or asks to skip it:

- Do not invoke the verification skill.
- Mark verification as **skipped** in the report.
- Do not describe the implementation as fully verified.
- Explain the risks of proceeding without it.
- Give the exact invocation to run later, for example `/homestead-verification <phase or change>`.

## 7. Report

Keep it short. Cover:

1. What was implemented.
2. Requirements satisfied.
3. Files changed.
4. Tests executed and their results.
5. Verification results, as reported by `/homestead-verification`.
6. Manual checks for the user to perform.
7. Known limitations and remaining risks.
8. Decisions that need the user's input.

Keep finished work apart from recommendations and later improvements. End with the Ponytail closing line.
