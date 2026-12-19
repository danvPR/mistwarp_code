# Plan: Fix Extensions Marketplace source loading — CORS failure from catbox.moe

## Goal
Extensions installed from the Extensions Store should load in the VM without a CORS error. Currently loading via catbox.moe URL fails because catbox.moe doesn't send `Access-Control-Allow-Origin` for the turboshare origin.

## Root Cause
- `handleItemSelect` (`extension-library.jsx:293-299`) resolves `/api/extensions/marketplace/source/<hash>` → gets catbox.moe URL string, then passes that catbox.moe URL to `loadExtensionURL()`.
- `loadExtensionURL` does a cross-origin `fetch` to catbox.moe from `editor.turboshare.org.uk`; catbox.moe returns no CORS `Allow-Origin` header → browser blocks it → "The extension could not be loaded."
- Copying the script text directly works because there's no cross-origin fetch — the text is just evaluated inline.

## Fix (implementation-ready)
**File:** `scratch-gui/src/containers/extension-library.jsx`, `handleItemSelect` (line 293-308).

Do **not** resolve to the catbox.moe URL. Pass the proxy URL (`/api/extensions/marketplace/source/<hash>`) directly to `loadExtensionURL`. The proxy (`worker.js:4772-4791`) returns the JS source as `text/plain` with turboshare's CORS headers (`Access-Control-Allow-Origin`), so the browser allows the fetch.

Replace the resolve-then-load block:
```js
const url = item.extensionURL ? item.extensionURL : extensionId;
let loadUrl = url;
if (url && url.includes('/api/extensions/marketplace/source/')) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Could not resolve extension source (${res.status})`);
    loadUrl = (await res.text()).trim();
}
```
with simply:
```js
const url = item.extensionURL ? item.extensionURL : extensionId;
```
Then `loadExtensionURL(url)` uses the proxy URL directly — no cross-origin catbox fetch.

## Backend (already done, verify)
- `worker.js:4779`: GET source endpoint no longer validates with `telegramFileId(row.sourceFileId)` — changed to `!row.sourceFileId`, since sourceFileId is now a catbox URL, not a Telegram file ID. Verified.
- `worker.js:4784`: Returns `row.sourceFileId` as `text/plain; charset=utf-8` with CORS headers (`headers` spread includes `Access-Control-Allow-Origin`). Verified.

## Validation
- Lint: `npx eslint src/containers/extension-library.jsx` (scratch-gui).
- Tests: `npx jest test/unit/containers/extension-library-workflows.test.jsx`.
- Functional: Submit an extension, approve it, then click it in the gallery → VM should load the extension without CORS error. Compare with copy-paste-as-text (already works) — both paths should now work identically.

## Open question / infra note
- Source files are stored on catbox.moe (no auth needed for GET). If catbox becomes unreliable, consider storing source via Telegram like covers do. Out of scope for this fix.
