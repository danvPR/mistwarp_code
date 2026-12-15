# Fix: Backpack not syncing across two Editor tabs

## Problem
When two Editor tabs are open (same origin), the backpack is stored in IndexedDB
(`TW_Backpack`, via `scratch-gui/src/lib/api/local-backpack.js`) and is shared by
both tabs. However, each tab's `Backpack` container
(`scratch-gui/src/containers/backpack.jsx`) loads contents into its **local React
state** (`this.state.contents`) only once on `componentDidMount` via
`getContents()`. When Tab 1 adds/deletes/renames an item, only Tab 1 updates its
state. Tab 2 keeps stale state until a full reload re-runs `getContents()`.

Default host is `_local_` (`render-interface.jsx:366`), so this is the common case.
The same staleness applies to a remote host (server is source of truth).

## Goal
Any backpack mutation (save / delete / rename) in one tab must cause other open
Editor tabs to refresh their backpack contents automatically, without a manual
reload.

## Approach (recommended)
Cross-tab notification via `BroadcastChannel`, with a `focus`/`visibilitychange`
fallback for browsers without `BroadcastChannel`. On any change, other tabs
re-fetch from the source of truth (IndexedDB / server). Only mutations broadcast;
refreshes are read-only and never re-broadcast (BroadcastChannel does not deliver
a message back to the sending context, so no loops).

## Tasks

1. **New module** `scratch-gui/src/lib/backpack/backpack-changes.js`
   - Create a lazily-initialized `BroadcastChannel('backpack-changes')` guarded by
     `typeof BroadcastChannel !== 'undefined'` (mirror the pattern in
     `src/addons/channels.js`).
   - Export `notifyBackpackChange()` (posts a message, no-op if unsupported) and
     `subscribeBackpackChanges(handler)` (returns an unsubscribe fn; no-op if
     unsupported).

2. **Container** `scratch-gui/src/containers/backpack.jsx`
   - Import `notifyBackpackChange`, `subscribeBackpackChanges`.
   - In `componentDidMount`: store `this.unsubscribeBackpackChanges =
     subscribeBackpackChanges(() => this.refreshContents())`. Also add
     `window` listeners for `focus` and `document` `visibilitychange` that call
     `refreshContents()` (fallback + catches missed events). Clean all up in
     `componentWillUnmount`.
   - After a successful mutation, call `notifyBackpackChange()`:
     - `saveDrop` success branch (after `setState`, before/after `showAlert`).
     - `handleDelete` success branch.
     - `handleRenameSubmit` success branch.
   - Add `refreshContents()` method:
     - If a load is in progress (`this.contentsRequest`), set
       `this.pendingRefresh = true` and return; re-run in the load's final
       `.then` when `contentsRequest` clears.
     - Otherwise reset only contents-related state (`contents: []`) and call
       `getContents(this.loadAllContents)` to reload from source while preserving
       `expanded`, `filter`, `searchQuery`, `height`.
   - Initialize `this.pendingRefresh = false` in the constructor.

3. **Tests** `scratch-gui/test/unit/containers/backpack-workflows.test.jsx`
   - Mock `../../../src/lib/backpack/backpack-changes` with `jest.fn()` for
     `notifyBackpackChange` / `subscribeBackpackChanges`.
   - Add cases: a successful save/delete/rename calls `notifyBackpackChange`;
     invoking the subscribed handler triggers `getBackpackContents` again
     (refresh); a refresh while a load is pending is deferred (pendingRefresh).

## Edge cases / decisions
- Originating tab does not receive its own broadcast (no double refresh).
- Rapid successive changes: each triggers a reload; acceptable. Optional simple
  debounce if noisy.
- `getContents()` early-returns when no token/username and host !== `_local_`;
  refresh is a no-op there, which is fine.
- Refresh preserves user's expanded/filter/search state; only contents reload.

## Validation
- `cd "scratch-gui"; pnpm run test:unit -- backpack` (or
  `jest test/unit/containers/backpack-workflows.test.jsx`).
- `pnpm run lint` for touched files.
- Manual: open two Editor tabs, add a block/sprite to backpack in Tab 1, confirm
  it appears in Tab 2 without reload; repeat for delete and rename.

## Out of scope
- Real-time collaboration of the stage/project (separate system).
- Server-side backpack API changes.