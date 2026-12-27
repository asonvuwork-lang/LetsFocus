# ☕ LetsFocus


LetsFocus is a beautifully crafted, coffee-shop themed productivity app that helps you set goals, run focus sessions, track your progress, and level up as a barista the more you work. No accounts needed, no distractions — just you, your goals, and a warm cup of something.

---

## ✨ Features

### 🧪 Drink Workshop
- Replaces Music Setup; ambient sounds remain available in the timer.
- Collect 8 unique shop or code drinks to earn Creative Barista and unlock the workshop (the 7 free starter drinks do not count).
- Design a recipe with a cup, base, flavor, cream, topping, and name; save up to 40 recipes locally.
- Mix drink and swirl colors with the hue wheel, full color pickers, or four coordinated palettes. Choose silky marbling, rising bubbles, pearl shimmer, or a smooth blend, with gentle/lively/still movement. Reduced-motion preferences are respected.
- Edit recipes and keep favorites in My Collection → My recipes / Favorites.
- Brew a recipe through a focus session. Saved sessions and completed shelf drinks retain their recipe even if the original is later edited or deleted.
- Collection cards show rarity without changing existing shop prices, odds, or mastery.
- Recipes are included in local backup/import; this feature requires no active Supabase connection.


### 🎯 Goal Management
- Add goals and sub-goals with a simple input
- Assign **categories** with custom colors and drink pairings
- Set **deadlines** — overdue goals show urgency color coding
- Mark goals **recurring** (daily or weekly) — they auto-reset and show a "✨ Refreshed today" badge
- **Drag to reorder** goals in the list
- Filter by category, completion status, or deadline
- **Sort** by name, deadline, category, or completion

### 📋 Order Board
- Every goal appears as a **colored sticky note** pinned to a wooden corkboard
- Note color matches the goal's category
- **Drag notes freely** around the board — positions are saved
- Double-click a note to mark it done
- Rank badge visible at the bottom of the board

### 🎯 Goal Templates
- 6 pre-built goal packs: Study Session, Work Day, Fitness Week, Creative Sprint, Personal Development, Morning Routine
- Load any template in one click — skips duplicates automatically

### ⏱ Focus Timer
- **Custom time** or **🍅 Pomodoro mode** (25 min work / 5 min break × 4 cycles)
- Click any digit on the timer to edit it inline — auto-pauses if running
- Keyboard shortcuts: `Space` pause/resume · `R` reset · `Esc` back to goals
- Progress bar with motivational quotes at milestones
- **Ambient sound presets**: ☕ Café · 🌧 Rainy Day · 🌲 Forest · 🎧 Deep Work
- Mix individual sounds with volume sliders
- Pop-out timer window for multi-tasking

### 🥤 Drink Progress Cup
- A drink is prepared through distinct brewing stages as your session progresses
- Drink type matches your goal's category (Study → 🍵 Matcha, Work → ☕ Coffee, etc.)
- 35 built-in drinks: seven free starters, 27 shop drinks, and a birthday cake; available equipment governs higher craft tiers.
- Swap drink anytime with the ⟳ button
- At 100% — a finished drink with rarity-specific reveal and a quiet café counter.

### 🏅 XP & Barista Ranking
- Earn XP for every minute focused, goal completed, and session finished
- **10 barista ranks**: Café Newcomer → Kitchen Helper → Milk Frother → Junior Barista → Latte Artist → Senior Barista → Head Barista → Café Manager → Master Roaster → Legend of the Brew
- Level-up animation: screen dims, spotlight fades in, badge flips 3D to your new rank, coffee beans rain down
- Daily XP cap of 150 base XP (bonus XP from streaks and deadlines bypass the cap)
- **Overdue streak** — consecutive overdue goals reduce XP gains (-5 to -35 XP per goal)
- **Redemption bonus** — completing a late goal still earns 50% XP

### 🏆 Achievements (30 total)
Achievements across 6 categories, each with a progress bar and XP reward:

| Category | Examples |
|----------|---------|
| 🔥 Streak | Warm Up (3 days), On Fire (7 days), Legendary (30 days) |
| 🎯 Goals | Goal Getter (10), Overachiever (25), Century (50), Legend (100) |
| ⏱ Focus Time | Deep Focus (1h), Marathon (5h), Iron Will (10h), Barista Life (25h) |
| 🍅 Pomodoro | Tomato Timer, Pomodoro Pro (10 cycles), Tomato Farm (50 cycles) |
| 🌞 Time of Day | Early Bird, Night Owl, All Day |
| ⏰ Deadlines | Sharpshooter, Deadline Crusher, Comeback Kid, Redemption Arc |

