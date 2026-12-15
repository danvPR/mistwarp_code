# TurboShare Upload: Single Button + Sized Popup

## Goal
In `scratch-gui`, the navigation bar shows two "Upload to TurboShare" buttons in the
editor-only build (`MW_COMMUNITY=false`). Keep only the one next to **View project page**,
and change the upload click from opening a full new tab (`_blank` → redirect feel) to a
**sized popup window**.

## Decisions (confirmed with user)
- **Popup style:** sized `window.open(url, name, 'width,height,...')` popup, centered.
  Keep the existing `postMessage` handshake (`DANV_WORKSHOP_READY` → `DANV_IMPORT_PROJECT`).
  No iframe (avoids X-Frame-Options/CSP risk).
- **Duplicate button:** keep the save-status indicator in `TWSaveStatus`, but **remove its
  upload action** in the editor-only build. Community build path is unchanged.
- The remaining upload entry is the nav button `upload-to-turboshare`
  (`menu-bar.jsx:2584`, next to `back-to-project-page`). The fork upload button
  (`upload-fork-to-turboshare`, `menu-bar.jsx:2604`) also routes through the same handler/lib
  and therefore inherits the popup behavior automatically.

## Current behavior (for reference)
- `src/lib/mw/upload-to-workshop.js:17` → `window.open(WORKSHOP_UPLOAD_URL, '_blank')`
  (this is the "redirect" the user wants gone).
- `src/components/menu-bar/tw-save-status.jsx:249-267` `onSaveClick` else-branch calls
  `uploadProjectToWorkshop` when `!communityEnabled`; label = `mw.saveStatus.downloadLabel`
  ("Upload to TurboShare") at `tw-save-status.jsx:96`.
- Nav upload button: `menu-bar.jsx:2584-2600` → `handleClickUploadProject`
  (`menu-bar.jsx:1692`) → `uploadProjectToWorkshop`.

## Tasks (ordered)

1. **`src/lib/mw/upload-to-workshop.js`** — open a sized, centered popup instead of a tab.
   - Replace line 17 `window.open(WORKSHOP_UPLOAD_URL, '_blank')` with a named, sized popup:
     - `const POPUP_W = 1100; const POPUP_H = 720;`
     - compute `left/top` from `window.screen.availWidth/availHeight` (centered).
     - `const features = 'popup=1,width=..,height=..,left=..,top=..,resizable=yes,scrollbars=yes';`
     - `const workshopTab = window.open(WORKSHOP_UPLOAD_URL, 'mw-turboshare-upload', features);`
   - Do **not** add `noopener` (the popup must keep `window.opener` so it can postMessage back).
   - Keep the rest unchanged (snapshot, `saveProjectSb3`, `project.json`, `messageListener`,
     `postMessage(payload, '*', [sb3Buffer])`). Update the stale "Mo tab truoc" comment.

2. **`src/components/menu-bar/tw-save-status.jsx`** — editor-only: status only, no upload.
   - Remove the `else` (upload) branch in `onSaveClick` (`tw-save-status.jsx:260-266`) and the
     now-unused `import uploadProjectToWorkshop` (line 18).
   - Remove the `uploading`/`setUploading` state usage tied to upload (lines 184, 263-265);
     pass `uploading: false` into `getSaveStatus(...)` (line 268). Keep `operationActive`.
   - In `render` (lines 298-336): when `!communityEnabled`, return a **non-interactive**
     status indicator (status dot + `statusText` only, no `<button>`, no `onClick`, no upload
     label). When `communityEnabled`, keep the existing `<button>` + `openMistWarpShareWindow`
     path exactly as-is.
   - Keep `getSaveStatus`, `hideSaveStatus`, fork-access logic, and all community behavior.

3. **`src/components/menu-bar/menu-bar.jsx`** — no structural change required. Confirm the nav
   `upload-to-turboshare` button (line 2584) and fork button (line 2604) remain the only upload
   entries and now use the sized popup via the shared lib.

4. **i18n** — after removing `downloadLabel` / `uploadWorkshopDetail` usage, run
   `pnpm i18n:editor:extract` to regenerate
   `src/lib/tw-translations/default-messages.json` (the `--check` compares this file to code).

5. **Tests**
   - `test/unit/util/upload-to-workshop.test.js:37` — update the `window.open` assertion to the
     new `(url, 'mw-turboshare-upload', expect.stringContaining('width='))` signature. Keep the
     popup-blocked (line 60) and packaging-failure (line 73) tests.
   - `test/unit/components/tw-save-status-workshop-upload.test.jsx` — rewrite for editor-only
     status-only rendering: assert **no** `<button>` and `uploadProjectToWorkshop` **not**
     called; drop the "uploads"/"in-flight" cases. Keep the fork hide cases (still expect 0
     buttons) with updated rationale.
   - `test/unit/components/tw-save-status-workflows.test.jsx` — community path (`enabled=true`),
     expected to stay green; run to confirm.

## Risks / notes
- Popup blockers: the popup is opened synchronously at the start of `uploadProjectToWorkshop`
  (before any `await`) from the click gesture, so it is allowed; the existing
  "allow pop-ups" alert path is preserved.
- `window.open` with `features` is treated as a popup (not a tab) — this is the intended change.
- No iframe is used, so TurboShare `X-Frame-Options`/CSP cannot block it.

## Validation
- `pnpm lint`
- `pnpm i18n:editor:check`
- `pnpm test:unit` (or targeted: `jest test/unit/util/upload-to-workshop.test.js
  test/unit/components/tw-save-status-workshop-upload.test.jsx
  test/unit/components/tw-save-status-workflows.test.jsx`)
- Manual (editor-only build, `pnpm build:editor`): nav shows a single "Upload to TurboShare"
  next to "View project page"; clicking it opens a centered sized popup that receives the
  project; the account-group area shows save status text (Unsaved/Saved) with no upload action.