## Summary

Closes #

<!-- Briefly describe what changed and why. -->

## Architecture and Constants Checklist (Required)

- [ ] Changes strictly follow the project's **MVVM** architecture (logic/state in ViewModels, data/helpers in Models, presentation only in Views).
- [ ] All UI labels, text, and config values use **centralized constants** (no hardcoded labels inside View components).

## Verification Checklist

- [ ] `npm run lint` passes with 0 errors and 0 warnings.
- [ ] `npx tsc --noEmit` passes.
- [ ] `npx vitest run --coverage` passes with thresholds met (added/updated tests for changed behavior).
- [ ] `npm run build` succeeds.
- [ ] No new dependencies added without prior approval, and no secrets or real user data committed.