Unlocking an achievement shows a **Minecraft-style toast** — cream foam panel on the left bleeding into dark coffee parchment on the right.

### 📅 Deadlines Tab
- All goals with deadlines in one view
- Color-coded urgency: 🟢 Safe · 🟡 Soon · 🟠 Urgent · 🔴 Overdue
- Overdue streak pill on each overdue card showing current XP deduction rate
- Click to edit deadline inline

### 📊 Stats Tab
- Total focus time, sessions completed, goals done, day streak
- 7-day bar chart of daily focus time
- XP progress bar from current rank to next
- XP log with Today / Last 7 Days toggle
- Best session record

### 🏷️ Categories Tab
- Create categories with a **custom color picker** and **drink pairing**
- Category color shows on goal cards, filter tags, and bill board notes
- Grid layout with light color-tinted cards for easy identification
- Default categories: Study, Work, Fitness, Creative, Personal, Other

### 🎵 Ambient sounds (timer)
- 10 ambient sounds: Soft Rain, Thunder, Ocean, Forest, Fireplace, Barista, Field Wind, Writing, Keyboard, AC Hum
- Mix multiple sounds with individual volume sliders
- Quick presets save your favourite combinations
- Sounds sync to the pop-out timer window

### 🎉 Session End — Closing Time Animation
When you complete a goal or session, a wooden **OPEN → CLOSED** sign flips with a satisfying 3D swing. A rotating congratulatory quote fades in, followed by a **session notes** field to capture what you accomplished — saved to your local log.

### 🗺️ Guided Tour
- 20-step spotlight tour covers the main tabs and timer controls
- Auto-launches on first visit
- Replay anytime via the **?** button
- Each step shows bullet-point tips for that section

### ⬇ Export / Import
- Export goals, categories, stats, XP, volume settings, collection and workshop recipes, beans, shelf and session notes as a `.json` backup
- Import supported backup data or recover the previous browser copy. Active timers, writer locks and pending operations are not part of ordinary portable backups.
- Accessible via ⚙ in the goals toolbar

---

## 🚀 Getting Started

LetsFocus runs entirely in the browser — no install, no server, no account required.

```
1. Open index.html in any modern browser
2. The guided tour will launch automatically on first visit
3. Add your first goal and click the ☕ coffee cup to start focusing
```
---

## 💾 Data Storage

Study data is stored in **localStorage** in this browser. Optional font and ambient-media resources may need network access; the guest app does not upload study records.

| Key | Contents |
|-----|----------|
| `goals` | All goals, sub-goals, deadlines, recurring settings |
| `letsfocus_categories_v2` | Custom categories with colors and drinks |
| `letsfocus_stats` | Session history, streaks, focus time |
| `letsfocus_xp` | XP total, rank, achievement progress, XP log |
| `letsfocus_volumes` | Ambient sound volume preferences |
| `letsfocus_bill_positions` | Sticky note positions on the order board |
| `letsfocus_daily_quote` | Cached daily quote (refreshed once per day) |
| `letsfocus_tour_done` | Whether the onboarding tour has been seen |
| `letsfocus_shop` | Inventory, recipes, atomic bean wallet and redemption markers |
| `letsfocus_beans` | Legacy balance and compatibility mirror; the wallet is authoritative after migration |
| `letsfocus_session_recovery_v1` | Unfinished local focus session, including its stable identity |
| `letsfocus_pending_completion_v1` | Pending focus/goal accounting transaction; cleared only after all rewards are saved |
| `letsfocus_cloud_recovery` | Previous valid local backup, despite its legacy key name |

---

## ⌨️ Keyboard Shortcuts

These work while the timer page is open:

| Key | Action |
|-----|--------|
| `Space` | Pause / Resume timer |
| `R` | Reset timer |
| `Esc` | Back to goals |
| Click `HH` / `MM` / `SS` | Edit that segment inline |
| `↑` / `↓` (while editing) | Nudge value up or down |
| `Tab` | Move to next time segment |
| `Enter` | Confirm edit |

---

