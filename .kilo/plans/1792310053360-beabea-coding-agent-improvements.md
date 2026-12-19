# BeaBea Coding Agent - Improvement Plan

## Overview
Transform BeaBeaCodingAgent from a simple chat interface into a true AI Agent for Scratch/TurboWarp with:
- `@sprite` mention autocomplete menu
- Removal of extension-building features (delegated to TurboForge)
- Enhanced agent capabilities: read/write project state, execute actions, multi-step reasoning

---

## Current State Analysis

### What Works
- Window system with tabs (Chat, Sprites, Settings, Export)
- Pollinations API with 15s timeout + 3-retry loop
- Input blocking overlay + pulsing border
- Sprite context extraction (`@sprite_name` parsing)
- Basic markdown rendering
- Theme persistence

### What Needs Improvement
1. **No @ mention autocomplete** - User must type exact sprite name
2. **Extension building feature** - Duplicates TurboForge, should be removed
3. **Passive AI** - Only responds, cannot take actions in the VM
4. **No multi-step reasoning** - Single request/response cycle
5. **Limited sprite interaction** - Read-only context, no modification

---

## Improvement Tasks

### Phase 1: @ Mention Autocomplete Menu
**Goal**: When user types `@`, show dropdown with clickable sprite list

**Implementation**:
- Add `input` event listener on chat input
- Detect `@` at cursor position (or after space)
- Show positioned dropdown with sprite avatars/names
- On selection: insert `@spriteName ` at cursor position
- Filter list as user types after `@`

**Files to modify**:
- `TurboWS/Extensions/BeaBeaCodingAgent.js` - Add autocomplete logic in `renderChatTab()`

**Reference**: TurboWarp's spotlight search (`WorkspaceQuerier.js`) for autocomplete patterns

---

### Phase 2: Remove Extension Building Features
**Goal**: Delegate extension creation to TurboForge

**Removals**:
- Export tab (or repurpose to "Export Chat/Context")
- `buildExtensionCode()` equivalent
- Extension injection logic
- Sample extension template in export tab

**Replacements**:
- Export chat history as JSON/markdown
- Export sprite context snapshot
- "Open in TurboForge" button to handoff to extension builder

---

### Phase 3: Agent Capabilities - Read/Write Project State
**Goal**: AI can actually modify the project, not just chat

**New Tools/Actions for AI**:
| Action | Description |
|--------|-------------|
| `get_sprite_data` | Read blocks, variables, lists, costumes, sounds |
| `set_variable` | Set variable value on sprite/stage |
| `set_list` | Replace list contents |
| `add_block` | Create new block definition (via TurboForge handoff) |
| `modify_block` | Update existing block code/args |
| `delete_block` | Remove block |
| `add_costume` | Add costume from URL/data URI |
| `add_sound` | Add sound from URL/data URI |
| `run_script` | Execute Scratch blocks programmatically |
| `get_stage_info` | Stage size, backdrop, etc. |

**Implementation**:
- Define action schema in system prompt
- AI returns `<action>{...}</action>` tags (like TurboForge)
- Parse and execute actions in extension
- Show action results back to AI for multi-step flows

---

### Phase 4: Multi-Step Reasoning & Planning
**Goal**: AI can plan and execute multi-step tasks

**Features**:
- **Reasoning display**: Show AI's thinking process (like TurboForge's reasoning panel)
- **Tool use loop**: AI calls tool → gets result → decides next step
- **Max iterations**: Limit to 5-10 steps per request
- **Confirmation for destructive actions**: Ask user before delete/modify

**System Prompt Update**:
```
You are BeaBea, an AI agent that can READ and MODIFY Scratch projects.
Available tools: get_sprite_data, set_variable, set_list, run_script, ...
Workflow: PLAN → ACT → OBSERVE → REPEAT
For destructive actions, ask user confirmation first.
```

---

### Phase 5: Enhanced Context & Memory
**Goal**: Better project awareness

**Improvements**:
- Auto-include full project summary in system prompt (condensed)
- Track recent changes in session
- "Scan project" button → injects full context
- Sprite selector in UI (click to add @mention)
- Show current sprite's blocks/variables in side panel (already exists, enhance)

---

### Phase 6: UI/UX Polish
**Goal**: Agent-like experience

**Changes**:
- Rename tabs: "Chat" → "Agent", "Sprites" → "Context"
- Add status indicator: "Idle / Thinking / Acting / Waiting for confirmation"
- Action history panel (show executed actions with results)
- Keyboard shortcuts: `Cmd/Ctrl+K` focus chat, `@` trigger autocomplete
- Streaming responses (if Pollinations supports, or simulate)

---

## Technical Design

### @ Autocomplete Component
```javascript
// In renderChatTab()
function setupMentionAutocomplete(inputEl) {
  let dropdown = null;
  inputEl.addEventListener('input', (e) => {
    const pos = e.target.selectionStart;
    const text = e.target.value.slice(0, pos);
    const match = text.match(/@(\w*)$/);
    if (match) {
      showDropdown(match[1], pos);
    } else {
      hideDropdown();
    }
  });
  // Handle click/keyboard selection
}
```

### Action Execution Framework
```javascript
const AGENT_ACTIONS = {
  get_sprite_data: (args) => extractSpriteContext(args.spriteName),
  set_variable: (args) => { /* VM API */ },
  set_list: (args) => { /* VM API */ },
  run_script: (args) => { /* VM API - create script, run */ },
  // ...
};

function executeAction(action) {
  const handler = AGENT_ACTIONS[action.type];
  if (!handler) return { error: 'Unknown action' };
  return handler(action.args);
}
```

### System Prompt (New)
```
You are BeaBea, an AI coding agent inside TurboWarp. You can:
- Read any sprite's blocks, variables, lists, costumes
- Modify variables/lists
- Run scripts programmatically
- Help users debug, refactor, add features

When user says @spriteName, that sprite's context is provided.
Use tools via <action>{"type":"tool_name","args":{...}}</action>
Wait for tool result before next action.
Max 5 tool calls per user message.
Confirm before destructive changes.
```

---

## Validation Checklist

- [ ] `@` triggers sprite dropdown with all project sprites
- [ ] Clicking sprite in dropdown inserts `@spriteName `
- [ ] Filtering works as user types after `@`
- [ ] Extension tab removed/repurposed
- [ ] "Open in TurboForge" button works
- [ ] AI can read/write variables/lists
- [ ] AI can execute scripts
- [ ] Multi-step tool use works (action → result → action)
- [ ] Reasoning panel shows AI thinking
- [ ] Destructive actions ask confirmation
- [ ] Theme persists
- [ ] No syntax errors, builds cleanly

---

## Open Questions

1. **Pollinations streaming?** - Currently non-streaming. Keep as-is or add simulated streaming?
2. **VM API access** - Unsandboxed extensions have full `Scratch.vm.runtime` access. Confirm which APIs are stable.
3. **Action confirmation UI** - Modal? Inline in chat? Toast?
4. **Rate limiting** - Pollinations free tier limits. Add local caching?
5. **Backward compatibility** - Existing users' chat history preserved?

---

## Dependencies

- `window.wm` (WindowManager) - already used
- `Scratch.vm.runtime` - already used
- `Scratch.vm.extensionManager` - for TurboForge handoff
- `localStorage` - already used for settings

---

## Estimated Scope
~400-600 lines of changes across the single extension file.