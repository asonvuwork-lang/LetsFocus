# Launch check — 2026-10-22

## Changes
- Removed Study Room navigation, mount, script and stylesheet from the public page. Preserved prototype source and tests.
- Adjusted desktop navigation to seven columns and updated its stylesheet cache version.

## Verified
- All 25 existing Node test suites pass, including session recovery/completion, workshop unlock and brewing, import/cloud validation, auth/privacy, rendering security, timer layouts and tour behavior.
- Live GitHub Pages loaded the previous public UI without captured console errors. It still includes Study Room until this change is published.
- Isolated local browser origin: fresh tour, goal creation, Focus entry, timer start/pause, refresh recovery and return to a paused timer.
- Workshop correctly shows 0/8 discoveries and explains its unlock requirement for a new user.
- Account dialog explains browser-local data, explicit cloud copies and unavailable Calendar/live rooms.
- All seven public tabs checked at 375, 768 and 1440 pixel viewport widths: no document horizontal overflow. No captured console errors during these interactions.

## Remaining verification before a broad launch
- Real Google OAuth and cloud operations with an active backend and dedicated test accounts; database isolation was not exercised against the deployed service in this check.
- Physical iPhone/iPad Safari, audio autoplay and sustained animation performance. Viewport checks are not hardware testing.
- A complete manual reward/unlock journey and simultaneous independent browser-tab editing. Existing automated coverage does not replace these end-to-end checks.
- Manual backup download/import round trip and closed-tab recovery; refresh recovery was directly verified here.

This is a scoped regression check, not a guarantee of complete security or launch readiness. At the time of the browser checks, these changes had not been published.

## Pre-push verification — 2026-11-27
- Re-ran all 25 Node test suites successfully and checked the diff for whitespace errors.
- Browser findings above are from October 22; they were not repeated on November 27.


## Guest v1 release-candidate verification — 2026-12-24
- The retired account SDK and Study Room are not loaded by the public entry point. Existing backend and room source remains deferred.
- Local regression coverage includes guest backup corruption, incomplete rollback and recovery, atomic shop wallet transactions, keyboard and modal behavior, responsive board positioning, writer handoff and stale-tab checks, and interrupted timer/manual goal accounting.
- Completion tests inject failures at each storage stage, reload, and verify once-only totals, XP, achievement credits, bean balance, shelf cup and goal rewards. Local-day and recurring-cycle migration tests cover midnight and year rollover.
- All 34 Node test suites passed on the integrated candidate, including stale shop offers and authoritative redemption-marker backup tests. New tests are deterministic Node/VM fixtures and local source checks. They do not substitute for an interactive browser audit or physical device testing.
- Interactive browser verification of this candidate remained blocked in the review environment (browser runtime unavailable; permitted installer download failed). Before public launch, test real desktop and mobile browsers, keyboard/focus behavior, pop-out sync, actual audio playback, storage pressure and backup import/export end to end.
- Remaining nonblocking achievement-definition polish: All Day resets its local-morning/evening flags on the stored UTC session-day boundary, and Perfect Week tracks distinct recorded goal days rather than strictly consecutive local-calendar days. Existing rewards are retained; this review does not claim those definitions are fully redesigned.
- No cloud account operations were tested or enabled. This candidate remains a local review branch; nothing was published.
