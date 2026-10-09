# Private cloud saves

The first milestone is an explicit cloud backup and restore. It is not background synchronization. Existing study tables are untouched.

The Account dialog offers Check cloud save, Save this browser to cloud, Restore cloud save, and Recover previous browser copy. Included: goals, categories, stats, XP, shelf, shop, beans, notes, and volumes. Authentication tokens, active timers and panel layout are excluded. No data is uploaded on sign-in.

The migration adds one row per account in cloud_saves. Anonymous access is denied. Authenticated reads require matching auth.uid(). Writes use save_private_cloud, which derives the owner from auth.uid() and rejects a stale expected revision. Direct client writes are not granted. Payloads have a database size limit, strict envelope/allowed-key/value-type checks, deeper client validation, and a five-second per-account save cooldown.

Restoring requires confirmation and stores a local recovery snapshot. Close other app tabs before restoring. The app's browser data remains shared within the browser profile; ordinary sign-out does not remove that data. An optional confirmed “Sign out and clear study data from this browser” action removes app-owned local data and recovery copies, while preserving the cloud copy. Close other LetsFocus tabs and pop-outs first; active or saved sessions must be ended before clearing. Use separate browser profiles on shared computers.

Validation completed: JavaScript syntax, snapshot allowlist, token exclusion, recovery snapshot, rollback on one failed storage write, invalid/missing fields, authentication regression and timer regression. Database and browser verification results are recorded below.

## Database verification completed

Migration applied to ipntjmcqlottizmmhytr. A transaction with two synthetic auth identities verified owner read/write, cross-account read isolation, stale-revision rejection, direct-update denial, and anonymous table/function privilege denial. The transaction rolled back its test identities and saves. The local app signed in through Google and successfully read the authenticated user's empty cloud-save state. The subsequent browser test uploaded the user-authorized study snapshot.

## Browser verification — October 7

Verified the uploaded cloud copy through the signed-in app, restored it successfully, and confirmed both existing goals and the 140-bean balance remained visible. Recovery became available after restore. Cancelling recovery returned to the controls without restoring. No browser console errors were recorded. Native confirmation popups were replaced with in-page Confirm/Cancel controls after the test browser stalled on native dialogs. Cloud saves remain manual; active timers and panel layouts are excluded.
