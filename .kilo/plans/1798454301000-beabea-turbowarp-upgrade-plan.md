# BeaBea Coding Agent → Stable TurboWarp Coding Agent Upgrade Plan

**Plan file:** `.kilo/plans/1798454301000-beabea-turbowarp-upgrade-plan.md`
**Target file (ONLY file modified):** `scratch-gui/TurboWS/Extensions/BeaBeaCodingAgent.js` (3121 lines)
**Out of scope:** `index.jsx`, build config, any file outside `BeaBeaCodingAgent.js`; Node.js APIs; OS terminal; local file access; headless Chromium; stdio MCP servers.

## Constraints (must hold in final code)

1. Pure browser runtime only. No `require`, `fs`, `path`, `child_process`, `puppeteer`, `stdio`. Allowed: standard browser APIs, `Scratch.vm`, `ScratchBlocks`/`Blockly`, `window.wm`.
2. Preserve all existing working features/UI/constants/symbols: `window.wm`, `BEABEA_AVATAR`, `EXT_ICON_URL`, `TRANSLATIONS`, `draw_costume` (draw_costume handler), `ondevice`, `miniHudEl`, `mentionDropdown`, `multiSpriteDropdown`, `highlightBlocks`, `highlightStage`, `showActionToast`, `agentLogs`, all `PROVIDERS`, all `AGENT_ACTIONS`.
3. No fake mocks or `// TODO` stubs — every feature adapted to TurboWarp's browser environment.

## 1. Current code findings & exact anchors (verified by reading all 3121 lines)