## 🎨 Theme

LetsFocus uses a warm **coffee-shop palette**:

| Role | Color |
|------|-------|
| Primary brown | `#8b6f47` |
| Dark espresso | `#4a3429` |
| Cream | `#f5f1eb` |
| Gold accent | `#d4a574` |
| Background | `#e8dcc8` |

Font stack: **Playfair Display** (headings/display) · **Source Sans Pro** (body)
---

## 📄 License

Post it if you want but don't copy everything. A ☕ credit is always appreciated.

---

*Built with focus, caffeine, and a lot of ☕.*


## Source architecture

See [the feature folder map and development guide](docs/ARCHITECTURE.md) for code ownership, load order, local serving and the complete test command.

See [the first-use acceptance review](docs/FIRST-USER-ACCEPTANCE.md) for the independent guest experience, catalogue coverage and verification limits.

## Drink animation checks

Run `node tests/drinks.cjs` (Node.js 18 or later) to validate drink rendering, SVG references, seeded marbling, animation resets, and Golden Hour equipment tiers. The test also generates `tests/review.html` for interactive playback and `tests/gallery.html` for collection review. These generated pages stay local and are excluded from Git.

Serve this folder locally and open `tests/review.html` to inspect the animations. See [DRINK-IMPROVEMENTS.md](docs/DRINK-IMPROVEMENTS.md) for the drink-by-drink change record.

Run `node tests/timer-drinks.cjs` for timer/drink integration checks, including pause/resume precision, Pomodoro breaks, zero-time edits, and shared pop-out progress. The animation studio now includes Pause/Resume controls.

Run `node tests/drink-tiers.cjs` to generate a controlled three-tier comparison at `tests/tiers.html`. The latest visual decisions are documented in [DRINK-EXPERIENCE-REVIEW.md](docs/DRINK-EXPERIENCE-REVIEW.md).

### Guided tour checks

Run `node tests/tour.cjs` to check card placement at viewport edges and side flipping.
The tour includes 20 steps, including a read-only Session menu preview, tracks scroll and resize, and restores the original tab,
scroll position and keyboard focus when closed. Timer steps preview the existing
interface without starting or resetting a session. Browser checks covered all steps
at 1280×720, 390×844 and 320×568, plus keyboard navigation and exit cleanup.

### Responsive layout

`src/ui/styles-responsive.css` loads after the component styles and defines the shared
phone, tablet and desktop layout. Timer panels use content height so the drink and
sound controls remain reachable; narrow screens stack them and put the drink first.
Dialogs use the dynamic viewport height, and phone navigation wraps to expose all
tabs. Returning from the timer restores the goal page's scroll position.

Browser review covered the seven main tabs at 320, 390, 768, 1024 and 1440 CSS pixels,
the timer at those widths, and narrow-screen shop, templates, category editor and
timer setup. These are browser viewport checks, not physical iOS device tests.

### Custom timer layout
On the timer page, choose **Edit layout** to reorder the timer, drink, current goal,
ambient sounds, and quote. Drag a labelled handle or use its arrow buttons; desktop
and tablet corner handles resize height and snap between half/full width. Arrow keys
also work on move and resize handles. Phones offer Expand/Compact instead of corner
resizing. Panels remain in normal grid flow and cannot cover one another.

Layouts save in this browser separately for phone, tablet, and desktop. **Reset
layout** restores the current screen-size layout. Browser storage restrictions may
limit saving to the current visit. Run `node tests/timer-layout.cjs` for saved-layout
validation checks.


### Focus experience
- Interrupted sessions offer **Return to session** or **Discard session** on reload.
  Returning restores the goal, drink and timer paused; closed-page time is not credited.
  Returning to Goals pauses the session and keeps it available to resume. Saves are local to this browser.
- **Layout** offers Balanced, Drink spotlight and Minimal focus presets per screen size.
  Manual edits show Custom. All five panels remain available in the regular view.
- **Focus mode** temporarily shows just the timer and drink. Exit focus mode restores
  panels and controls without changing the saved arrangement or stopping ambient sounds.
- Completion presents the actual brewed (or partially prepared) drink on a quiet café
  counter, with focused time and beans awarded. The optional five-minute break can be
  paused or resumed without changing the finished session. Continue or Finish whenever
  you are ready; break time earns no focus rewards and Finish does not mark an
  unfinished goal complete. Refresh closes this presentation without restarting the
  already-saved session.
