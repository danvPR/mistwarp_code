# Plan: Pre-install "WOW Economy" extension when the MistWarp Editor opens

## Goal
Automatically load/install the "WOW Economy" extension in the scratch-gui (MistWarp) Editor as soon as it opens, so the user does not have to open the Extension Library/Store manually.

## Answer to the user's question
**Yes, it is possible.** scratch-gui already has an addon (`load-extensions`) that auto-loads builtin extensions (`music`, `pen`, `text2speech`, `translate`) right after the project loads. The same mechanism can load a custom/remote extension such as "WOW Economy".

## Key findings (from code)
- `src/addons/addons/load-extensions/userscript.js` — calls `vm.extensionManager.loadExtensionIdSync(ext)` inside `vm.runtime.once("PROJECT_LOADED", ...)`. Registered via `src/addons/addons.js` (`addons` array).
- Builtin extension IDs use `loadExtensionIdSync(id)`. "WOW Economy" is **not** a builtin Scratch extension ID, so it must be loaded by URL with `vm.extensionManager.loadExtensionURL(url)` (see `src/packager/packager/packager.js:1598`, `src/lib/mw/system-clipboard.js:224`).
- Trust/security: `src/lib/trusted-extension.js` treats only these as trusted (silent, no prompt):
  - `https://extensions.turbowarp.org/...`
  - `https://extensions.mistium.com/...`
  - `http://localhost:8000/`, `http://localhost:8601/`
  - same-origin `/static/turboshare-extensions/...`
  Any other origin triggers an extension security prompt that the user must approve — so a fully silent auto-install requires a trusted gallery URL.

## Decisions
1. **Load by URL, not by ID.** Use `loadExtensionURL(WOW_ECONOMY_URL)`. "WOW Economy" is not a builtin ID.
2. **New addon `load-wow-economy`.** Mirror `load-extensions` structure:
   - `src/addons/addons/load-wow-economy/userscript.js`
   - `src/addons/addons/load-wow-economy/_manifest_entry.js`
   - `src/addons/addons/load-wow-economy/_runtime_entry.js`
3. **Register the addon.** Add `'load-wow-economy'` to the `addons` array in `src/addons/addons.js`.
4. **Load timing.** Hook `vm.runtime.once("PROJECT_LOADED", loadExtensions)` (fall back to immediate call if `vm.editingTarget` already exists), same as `load-extensions`.
5. **Silent install requirement.** If the WOW Economy URL is not a trusted gallery URL, the user will see a one-time security prompt. Recommended: host WOW Economy on `extensions.turbowarp.org` or `extensions.mistium.com`, OR accept the prompt.

## Required input (from user)
- The WOW Economy extension URL (`WOW_ECONOMY_URL`). Without it the userscript cannot be written concretely.
- Confirm whether silent install is required (implies trusted gallery URL) or whether a one-time approval prompt is acceptable.

## Affected files
- NEW `src/addons/addons/load-wow-economy/userscript.js`
- NEW `src/addons/addons/load-wow-economy/_manifest_entry.js`
- NEW `src/addons/addons/load-wow-economy/_runtime_entry.js`
- EDIT `src/addons/addons.js` (add `'load-wow-economy'` to `addons`)

## Validation
- `pnpm run lint` (eslint) — no new lint errors.
- `pnpm run test:unit:addons` — addon unit tests pass.
- Manual: open the Editor; WOW Economy blocks appear in the extensions category without opening Extension Library/Store. If URL is untrusted, confirm a security prompt appears once and the extension loads after approval.

## Rollout / migration
- Additive only; no existing behavior changes. Removing the addon from `addons.js` reverts to manual extension install.

## Open question
- Exact `WOW_ECONOMY_URL` (needed to write `userscript.js`). Marked as required input above.
