# BeaBea Coding Agent Extension - Implementation Plan

## Overview
Create a new TurboWarp extension `BeaBeaCodingAgent.js` in `TurboWS/Extensions/` that provides an AI-powered coding agent studio window. Based on the TurboForge.js architecture.

## File Location
- **Source**: `C:\Coding Stuff\mistwarp_code\scratch-gui\TurboWS\Extensions\BeaBeaCodingAgent.js`
- **Build Output**: Copied to `static/turboshare-extensions/BeaBeaCodingAgent.js` via vite config (line 211)
- **Registration**: Add entry in `src/lib/libraries/extensions/index.jsx` (similar to TurboForge at line 484-503)

## Extension Structure (Single Block)
```javascript
blocks: [
  { blockType: Scratch.BlockType.BUTTON, text: 'Mở BeaBea Coding Agent', func: 'openStudio' }
]
```
- Only one button block to open the studio window
- All other functionality (sprite reading, API calls, timeout loops, UI blocking) handled internally in the studio UI

## Core Features to Implement

### 1. Studio Window System (Based on TurboForge)
- Reuse TurboForge's window management via `window.wm.createWindow()`
- Modal, resizable, maximizable window (860x630 default)
- Tab-based UI: AI Chat, Sprites Context, Settings, Export
- Theme support (dark/light) with CSS variables
- Persisted settings via localStorage

### 2. AI Integration (Pollinations API)
- **Endpoint**: `https://text.pollinations.ai/` (POST)
- **Model**: Default to 'openai' or configurable
- **Request Format**:
  ```json
  {
    "messages": [{role: "system", content: "..."}, {role: "user", content: "..."}],
    "model": "openai",
    "seed": <random_int32>
  }
  ```
- **System Prompt**: BeaBea persona - Vietnamese/English, cute, emoji-friendly
- **Streaming**: Non-streaming (Pollinations returns full response)

### 3. 15-Second Timeout Loop with Retry
```
┌─────────────────────────────────────────────────────┐
│  sendRequest()                                      │
│    │                                                │
│    ▼                                                │
│  Start 15s timeout timer                            │
│    │                                                │
│    ├── Success → Process response                   │
│    │                                                │
│    └── Timeout/Error → Show "Đang suy nghĩ sâu..."  │
│         │                                           │
│         ▼                                           │
│    Retry (max 3 attempts) → Continue loop           │
└─────────────────────────────────────────────────────┘
```
- Use `AbortController` for fetch timeout
- Visual indicator: "BeaBea đang suy nghĩ sâu..." with animated dots
- Maximum 3 retries before showing error to user
- Each retry waits 15 seconds

### 4. User Input Blocking (Overlay Approach)
**Recommended**: Full-screen overlay div when agent is processing
```javascript
// Create overlay on demand
const blockingOverlay = document.createElement('div');
blockingOverlay.style.cssText = `
  position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
  background: rgba(0,0,0,0.3); z-index: 999999;
  pointer-events: auto; cursor: wait;
`;
document.body.appendChild(blockingOverlay);
```
- Show overlay when `isProcessing = true`
- Hide when processing completes
- Add pulsing border effect on studio window (`.tf-window.processing { border: 3px solid #d9383a; animation: pulse 1s infinite; }`)

### 5. Sprite Context Awareness
- **Syntax**: `@sprite_name` in chat input
- **Data Source**: `Scratch.vm.runtime.targets` - iterate all sprites
- **Extract**: blocks, variables, lists, costumes, sounds
- **Format**: JSON summary for AI context
- **Auto-scan**: Button to "Quét toàn bộ dự án" to include all sprites

### 6. Extension Ecosystem Knowledge
- Maintain internal registry of known TurboWarp/TurboShare extensions
- Include: CloudDB, WOWEconomy, EmbedWindows, TurboForge, Patching, etc.
- Provide to AI as context for coordination tasks

## Implementation Tasks

### Phase 1: Core Extension Scaffold
- [ ] Create `BeaBeaCodingAgent.js` with extension class structure
- [ ] Register unsandboxed extension (required for window management)
- [ ] Add single BUTTON block to open studio
- [ ] Register in `index.jsx` with banner icon

### Phase 2: Studio Window & UI
- [ ] Port TurboForge's CSS system (theme variables, components)
- [ ] Create window with tabs: AI Chat, Sprites, Settings, Export
- [ ] Implement theme toggle (dark/light) with persistence
- [ ] Add BeaBea avatar and welcome message

