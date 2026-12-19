# BeaBea Coding Agent - Autonomous Planning & Continuous Execution Plan

## Goal
Transform BeaBea from a reactive chat assistant into an **autonomous coding agent** that can:
1. Accept high-level goals/tasks
2. Plan multi-step execution strategies
3. Execute actions continuously without manual confirmation
4. Self-correct and iterate based on results
5. Report progress and completion status
6. **Use reasoning models (openai-reasoning) with streaming responses**

## Current Architecture Analysis

### Existing Components (Implemented)
| Component | Location | Status |
|-----------|----------|--------|
| Chat UI & rendering | `renderChatTab`, `chatRowHTML` | ✅ Complete |
| Sprite context extraction | `extractSpriteContext`, `getAllSpritesData` | ✅ Complete |
| Action system | `AGENT_ACTIONS` (7 tools) | ✅ Complete |
| AI integration | `sendToAI`, `callPollinations` | ✅ Complete (Pollinations proxy) |
| Mention autocomplete | `setupMentionAutocomplete` | ✅ Complete |
| Settings/History tabs | `renderSettingsTab`, `renderHistoryTab` | ✅ Complete |
| **Task state management** | Lines ~214-225 | ✅ **Implemented** |
| **Plan/Decision parsers** | Lines ~827-874 | ✅ **Implemented** |
| **Autonomous execution engine** | Lines ~876-1120 | ✅ **Implemented** |
| **UI for autonomous mode** | `renderChatTab` extended | ✅ **Implemented** |
| **Task persistence** | localStorage save/load | ✅ **Implemented** |

### Missing Capabilities (To Implement)
- ❌ **Reasoning model support** (model: `openai-reasoning`)
- ❌ **Streaming responses** (stream=true with SSE, enabled by default)
- ❌ **Reasoning display** inline in chat messages
- ❌ Granular list/block manipulation tools

---

## Implementation Plan

### Phase 1: AI Model & Streaming Enhancement (PRIORITY)

#### 1.1 Switch to OpenAI-Compatible Pollinations Endpoint
**File:** `callPollinations()` (lines ~1132-1150)
- Change from `https://text.pollinations.ai/` to `https://gen.pollinations.ai/v1/chat/completions`
- Use OpenAI-compatible request format
- **Streaming enabled by default**: `stream: true` for Server-Sent Events (SSE)
- Add `reasoning_effort` parameter for reasoning models
- **No API key required** (Pollinations free tier)

#### 1.2 Default Model Configuration
**File:** Settings tab (lines ~1834)
- Change default model from `openai` to **`openai-reasoning`**
- Add model to Pollinations provider list:
  - `openai-reasoning` (reasoning model) - **DEFAULT**
  - `openai` (standard GPT)
  - `gpt-4o` / `gpt-4o-mini` (OpenAI models)
  - `deepseek-chat` / `deepseek-reasoner` (DeepSeek)
  - `llama-3.3-70b-versatile` (Groq/Llama)

#### 1.3 Streaming Response Handler
**Modify existing:** `callPollinations(messages, model)` to support streaming
- Use `fetch` with `stream: true` (default)
- Parse SSE chunks in real-time
- Callback-style incremental updates for content + reasoning
- Handle `reasoning_content` delta for streaming reasoning
- Fallback to non-streaming if streaming fails

#### 1.4 Reasoning Display in Chat (INLINE)
- Stream reasoning inline within the chat message bubble
- Show reasoning as it arrives (grey/italic text above main content)
- No separate panel - reasoning appears as part of the message flow
- Final message contains both reasoning (collapsed/expandable) and content

---

### Phase 2: Granular Manipulation Tools (OPTIMIZATION)

#### 2.1 Current AI Code Modification Approach
The AI **does NOT rewrite entire project files**. It uses **targeted Scratch VM APIs** via `AGENT_ACTIONS`:

| Tool | Operation | Scope |
|------|-----------|-------|
| `get_sprite_data` | Read sprite metadata | Read-only |
| `set_variable` | Set single variable value | Targeted write |
| `get_variable` | Read variable value | Read-only |
| `set_list` | Replace entire list contents | Targeted write (full list) |
| `get_list` | Read list contents | Read-only |
| `run_script` | Execute blocks (stub) | Execution |
| `list_sprites` | List all sprites | Read-only |

**Example workflow:**
1. User: "Tạo biến score cho sprite Player và đặt về 0"
2. AI calls `get_sprite_data({sprite_name: "Player"})` → reads structure
3. AI calls `set_variable({sprite_name: "Player", name: "score", value: 0})` → VM updates variable
4. VM emits `variableChange` event → UI updates automatically

#### 2.2 Recommended New Tools (Optimal Approach)

| Enhancement | Benefit |
|-------------|---------|
| **Granular list operations** | Add `list_append`, `list_remove_at`, `list_insert` to avoid full list replacement |
| **Block/script manipulation** | Add `create_block`, `delete_block`, `update_block` for visual programming |
| **Costume/sound management** | Add `add_costume`, `remove_costume`, `set_costume` |
| **Batch operations** | Add `batch_actions` for atomic multi-step changes |
| **Diff preview** | Show before/after preview before confirming destructive actions |