| Area | Anchor | Finding |
|---|---|---|
| Extension gate | l.9-11 | Throws unless `Scratch.extensions.unsandboxed` — keep. |
| Constants/UI | l.16-17 `BEABEA_AVATAR`, `EXT_ICON_URL`; l.19-48 `ICONS` | Preserve all. |
| Localization | l.54-223 `TRANSLATIONS` (vi/en) | Preserve; add keys only where noted. |
| Storage helpers | l.225-244 `safeGet`/`safeSet` | localStorage wrappers, try/catch — reuse. |
| State init | l.249-282 | chatHistory, actionHistory, agentLogs, taskQueue loaded from localStorage. |
| persistChatHistory | l.284-289 | Filters `!isThinking && !streaming` but NOT `hiddenInUI` → **BUG: fix** (and strip image data URLs per fix #5). |
| PROVIDERS | l.333-430 | 11 providers; missing kilogateway & lmstudio. |
| Model state | l.332, l.432-468 | Global `currentModel`, per-provider keys/endpoints/customModels; `getActiveModel` ignores per-provider selection. |
| READ_ONLY_ACTIONS | l.1681-1686 | 4 entries; missing inspect_project_tree, get_runtime_errors, capture_stage_snapshot. |
| extractAction | l.661-668 | Single regex match only; no multi-action support. |
| AGENT_ACTIONS | l.1361-1679 | 19 handlers; `add_blocks_xml` has hardcoded `setTimeout(..., 60)` at l.1439, no XML validation, no field-id auto-population. |
| executeAction | l.1688-1723 | No mode gating. |
| doSend | l.2222-2326 | Executes first `<action>` only; no mode check, no batch, no confirmation card. |
| renderChat | l.2802-2831 | Refreshes chatBox/sendBtn/taskPanel only; does NOT sync status indicator or rebind stop/auto buttons. |
| #saveSettings | l.3091 | **BUG:** just shows a toast; never reads DOM inputs. |
| minimizeToMiniBar | l.2458-2496 | Adds anonymous `document.addEventListener('mousemove'|'mouseup')` — never removed → **leak**. |
| restoreFromMiniBar | l.2498-2508 | Does not remove the listeners. |
| onClose | l.2545-2550 | Does not remove the listeners. |
| callAIProvider | l.2113-2187 | fetch + `res.text()` + `parseAiReply` + `simulateStreaming`; no real SSE. |
| VM APIs (scratch-vm/src verified) | virtual-machine.js:745 | `vm.saveProjectSb3()` → Promise<Blob> |
| | virtual-machine.js:595-608 | `vm.loadProject(input)` accepts string/object/ArrayBuffer |
| | virtual-machine.js:3957 | `runtime.getTargetForStage()` |
| | jg_runtime.js:1329, sharkpool_printing.js:284 | `runtime.renderer.requestSnapshot(callback)` pattern |

## 2. Decisions taken (baked into this plan)

1. **getActiveModel precedence:** `providerCustomModels[pid] || providerModels[pid] || PROVIDERS[pid].models[0]` — a non-empty custom model ID always overrides the dropdown selection.
2. **Batch confirmation card:** rendered as a bot bubble with "Accept All" / "Revise"; Accept All executes actions sequentially with one aggregated `[TOOL_RESULT]`; Revise pre-fills `#chatInput` (existing revise behavior).
3. **Plan "Approve & Run (Switch to Code)":** executes the *already-parsed* plan via new `executePlanSteps()` (no second AI plan request); switches `currentMode` to `'code'`, persists `beabea_mode`, updates `#modeSelect`, then runs steps through the autonomous loop.
4. **MCP transport:** single-endpoint Streamable-HTTP-style `fetch` POST only; `Accept: application/json, text/event-stream`; optional `Authorization: Bearer <token>`; `Mcp-Session-Id` pass-through from initialize response. No stdio, no separate SSE listen endpoint (browser CORS).
5. **SSE streaming:** enabled for `format === 'openai'` providers **except pollinations**; true incremental read via `res.body.getReader()` + `TextDecoder` with line buffer (not `res.text()` first); handle `delta.content` / `delta.reasoning_content`; non-event-stream → fallback `parseAiReply()` + `simulateStreaming()`.
6. **Kilo Gateway auth:** omit `Authorization` header entirely when key empty; `Bearer <key>` only when set (no `Bearer anonymous` → avoids 401).
7. **Checkpoints:** memory only; max 15 entries, max 150 MB total; primary path `vm.saveProjectSb3()` → Blob → arrayBuffer; JSON fallback snapshot of original targets; revert uses `.slice(0)` before `loadProject`.
8. **Error capture ring:** max 100 entries; `console.error` wrapped once (marker guard) plus `window.addEventListener('error'|'unhandledrejection', ...)`; captured errors surface in Logs tab via `addAgentLog`.

## 3. Ordered implementation milestones (run `node --check scratch-gui/TurboWS/Extensions/BeaBeaCodingAgent.js` after each batch)

### Batch A: M1–M2 — Fix existing bugs + new state/helpers

**M1 — Fix existing bugs (no new features)**
1. `minimizeToMiniBar` (l.2458-2496): store the `mousemove`/`mouseup` listener references in module vars (`miniHudMoveListener`, `miniHudUpListener`); remove them in `restoreFromMiniBar` and in `onClose` (l.2545-2550).
2. `renderChat` (l.2802-2831): sync `.bb-status-indicator` (idle/processing/acting classes + text) and `#stopAllBtn`/`#autoModeBtn` (visibility/disabled) vs `isProcessing`/`isAutonomousMode`; re-bind their click handlers after DOM updates.
3. `#saveSettings` (l.3091): read current DOM values from `#apiKeyInput`, `#endpointInput`, `#customModelInput`, `#customNameInput`, `#maxAutoStepsInput`; persist to state + `localStorage` via existing `setProviderKey`/`setProviderEndpoint`/`providerCustomModels`/`maxAutoSteps` save paths; show existing toast on success.
4. `persistChatHistory` (l.284-289): add `!m.hiddenInUI` to the filter **and** strip inline thumbnail data URLs from `capture_stage_snapshot` messages before saving `chatHistory` to `localStorage` (so quota is not exhausted).
5. `add_blocks_xml` (l.1386-1441): replace hardcoded `setTimeout(..., 60)` with a bounded poll (`waitForCodeTab`, max `30 × 50ms` ≈ 1.5s) verifying `Scratch.vm.editingTarget.id === res.target.id` and `sb.getMainWorkspace()` exists; if not on Code tab → error "Open the Code tab first." Add `validateBlocksXml(rawXml, target)` returning `{ valid, errors, warnings, patchedXml }`: `DOMParser` parse, reject `<parsererror>`; walk `<block>` opcodes against `ScratchBlocks.Blocks` (unknown → warning, not hard-fail); auto-populate missing `id` on `<field name="VARIABLE">`/`<field name="LIST">` by name lookup against target variables/lists and Stage variables/lists (warn if unresolvable); return `patchedXml` with filled ids; keep `domToWorkspace` inside `try/catch`.

**M2 — New state, persistence keys, core helpers**
New module vars:
- `providerModels = {}` — pid → selected model id; load from `localStorage 'beabea_provider_models'`.
- `providerDiscoveredModels = {}` — pid → `{models:[{id,isFree}], fetchedAt, error}` runtime cache.
- `mcpServers = []` — load from `localStorage 'beabea_mcp_servers'` at init: `[{id,name,url,token,enabled,tools:[{name,description,inputSchema}]}]`.
- `mcpSessions = {}` — serverId → `Mcp-Session-Id` (runtime only).
- `runtimeErrors = []` — ring buffer, max 100.
- `checkpoints = []` — memory only; `MAX_CHECKPOINTS = 15`, `MAX_CHECKPOINT_BYTES = 150 * 1024 * 1024`.
- `consoleErrorHooked = false` — double-hook guard.

New helpers:
- `startRuntimeErrorCapture()` / `stopRuntimeErrorCapture()`: wrap `console.error` once (marker guard), add **`window.addEventListener('error', ...)`** and **`window.addEventListener('unhandledrejection', ...)`** (never overwrite `window.onerror`), always forward to original `console.error`; cap ring at 100, evict oldest; surface each captured error in the Logs tab via `addAgentLog('error', ...)` so checklist item #12 (errors appear in Logs tab) holds.
- `captureRuntimeError(level, source, summary, details)`.
- `getRuntimeErrors({clear})`, `clearRuntimeErrors()`.
- `extractActions(content)` — global `/<action>([\s\S]*?)<\/action>/g`; returns array of parsed actions (empty if none); `extractAction()` → wrapper returning `extractActions(content)[0]` or null.
- `validateBlocksXml(rawXml, target)` → `{ valid, errors, warnings, patchedXml }` (see M1).
- `waitForCodeTab(targetId)` — bounded poll `30 × 50ms` (≈1.5s) for `editingTarget.id === targetId && getMainWorkspace()`.
- `providerIsStreamable(pid)` — `format === 'openai' && pid !== 'pollinations'`.
- `parseSseEventStream(reader)` — incremental SSE reader using `res.body.getReader()` + `TextDecoder` with a line buffer (handles chunks split across boundaries); emit `contentAccumulated` and `reasoningAccumulated` matching `doSend()`; malformed lines skipped safely; guarantee `onChunk({ done: true })` fires exactly once even if `[DONE]` is omitted.

### Batch B: M3–M4 — Multi-action batch + strict mode enforcement + plan card

**M3 — Multi-action batch in `doSend`**
1. `doSend` (l.2222-2326): after streaming completes, call `extractActions(streamingContent)` instead of `extractAction`.
   - Zero actions → normal finish.
   - One action → existing single path (mode gate, autoConfirm/read-only gate, `hop < maxAutoSteps`).
   - Multiple actions → validate all up front (mode + read-only rules); if `autoConfirmActions` is false and any action is mutating → render batch confirmation card (Accept All / Revise) as bot bubble, bind buttons, await click; on Accept All, execute sequentially honoring `hop < maxAutoSteps`, aggregate into ONE `[TOOL_RESULT]` (`hiddenInUI: true`), then `doSend('', contentEl, hop + 1)`. On Revise → pre-fill input, finish turn.
2. Add `renderBatchConfirmCard(actions, contentEl)` and `bindBatchConfirmButtons(contentEl)`.
3. Mode gate inside `doSend` before execution (see M4); blocked mutating actions produce a `[TOOL_RESULT]` reminder.

**M4 — Strict multi-mode enforcement + plan card**
1. Expand `READ_ONLY_ACTIONS`: `list_sprites, get_sprite_data, get_variable, get_list, inspect_project_tree, get_runtime_errors, capture_stage_snapshot`.
2. `executeAction` (l.1688-1723): before running handler, if `currentMode` is `'ask'` or `'plan'` and action not read-only → `addAgentLog('warn', ...)`, `showActionToast` notice, return `{error: 'Blocked: mutations disabled in <mode> mode'}`. Defense in depth alongside `doSend`.
3. `doSend`: same gate; blocked mutating actions push `[TOOL_RESULT]` reminding the AI mutations are blocked in the current mode.
4. `buildSystemPrompt` (l.749-827): document mode permissions explicitly; list read-only tools; add MCP namespaced tools (`mcp__<serverId>__<toolName>`) and new inspector/test tools with arg schemas; **truncate/summarize MCP tool descriptions and `inputSchema`** (property names + required flags only) to avoid blowing up context windows.
5. Plan mode UI in `chatRowHTML`: when content contains `<plan>[...]</plan>` and `currentMode === 'plan'`, render structured preview card (steps table: tool/args/description) + **"Approve & Run (Switch to Code)"** button; **strip `<plan>...</plan>` and `<decision>...</decision>` raw tags from the rendered markdown text** so they don't leak into the bubble.
6. Button handler: `currentMode = 'code'`; `safeSet('beabea_mode', 'code')`; update `#modeSelect`; new `executePlanSteps(planSteps, contentEl)` guarded against double-execution if `isProcessing || isAutonomousMode`; triggers one auto-checkpoint before its first step; runs steps via `executeNextStep`-like pattern (`maxAutoSteps` cap, no re-planning).

### Batch C: M5 — Providers: Kilo Gateway + LM Studio; SSE; per-provider models; key toggle

1. `PROVIDERS` additions:
   - `kilogateway`: name 'Kilo Gateway', format 'openai', requiresKey false, endpoint `https://ai-gateway.kilo.ai/api/v1/chat/completions`, modelsEndpoint `https://ai-gateway.kilo.ai/api/v1/models`, default static models `['kilo-auto/free','kilo-auto/balanced','kilo-auto/efficient','kilo-auto/frontier','anthropic/claude-sonnet-4.6','openai/gpt-5.4-mini','google/gemini-2.5-flash','deepseek/deepseek-v3.2']`.
   - `lmstudio`: endpoint `http://localhost:1234/v1/chat/completions`, requiresKey false, format 'openai', models `['local-model']`.
2. `callAIProvider`: auth header rule — empty key → omit `Authorization` entirely; set key → `Bearer <key>` (all openai-format providers). True incremental SSE streaming for streamable providers (except pollinations): `Accept: text/event-stream`, `res.body.getReader()` + `TextDecoder` line buffer, feed `delta.content`/`delta.reasoning_content` via `onChunk`; non-event-stream content-type → `parseAiReply` + `simulateStreaming` fallback; `AbortError` → silent return.
3. `getActiveModel(pid)`: **`providerCustomModels[pid] || providerModels[pid] || PROVIDERS[pid].models[0]`**. Init migration: if `providerModels` empty and legacy `beabea_model` set → `providerModels[currentProvider] = beabea_model`, save.
4. `#provSelect`/`#modelSelect` handlers: on provider change populate modelSelect from `providerDiscoveredModels[pid]` or `PROVIDERS[pid].models`; mark current via `providerModels[pid]`; on model change save `providerModels[pid]`.
5. Settings: kilogateway selected → **"Refresh Models"** button: `GET modelsEndpoint`, list IDs, highlight free models (`isFree`/`is_free`/`:free` suffix), cache, fallback to static defaults on CORS/network failure with inline error.
6. Show/Hide toggle button for `#apiKeyInput` (type password ↔ text).
7. Add TRANSLATIONS keys as needed (refreshModels, free badge, key show/hide).

### Batch D: M6 — Runtime inspector & automated test runner tools

1. Install `startRuntimeErrorCapture()` at module init.
2. New `AGENT_ACTIONS`:
   - `inspect_project_tree: {}` → Stage + all original sprites: props, top-level script IDs + previews, variables, lists, costumes, sounds. Read-only.
   - `get_runtime_errors: { clear?: false }` → ring buffer copy; optionally clear. Read-only.
   - `clear_runtime_errors: {}` → mutating/debug.
   - `capture_stage_snapshot: {}` → `Scratch.vm.runtime.renderer.requestSnapshot(cb)` with a **~500ms timeout fallback** to `canvas.toDataURL('image/png')` if the callback never fires; render thumbnail preview inline in chat UI (data URL kept in UI message only, stripped before `persistChatHistory` per fix #5); return compact metadata to AI text history (`width`, `height`, `byteLength`, `note`). Read-only.
   - `test_project: { duration_ms?, watch_sprites[], watch_vars[] }` → clamp `duration_ms` to 200..10000; capture `before` (sprite props + watched values + error count); `vm.greenFlag()`; wait abortably (respect `stopAllAgentWork()` / `abortController`, **clear wait timer on abort**); **`vm.stopAll()` in a `finally` block**; capture `after` + new errors; return compact JSON report. Treat as mutating/debug (blocked in ask/plan, autoConfirm-gated in code/debug).
3. Document all in `buildSystemPrompt()`.

### Batch E: M7 — MCP client (HTTP / Streamable HTTP / SSE over fetch only)

1. Client `mcpFetch(server, method, params, wantSSE)` → `fetch(server.url, {method:'POST', headers: {'Content-Type':'application/json', 'Accept':'application/json, text/event-stream', optional 'Authorization: Bearer '+token, optional 'Mcp-Session-Id': mcpSessions[server.id]}})`; parse plain JSON or SSE `data:`; on `initialize` response store `Mcp-Session-Id` in `mcpSessions`. Support `initialize`, `notifications/initialized` (best-effort), `tools/list`, `tools/call`; explicit CORS/network error messages.
   - Generate `serverId` using only `[a-z0-9-]` (no underscores).
   - Route `mcp__<serverId>__<toolName>` by matching against known `server.id + '__'` prefixes rather than naive `split('__')`.
   - Incrementing numeric `id` on requests (`initialize`, `tools/list`, `tools/call`) with proper `initialize` params (`protocolVersion`, `capabilities: {}`, `clientInfo`); omit `id` on `notifications/initialized`.
2. `executeAction` routing: `action.type` starting with `mcp__` → parse via prefix match, find enabled server, call `tools/call`; non-read-only (blocked in ask/plan, autoConfirm-gated in code/debug).
3. `buildSystemPrompt()`: document `mcp__<serverId>__<toolName>` namespace (with truncated/summarized schemas per fix #6).
4. Settings UI: **"MCP Servers (HTTP/SSE)"** section with note that local stdio MCP servers cannot run directly in the browser (CORS-enabled HTTP/SSE or local proxy only); Add / Delete / Enable toggle / **"Test & Load Tools"** (initialize + tools/list, shows tool count + inline errors) per server; persist to `beabea_mcp_servers`.

### Batch F: M8–M9 — Checkpoints + CSS + final integration

**M8 — Checkpoints / snapshots (undo & revert)**
1. `createCheckpoint(label)`: primary `Scratch.vm.saveProjectSb3()` → `blob.arrayBuffer()`; entry `{id, timestamp, label, mode, spriteNames, sizeBytes, kind:'sb3', sb3Buffer: ArrayBuffer, jsonSnapshot: null}`. Fallback: snapshot original targets (`blocks`, `variables`, `lists`, `x`,`y`,`direction`,`size`,`visible`,`currentCostume`) → `kind:'json'`, `sb3Buffer: null`. Evict oldest while > 15 entries or total bytes > 150 MB.
2. `revertToCheckpoint(id)`: `confirm()`; `vm.stopAll()`; `vm.loadProject(checkpoint.sb3Buffer.slice(0))` + `emitTargetsUpdate()` + `emitWorkspaceUpdate()`, or JSON restore; preserve `beabeaWindow`, `chatHistory`, `agentLogs`, settings; **re-validate `selectedSpriteName` and `selectedSpriteNames` against restored targets**.
3. Auto-checkpoint triggers: once per mutating `doSend()` turn/batch (before first non-read-only action), before manual Accept/Accept All of mutating actions, once before `runAutonomousLoop()` starts. Never for read-only.
4. UI: new **Checkpoints** tab (same tab style): manual **"Create Checkpoint"** button; rows (timestamp/label/mode/kind/size); **Revert** / **Delete** per row; note "in-memory only — cleared on refresh".

**M9 — CSS + final integration**
1. CSS additions: `.bb-plan-card`, `.bb-batch-card`, checkpoint tab rows/buttons, `.bb-snapshot-thumb`, `.bb-key-toggle`, `.bb-mcp-table`, `.bb-free-badge`; reuse existing `.bb-status-indicator` variants.
2. Wire Checkpoints tab into `renderWindowContent` tabs + `activeTab` handling.
3. Re-verify all preserved symbols still present: `window.wm`, `BEABEA_AVATAR`, `EXT_ICON_URL`, `TRANSLATIONS`, `draw_costume` handler, `ondevice`, `miniHudEl`, `mentionDropdown`, `multiSpriteDropdown`, `highlightBlocks`, `highlightStage`, `showActionToast`, `agentLogs`, all `PROVIDERS`, all `AGENT_ACTIONS`.

## 4. Edge cases & failure modes

- **CORS / network:** kilogateway models fetch and MCP fetch may fail → explicit inline errors, static model defaults fallback, retry affordance.
- **Missing Code tab:** `add_blocks_xml` poll fails (~1.5s) → error "Open the Code tab first"; blocks never silently dropped.
- **Bounded poll:** cap `30 × 50ms`; timeout → error, no infinite loop.
- **Malformed XML:** `DOMParser` `<parsererror>` → hard validation error.
- **Unknown opcodes:** warning only; blocks still applied (extensions register opcodes dynamically).
- **Missing field ids:** auto-fill VARIABLE/LIST id from target/Stage by name; warn if unresolvable.
- **Aborted streams:** `AbortError` → silent return (user stop), no error toast; SSE reader released.
- **Detached ArrayBuffer:** checkpoint revert uses `.slice(0)` copy before `loadProject`.
- **Mode bypass attempts:** enforcement in BOTH `doSend` and `executeAction`; plan mode blocks mutations with `[TOOL_RESULT]` feedback.
- **Empty Kilo key:** `Authorization` header omitted entirely (no `Bearer anonymous` → avoids 401).
- **Double console.error wrap:** marker guard prevents re-wrap if `startRuntimeErrorCapture` runs twice.
- **localStorage quota:** all writes in `safeSet`/try-catch; image data URLs stripped before `persistChatHistory`.
- **`hiddenInUI` messages:** excluded from `persistChatHistory` but remain in transient `chatHistory` for turn flow.
- **Non-event-stream streaming response:** clean fallback to `parseAiReply` + `simulateStreaming`.
- **MCP route ambiguity:** prefix-match against `server.id + '__'` (serverId is `[a-z0-9-]` only) prevents misrouting on tool names containing `__`.

## 5. Out of scope (explicitly)

- OS terminal, local file system access, headless Chromium inside the browser extension — impossible without an external local bridge server; not implemented, not mocked.
- stdio-based MCP servers — documented as unsupported in settings UI (CORS-enabled HTTP/SSE or local proxy only).
- Changes outside `BeaBeaCodingAgent.js`.

## 6. End-to-end manual verification checklist

1. Extension loads; studio opens; theme/tabs/minimize/restore/HUD all work.
2. Minimize → drag HUD → restore → close → reopen repeatedly; no ghost dragging / duplicate `mousemove` listeners.
3. Settings save: change API key / endpoint / custom model / max steps, click Save, reload, values persist.
4. Turn with multiple `[TOOL_RESULT]`s: reopen studio; `localStorage` chat history excludes internal tool results **and image data URLs** (no bloat).
5. `add_blocks_xml`: on Costumes/Sounds tab → error "Open the Code tab"; on Code tab → blocks added; malformed XML → clear error; `<field name="VARIABLE">` missing id → auto-filled from existing variables.
6. Batch `doSend`: prompt producing 2 `<action>` blocks with auto-confirm off → confirmation card; Accept All runs both sequentially, one aggregated `[TOOL_RESULT]`; Revise pre-fills input.
7. Mode enforcement: Ask mode + request to create variable → blocked notice + `[TOOL_RESULT]` reminder; Code mode → allowed.
8. Plan mode: request plan → preview card with "Approve & Run (Switch to Code)" (no raw `<plan>`/`<decision>` tags in bubble) → mode flips to Code, steps execute via autonomous loop with one auto-checkpoint before first step.
9. Kilo Gateway: no key → request succeeds with no `Authorization` header; with key → `Bearer` sent; Refresh Models lists gateway models with free badges; LM Studio `local-model` listed.
10. SSE streaming: streamable provider streams tokens incrementally via reader; pollinations falls back to simulated streaming; `onChunk({done:true})` fires even without `[DONE]`.
11. Key toggle: clicking show/hide on `#apiKeyInput` toggles password visibility.
12. Error capture: trigger `console.error` / unhandled rejection from DevTools → appears in Logs tab via `addAgentLog`; ring caps at 100 entries.
13. `capture_stage_snapshot` → thumbnail renders inline (falls back to canvas.toDataURL within 500ms if callback stalls); AI receives compact metadata only.
14. `test_project` → before/after report with new-error delta; wait timer cleared on abort; `vm.stopAll()` in `finally`.
15. MCP: add HTTP server → Test & Load Tools populates tool count → `mcp__<id>__<tool>` executable in Code mode (blocked in Ask); serverId `[a-z0-9-]` only; routing via prefix match.
16. Checkpoints: create → list shows entry; revert restores project (chat/logs/settings preserved; `selectedSpriteName`/`selectedSpriteNames` re-validated); delete removes entry; >15 entries evicts oldest; "in-memory only" note shown.
17. `inspect_project_tree` → returns Stage + all sprites with scripts/vars/lists/costumes/sounds.
18. Syntax: run `node --check scratch-gui/TurboWS/Extensions/BeaBeaCodingAgent.js` after each batch (A–F) passes cleanly.