### Phase 3: AI Chat System
- [ ] Implement Pollinations API client with 15s timeout
- [ ] Build system prompt with BeaBea persona
- [ ] Add chat history management
- [ ] Implement retry loop with visual feedback
- [ ] Add markdown rendering (code blocks, tables, lists)

### Phase 4: Input Blocking & Visual Effects
- [ ] Create full-screen blocking overlay
- [ ] Add processing state management
- [ ] Implement pulsing border animation on window
- [ ] Show "Đang suy nghĩ sâu..." indicator during timeout

### Phase 5: Sprite Context & Project Awareness
- [ ] Implement `@sprite_name` parser in chat input
- [ ] Create sprite data extractor (blocks, vars, lists, costumes)
- [ ] Add "Quét dự án" button for full context
- [ ] Format sprite data for AI consumption

### Phase 6: Extension Knowledge Base
- [ ] Build internal registry of TurboWarp/TurboShare extensions
- [ ] Include in system prompt for AI awareness
- [ ] Add extension manager integration (open TurboWarp's manager)

### Phase 7: Polish & Testing
- [ ] Vietnamese/English localization (reuse TurboForge's TRANSLATIONS)
- [ ] Undo history for settings changes
- [ ] Export functionality (copy code, download JS, inject to editor)
- [ ] Test in TurboWarp editor

## Technical Details

### Key Classes/Functions
```javascript
class BeaBeaCodingAgent {
  // Extension entry point
  getInfo() { ... }
  openStudio() { ... }
}

// Internal state
const state = {
  extData: { id, name, color, blocks: [] },
  chatHistory: [],
  isProcessing: false,
  currentTheme: 'dark',
  activeTab: 'ai',
  retryCount: 0,
  maxRetries: 3
};

// Core functions
function sendToAI(userText, context) { ... }        // Pollinations with timeout
function blockUserInput(block) { ... }              // Overlay show/hide
function extractSpriteContext(spriteName) { ... }   // @sprite parser
function getAllSpritesData() { ... }                // Full project scan
function buildSystemPrompt() { ... }                // BeaBea persona + context
function renderWindow() { ... }                     // UI rendering
```

### CSS Strategy
- Reuse TurboForge's CSS_TEXT approach (single string, injected once)
- Add new classes: `.beabea-processing`, `.blocking-overlay`, `.sprite-context-card`
- CSS variables for theming (compatible with TurboForge's `--tf-*` vars)

### Pollinations API Integration
```javascript
async function callPollinations(messages, model = 'openai') {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  
  try {
    const response = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, model, seed: Math.floor(Math.random() * 2147483647) }),
      signal: controller.signal
    });
    clearTimeout(timeout);
    return await response.text();
  } catch (e) {
    clearTimeout(timeout);
    throw e;
  }
}
```

## Dependencies & Integration Points

### Required Globals (Available in TurboWarp)
- `window.wm` - WindowManager for modal windows
- `Scratch.vm` - Access to runtime, targets, extensionManager
- `Scratch.BlockType` - Block type constants
- `Scratch.ArgumentType` - Argument type constants
- `localStorage` - Persistence

### Files to Modify
1. **New**: `TurboWS/Extensions/BeaBeaCodingAgent.js` (main extension)
2. **Modify**: `src/lib/libraries/extensions/index.jsx` (add registration entry)
3. **Optional**: Add banner icon to `TurboWS/Extensions/Banner/BeaBeaCodingAgent.png`

## Validation Checklist
- [ ] Extension loads without errors in TurboWarp editor
- [ ] Button appears in extension palette
- [ ] Studio window opens and is fully functional
- [ ] AI chat works with Pollinations (test with API)
- [ ] 15s timeout + retry loop functions correctly
- [ ] Input blocking overlay appears/disappears correctly
- [ ] Pulsing border effect visible during processing
- [ ] `@sprite_name` syntax extracts correct data
- [ ] Full project scan captures all sprites
- [ ] Theme toggle persists across sessions
- [ ] Vietnamese/English localization works
- [ ] Extension registration in library works

## Open Questions
1. **Banner Icon**: Need a BeaBea-themed PNG for the extension library card
2. **API Key**: Pollinations is free but has rate limits - acceptable?
3. **Reasoning Display**: Should DeepSeek-style reasoning be shown in separate panel like TurboForge?
4. **Code Execution**: Should agent be able to inject/run code in the VM? (Requires unsandboxed)

## Estimated Scope
~800-1000 lines of JavaScript following TurboForge patterns