**Recommended New Tools:**
```javascript
// Granular list operations
list_append: { sprite_name, name, value }        // Add item to end
list_remove_at: { sprite_name, name, index }     // Remove at index
list_insert: { sprite_name, name, index, value } // Insert at index

// Block/script manipulation  
create_block: { sprite_name, blockSpec }         // Add new block
delete_block: { sprite_name, blockId }           // Remove block
update_block: { sprite_name, blockId, changes }  // Modify block

// Costume/sound
add_costume: { sprite_name, costumeData }        // Add costume
set_costume: { sprite_name, costumeName }        // Switch costume

// Batch/transaction
batch_actions: { actions: [...] }                // Atomic multi-action
```

---

## Data Flow Diagram

```
User Goal
    │
    ▼
[Planning Phase] ──AI (streaming)──▶ Structured Plan (JSON steps)
    │                        │
    │                        ▼
    │                 [Store in currentTask.plan]
    │                        │
    ▼                        ▼
[Execution Loop] ◀─── [Step Result] ◀─── [Execute Action]
    │                        │
    │                        ▼
    │                 [AI Observation] ──AI──▶ [Decision: continue/replan/finish]
    │                        │
    ├────── continue ───────┤
    │                        │
    ├────── replan ────────►│ (back to Planning Phase)
    │                        │
    └────── finish ────────► [Task Complete UI]
```

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Infinite loops | `maxAutoSteps` limit (default 10), user can stop anytime |
| Destructive actions | Require confirmation for `set_variable`, `set_list` in auto mode (configurable) |
| API rate limits | Existing retry logic + exponential backoff |
| Context overflow | History summarization, sliding window |
| State corruption | Action validation, VM event emission |
| Streaming failures | Fallback to non-streaming, buffer chunks |

---

## Validation Checklist

### Phase 1 - Core Loop (✅ IMPLEMENTED)
- [x] Task state variables initialized
- [x] Plan parsing from AI response works
- [x] System prompt includes planning instructions
- [x] `runAutonomousLoop()` starts planning → execution
- [x] `executeNextStep()` runs single step, updates UI
- [x] Observation feedback loop works
- [x] Task completes/fails gracefully
- [x] AI generates valid JSON plans
- [x] Decision parsing works (continue/replan/finish)
- [x] Re-planning on unexpected results
- [x] Auto-mode toggle visible
- [x] Task progress displayed
- [x] Step-by-step controls work
- [x] Status indicators accurate
- [x] Error recovery functional
- [x] Task persistence works

### Phase 2 - AI Model & Streaming (TODO)
- [ ] Pollinations endpoint switched to OpenAI-compatible (`gen.pollinations.ai/v1`)
- [ ] Default model is `openai-reasoning`
- [ ] Streaming works with real-time UI updates (enabled by default)
- [ ] Reasoning content displays inline in chat messages
- [ ] Fallback to non-streaming on error

### Phase 3 - Granular Tools (TODO)
- [ ] `list_append`, `list_remove_at`, `list_insert`
- [ ] `create_block`, `delete_block`, `update_block`
- [ ] `add_costume`, `set_costume`
- [ ] `batch_actions`

---

## Implementation Order

1. **Switch AI endpoint** to OpenAI-compatible Pollinations (`gen.pollinations.ai/v1/chat/completions`)
2. **Update default model** to `openai-reasoning`
3. **Add streaming support** in `callPollinations` with SSE parsing (stream: true by default)
4. **Add inline reasoning display** in chat message rendering
5. **Add granular manipulation tools** (list, block, costume) - Phase 2
6. **Test with sample tasks**

---

## Decisions Resolved (from user)

| Decision | Value |
|----------|-------|
| **Default model** | `openai-reasoning` |
| **Streaming** | Enabled by default |
| **Reasoning display** | Inline in chat messages |
| **API key** | Pollinations free tier (no login required) |

## Remaining Open Questions

1. **Granular tools priority**: Which new tools first - list ops (`list_append`, `list_remove_at`), block ops (`create_block`, `delete_block`), or costume ops?
2. **Auto-confirm**: Default to confirming write actions (`set_variable`, `set_list`), or auto-confirm all in autonomous mode?
3. **Reasoning effort**: Should `reasoning_effort` be configurable (low/medium/high) or fixed?

---

## Files to Modify

- `C:\Coding Stuff\mistwarp_code\scratch-gui\TurboWS\Extensions\BeaBeaCodingAgent.js` - Main implementation

## Estimated Scope

- ~200-300 lines of new code (streaming + inline reasoning display)
- Modifications to ~3 existing functions (`callPollinations`, `sendToAI`, `renderChat`/`chatRowHTML`)
- 2-3 new functions (SSE parser, inline reasoning renderer)
- Settings tab: update model list, default model