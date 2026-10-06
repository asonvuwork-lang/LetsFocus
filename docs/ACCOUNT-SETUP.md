# Next step: private accounts

Status: preparation only. The published app remains local; no backend is connected.

## First account milestone

Connect Google sign-in to a new development Supabase project. Keep guest mode working. Initially save only a private profile (account ID and chosen display name); do not upload existing goals, study history, Calendar events, or leaderboard scores automatically.

## Setup inputs

- A new Supabase development project and access to its dashboard.
- Project URL and browser-safe publishable key.
- Google OAuth web client configured in Google Cloud; its client secret belongs in Supabase provider settings, never in website files or GitHub.
- Exact production and local callback URLs. Register the Supabase callback with Google, and the app return URLs in Supabase. Avoid broad production redirect wildcards.

## Access rules

A private profile belongs to the authenticated account ID. Enable row-level security before exposing it. Allow authenticated users to read, insert, update, and delete only their own row. Updates must check both existing ownership and the resulting ownership. Anonymous visitors receive no profile access. Never ship service-role keys or database passwords to the browser.

## User experience

- Continue as guest always remains available.
- Google sign-in requests identity access only; Calendar requires a separate later consent flow.
- Sign-in cancellation returns to the app without changing local progress.
- Signing out clears account UI and account-specific cached data without deleting guest progress.
- Switching accounts cannot display or merge another account's data.
- Offer explicit import/merge choices in a later cloud-save milestone; local study totals are not verified leaderboard scores.

## Release gate

Before enabling sign-in, test with two development accounts and an anonymous client:

1. Guest timer, backup, and saved-session recovery still work.
2. Google sign-in, cancellation, refresh, sign-out, and expired sessions behave correctly.
3. Account A cannot read, change, or delete B's profile, including direct API requests.
4. Forged ownership on insert or update is denied.
5. Account switching leaves no stale profile or personal data visible.
6. Secrets are absent from client assets and commits; redirect destinations are allowlisted.
7. Test phone, tablet, and desktop account dialogs and keyboard navigation.

These checks require a configured development backend. A static code review is not a substitute for exercising database policies and OAuth.

## Later milestones

Private cloud saving → opt-in validated leaderboard → live coffee rooms. Each milestone gets its own tests before publication.

## Official references

- https://supabase.com/docs/guides/auth/social-login/auth-google
- https://supabase.com/docs/guides/auth/redirect-urls
- https://supabase.com/docs/guides/database/postgres/row-level-security

## October 6 implementation status

Google provider is enabled in the existing project. Local website code now uses vendored supabase-js 2.117.2 with PKCE and sessionStorage (tab-lifetime, still accessible to same-origin scripts; static hosting cannot issue HttpOnly session cookies). The only key in the website is the publishable key. Google client secret remains in Supabase. Cloud data synchronization is disabled, including the legacy session-note upload call.

Automated auth and existing regression suites pass. Local account dialog renders correctly. Pending: confirmed GitHub Pages URL, exact Supabase redirect allowlist, and real Google callback/sign-out testing. Do not treat this as a completed end-to-end login test or publish before those steps.

## Verified Google sign-in test

The production Site URL is https://asonvuwork-lang.github.io/LetsFocus/. Exact allowed redirects are that URL and http://127.0.0.1:8765/letsfocus-review/index.html. Settings were verified after dashboard reload. The owner completed Google consent, returned to the local app with the code removed from the URL, and the Account button displayed the signed-in identity. Refresh preserved the session. Sign-out returned the dialog to guest mode. Production deployment and two-account data isolation are not tested; database sync remains disabled.
