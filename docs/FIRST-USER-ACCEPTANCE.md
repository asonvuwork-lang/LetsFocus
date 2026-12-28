# First-use acceptance review — 2026-12-27

This was an independent simulated first-time student review, not prior design-review feedback or a claim about a paid human participant. The reviewer received only a clean local guest URL and decided their own acceptance criteria before opening the app. The public release was not changed during testing.

## Acceptance criteria set before testing

- Understand and start a focused session in about two minutes without instructions.
- Finish a short session and receive a clear, reliable outcome.
- Feel calm and in control while studying, with a practical reason to come back tomorrow rather than just novelty.

The initial review appreciated the staged drinks, scenic breaks, deadline and goal tools, and café journal. The reviewer would return only conditionally because the first-session flow required a goal, duration/drink controls were unclear, the mandatory-feeling tour was long, short sessions displayed as zero minutes, rewards were unexplained, and purchased/rolled items could look available after acquisition.

## Findings and corrections

| Finding | Correction |
| --- | --- |
| First visit opened a 20-step tour; no-goal timer was hard to find | Optional welcome and tour; goal-free entry in Focus; cup and goal-specific flow share setup with explicit duration and drink. The owner later consolidated the standalone Quick focus button into the existing Focus view. |
| Setup and timer actions behaved differently; editing digits was unclear | Configure first, Open timer, Start when ready; native numeric edit dialog preserving actual elapsed focus and recovery. |
| Short sessions looked like no work and first-day rewards were unclear | Seconds shown in Stats; receipt explains focus, daily bonus, achievements, and applicable extra rewards. No reward amounts changed. |
| Mystery reward's same-day offer looked purchasable | Authoritative owned-state refresh without destroying mystery reveal or changing economy. |
| Final subgoal checks could miss rewards; partial timer checklists could be lost | Durable exactly-once goal award and partial progress through the existing completion journal, with Undo/recovery coverage. |
| Popup could run while detached | Authoritative acknowledged main-timer protocol, detached controls disabled. |
| Categories could select unearned drinks; rename could orphan associations | Locked choice UI and runtime ownership guard, durable category rename, duplicate prevention and persistent intentional empty category list. |
| Some existing visuals lacked physical or recipe identity | Yellow lemonade; ice blends into smoothie purée rather than serving as whole cubes; restrained caramel Boba wall trails; soft Matcha Latte gradients; five localized ingredient-led rare effects. All tiers retained. |
| Setup subtitle had poor light-mode contrast and empty-state copy contradicted goal-free setup | Theme-aware text/background contrast and clear goal-free copy. |

## Browser and regression scope

- The independent reviewer sampled initial, middle and terminal stages and completed a real 15-second House session for every one of the 35 built-in drinks. All completed with a reward in the synthetic unlocked sampler. This is practical browser coverage, not inspection of every individual frame.
- Browser guest workflows included creating and organizing goals and subgoals; color/category, priority/deadline, board completion and Undo; shop purchase and mystery roll, invalid code; stats/shelf/journal/achievements, reload persistence, completed session and scenic break. A separate QA reviewer exercised real Chrome export/import of a synthetic backup, actual popout Start/Pause/Reset/disconnected states, and second-tab editing protection and writer handoff. No real personal data was used.
- Revised first-use browser flow verified a goal-free short timer, native time edit, saved-session cancellation and recovery, correct drink preparation, precise seconds, and a clear first-session reward breakdown. Five representative responsive browser viewport sizes (320×568, 390×844, 768×1024, 844×390 and 1280×720) visually checked; landscape may require vertical scrolling.
- The automated suite includes all 35 live recipes, 93 earned House/Signature/Mastercraft tier variants, all 584 stage midpoints and timeline/gear/lifecycle coverage, as well as the accounting, storage failure/replay, security and UI regression tests. Physical Safari/iPhone/iPad, audible output of background sounds, and cross-device account/cloud rooms are not claimed by this local guest review.

The fresh upload chooser required browser approval for a synthetic wallpaper file. That optional UI upload step was canceled; photo-processing/format/cache regression suites still run. This does not mean the production app has a browser-upload approval requirement.

## Acceptance result

**Accepted for desktop guest study use.** The independent first-time reviewer said, “I would use LetsFocus again tomorrow,” and judged all four original criteria met. They found no remaining concrete blocker to regular desktop use. They rechecked the corrected short timer and reward receipt; persisted goals, dark theme and shop ownership; the controlled 33-bean mystery roll (Americano offer immediately became owned, with reveal preserved); a custom Workshop recipe from creation and brew through edit and deletion (historical cup retained); original/clear/tint/ink/solid photo presentation modes; and representative premium brewing. The final Mastercraft Brown Sugar Boba finished a 30-second session with recognizable caramel coating and natural pearl and ice placement.

- Exact runtime candidate `46ba0789bd3bbe75cb4ce317f9dfa9151bf68325`: **78/78** top-level Node regression suites passed. The final Chrome samples of 30-second Mastercraft Boba and Aurora observed 57.8 and 55.2 browser frames/s respectively, with about 53 visible updates/s in the first 12 seconds. This instrumentation is not a physical-device FPS guarantee.
- The desktop reviewer had no remaining major blockers. Their remaining nonblocking subjective preferences included flatter Aurora bands, stylized custom-cup art and board title truncation (full title is accessible on click).
- The reviewer sampled every baseline House recipe and representative final premium/revised drinks; the regression matrix verifies all 93 valid recipe/gear variants. We have not claimed that an independent person watched every frame or that every advanced recipe/tier was fully manually brewed again after the changes.
- The reviewer tested audio controls and presets, but did not hear or assess audio fidelity. Dedicated Chrome viewport checks are not physical mobile/Safari certification. Native custom photo upload was not completed due to browser approval being required for the synthetic file; automated photo tests passed.

Nothing was pushed to GitHub. Publication remains subject to the project owner's review and approval.