- Focus totals, XP, achievement credits, beans, shelf cups and goal rewards are recorded through a
  pending local completion transaction. If storage fails, retry saving; a success summary is only shown
  after the whole transaction is durable. A reload resumes pending accounting before normal editing.
- Redeem codes ignore case and whitespace. Errors remain inline for correction, including
  unknown, already redeemed, expired (when configured) and storage errors. Existing codes
  have no newly added expiration. Rewards and redemption markers save together.

Experience checks: `node tests/session-recovery.cjs`, `node tests/session-completion.cjs`,
`node tests/focus-mode.cjs`, `node tests/timer-layout.cjs`, and `node tests/shop-codes.cjs`.

### Panel visibility and sizing
Expand view sits next to Pop Out. The Panels menu saves visibility for each screen size;
the timer remains available. Reset layout or a preset restores every panel. Cards pack
into short grid tracks with small gutters, and the drink/recipe/timer text scale within
their panel. Wide cards still require a full-width row.


### Main controls and shelf details
- **Your next focus** remembers a selected goal; Start focus uses the saved timer duration.
- Returning to Goals pauses an unfinished session. Resume session continues it; End saved
  session explicitly discards it after confirmation. Starting a different goal asks first.
- Goal deletion, goal checkbox changes, subgoal changes/deletion and clearing goals offer
  a ten-second Undo. Goal-checkbox rewards commit after the Undo window, and rechecking
  the same goal cannot repeatedly earn rewards. A checked goal carries a durable pending award
  until the Undo window commits, so a quota failure or reload can finish the reward without duplicating it.
  Daily/weekly goals use local calendar days and Sunday-start weeks. A restored old-cycle timer
  earns focus but cannot complete a newer recurring goal.
- Click or keyboard-activate a shelf cup in Stats or the timer to see studied duration,
  goal, category and completion date. Older cups without goal metadata say so.
- Deadlines offers counts and filters for overdue, today, the next seven days and later,
  plus goal/category search and a direct Focus action. Main-page reminders can be snoozed
  for an hour or dismissed for the local calendar day without changing the deadline.
- Shared confirmation/prompt dialogs support Enter, Escape and contained keyboard focus.

Validation: `node tests/main-controls.cjs` checks Undo accounting, duplicate reward
protection, local-calendar deadline calculations and saved shelf metadata.

### Account preparation (local-only for now)

The **Local data** button beside Help explains browser-only storage. Live Google sign-in,
cloud saving, and Calendar authorization are intentionally deferred until a new backend
is provisioned. The retired Supabase project is no longer contacted and its browser SDK
is no longer loaded. Existing guest records are preserved and older wallets are read compatibly; use Goal Area → Settings
→ Export for a portable backup. The guest settings also expose recovery of the previous
browser copy. If browser data is damaged or an import was interrupted, a recovery-only screen
protects the original bytes until a valid repair succeeds. Export/import/recover wait for any pending
goal Undo or focus reward to finish. All account/backend sources are retained for a separate future release.

Before activating accounts: configure the new provider and approved redirect URLs;
implement account-isolated storage, explicit guest import, conflict-safe atomic saves,
offline/error states, and database ownership rules; then test two different accounts
and cross-device save/reload. Calendar authorization must remain a separate optional step.

### Study Room preview

Study Room is hidden from the public navigation for launch; its script and stylesheet
are not loaded by `index.html`. The source remains available for future development.
It is a local, in-memory prototype with explicitly labeled sample
people. It supports capacity (2/4/6/8), locking, guest removal, leaving with host
handoff, and simulated connection loss/reconnect. My Timer links to the existing
Focus controls without starting a session. Refresh resets the preview. Invites
explain that no live link exists; the preview sends no room data and changes no
personal goals, study history, or rewards.

Before real multiplayer, enforce membership, capacity, host permissions, invite
expiry/revocation, and removal on the server. Client-side preview controls are not
security enforcement. Accounts, data separation and reliable session sync remain
separate deferred work.

Publication gate: run relevant automated tests and browser checks before publishing;
report any untested behavior or blockers. This preview is covered by
`node tests/room-preview.cjs` plus the existing main controls/session checks.

### Local weekly progress preview

Stats now shows focus time and active days for the current Monday–Sunday week using the existing UTC daily totals. Data stays in this browser. An expandable sample leaderboard uses fictional names and times, separate from personal progress; equal times share a rank. It does not implement accounts, online rankings, or verified session scoring.

Validation: `node tests/leaderboard.cjs` checks week boundaries, future-date exclusion, invalid totals, ties, and duration formatting.

### Shared table prototype

The local room now uses a four-seat table (up to six seats), illustrated drink fills, a highlighted personal seat, daytime/evening lighting, and a personal panel that opens the existing focus controls. Phone layouts place the personal panel below the table. Preview scenarios exercise capacity limits, locked entry, host transfer, removal, leaving, ending, reconnection and sample drink progress. These actions remain in memory and do not save sessions, award rewards, or contact a server. Actual timer mirroring and remote presence are not connected yet.

### Multiple tabs and local data safety

One main LetsFocus tab edits browser data at a time. If another tab holds editing access, close that tab and reload; the timer pop-out remains available as a controller. Supported browsers use an exclusive Web Lock. Contexts without Web Locks use a renewable, advisory localStorage lease and stale-goal checks; use a single main tab there because localStorage cannot guarantee atomic cross-tab locking. Returning to a cached page reloads data before editing. Older app tabs should be closed before importing or restoring a backup.

### Café ambience (v1.1)
- In Session menu (or Full controls), choose Classic café, Rainy afternoon, Morning sunlight, Midnight café or Snowy window. This is a visual-only preference saved independently of Light/Dark/System and pinned panels. Four local SVG background illustrations are static and do not alter sound, timer, reward or gear state.
- Calm view optionally pins Current goal, Ambient sounds, Focus quote, or Drink recipe & recent cups; these preferences also stay separate from Full layouts.
- The completed-drink café counter displays the actual finished or partial artwork and a five-minute optional break, with pause, resume, Continue and Finish controls. Rest never earns focus XP, beans or extra cups.
- The responsive real-text wordmark replaces the fragile external handwriting renderer and stays on one line.

### Today's customer orders
- The compact **Today’s orders** button beside Focus opens an optional order dialog with three different drinks from the starter and owned collection, with short randomized minimum durations (5–7, 8–10, 11–15 minutes). Each requirement earns the same number of bonus beans, in addition to the regular focus reward.
- Brew opens a prepared, paused timer for that drink without making a goal or changing category/default preferences. A regular timed session also qualifies if its completed drink matches and it reaches the minimum focused time; manual goal completion, rest and reset never fulfill orders.
- Stats → Daily order streak shows today’s served count, current and best tracked streak, and total served. Serving all three in one local day extends the streak; a partially complete today keeps yesterday’s streak until midnight.
- The three choices freeze for the local calendar day; the actual timer deadline determines the serving day, even when the tab is throttled. Orders and balance credit commit atomically in the existing wallet and are included in validated backup/import. Each order can be served once.
- Vietnamese Coffee is the existing Cà Phê Sữa Đá recipe (condensed milk and ice); its inventory ID, equipment requirements and artwork are unchanged. Vienna Coffee remains a distinct whipped-cream recipe.

### Pomodoro café break
Each of the four 25-minute work intervals now brews one complete visual cup. The five-minute break holds that cup in front of a selectable static café window, with the existing timer and pause/resume controls. Next work starts a fresh visual cup. Focus time, the completed session reward, shelf cup, and Pomodoro bonus are still accounted once, at the existing final-cycle boundary. A recovered break resumes paused with the finished visual cup.

### Scenic Pomodoro breaks and Café Journal
- Pomodoro keeps its existing four 25-minute work / 5-minute break cycles and session-level accounting. Each work interval prepares a visual cup; during a rest the actual finished recipe sits against a scenic café window. It does not add a separate reward or shelf cup per interval. The final completed-session break also offers a window view.
- Window view offers Auto seasonal, Surprise me, Rainy street, Morning garden, Moonlit city, Snowy forest and Christmas cottage. Auto uses local calendar season, Christmas dates and time of day, not live weather or location. Artwork is original, static, and device-local preference is independent of UI appearance and focus atmosphere.
- Stats → Café Journal opens a weekly Monday–Sunday (UTC) diary with saved focus totals, static miniature cups from shelf records, and goals logged in the latest 200 XP entries. Week navigation is bounded by retained records; no journal-specific reward or storage is introduced.
