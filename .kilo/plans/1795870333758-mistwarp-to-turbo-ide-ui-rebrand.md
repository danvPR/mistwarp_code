# Plan: Rebrand visible "MistWarp" → "Turbo-IDE" + translate leftover Vietnamese UI

## Goal
1. No user-visible "MistWarp" text remains in the editor / community UI — show **Turbo-IDE** instead.
2. Exported project metadata identifies the project as **Turbo-IDE** with url **https://studio.turboshare.org.uk/** (this is what makes other platforms report "this is a Mistwarp project" on upload).
3. Leftover Vietnamese UI strings render in English (Vietnamese translations preserved for vi users).
4. Do **not** touch code identifiers (see "Do not touch" list).

## Root causes (evidence)
- **Upload metadata**: `scratch-vm/src/engine/tw-platform.js` exports `{name: 'Mistwarp', url: 'https://mistwarp.org/'}`. It is copied into every project's `meta.platform` at `scratch-vm/src/serialization/sb3.js:1128`. Other platforms read `meta.platform.name` → "Mistwarp".
- **Vietnamese defaultMessages** (English users see Vietnamese because `defaultMessage` itself is Vietnamese):
  - `scratch-gui/src/components/menu-bar/menu-bar.jsx:283,288,293,298,303` (fork messages), `:967,986,989` (toasts), `:2603` (`title="Tải fork lên TurboShare"`).
  - `scratch-gui/src/components/menu-bar/author-info.jsx:55` (`"Nhà phát triển {username}"`).
  - `scratch-gui/src/components/collaboration-modal/collaboration-modal.jsx:775` (hardcoded Vietnamese notice).
  - `scratch-gui/src/lib/mw-coordinate-settings.js:9-18` (Vietnamese setting labels/help).
- **Visible "MistWarp" strings**:
  - Editor `defaultMessage`s: `menu-bar.jsx` (231,236,242,387), `tw-save-status.jsx` (82,92,102,107,112), `tw-restore-point-manager.jsx:49`, `mw-rotur-login-modal/rotur-login-modal.jsx:33`, `mw-chat/chat-pane.jsx` (122,127), `mw-chat/chat-messages.jsx:82`, `mw-project-metadata-modal.jsx` (300,329).
  - Community module `scratch-gui/src/community/**` (~38 hits): `components/Footer.jsx:26`, `components/NavBar.jsx:482`, `components/RichText.jsx:116`, `components/ScratchImport.jsx:42`, `pages/*.jsx` (Home, Profile, Settings, Trust, Support, Themes, Roadmap, Wallet, Group(s), Compare, PaidPerks, ManageProject, ManageSpace, project/ForkSetupModal), `page-meta.js:1-3` (`SITE_NAME`, description).
  - scratch-vm visible display names: `src/extensions/tw/index.js:28` (`name: 'MistWarp'`), `src/extensions/mistwarp_games/index.js:72,73,93` (block text `signed in to MistWarp?`, `my MistWarp username`, `my MistWarp user ID`).
- **Note**: `main-page (community page and main server)/index.html` and `worker.js` are already fully "Turboshare"/"Turbo-IDE" branded — no Mistwarp there; leave them alone.

## Decisions
- Brand display string = `Turbo-IDE`; brand url = `https://studio.turboshare.org.uk/`.
- Only user-visible strings change. Identifiers stay (they are not rendered).
- Vietnamese: the editor/community vi catalogue is `scratch-gui/src/community/translations/vi.json` (keyed by message id for editor strings, by English text for community strings). `scratch-gui/translate-vi-final.js` is the generator (`T` map English→vi). Keep vi in sync so vi users still see Vietnamese.

## Tasks (ordered)

### 1. Project metadata (fixes upload detection)
- `scratch-vm/src/engine/tw-platform.js`: `name: 'Turbo-IDE'`, `url: 'https://studio.turboshare.org.uk/'`.
- Verify no other visible metadata path sets the name (search `meta.platform`, `platform.name`). `sb3.js:1945` compares deserialized `meta.platform.name` to `runtime.platform.name` — old projects saved as "Mistwarp" simply won't match the new name (acceptable; only affects platform-specific theme restore).

### 2. Translate leftover Vietnamese UI → English (+ keep vi)
Replace `defaultMessage`/hardcoded strings with English; add/verify vi values in `vi.json`:
| File:line | Current (vi) | New English |
|---|---|---|
| menu-bar.jsx:283 | Fork Dự án | Fork project |
| menu-bar.jsx:288 | Tạo bản sao "{title}" liên kết với dự án gốc? | Create a copy of "{title}" linked to the original project? |
| menu-bar.jsx:293 | Đã đánh dấu fork... | Fork marked. Save or export the .sb3 and upload it to TurboShare to publish the project. |
| menu-bar.jsx:298 | Hãy fork dự án trước... | Fork the project before editing or uploading to TurboShare. |
| menu-bar.jsx:303 | Tải lên TurboShare | Upload to TurboShare |
| menu-bar.jsx:967,989 | Không thể tạo fork dự án. | Could not create the fork. |
| menu-bar.jsx:986 | Fork thành công nhưng không lấy được ID dự án mới. | Fork succeeded but the new project ID was not returned. |
| menu-bar.jsx:2603 | Tải fork lên TurboShare | Upload fork to TurboShare |
| author-info.jsx:55 | Nhà phát triển {username} | Developer {username} |
| collaboration-modal.jsx:775 | (Vietnamese notice) | Collaboration is in beta. Save a backup before starting a collaboration session. |
| mw-coordinate-settings.js:9-18 | (Vietnamese labels/help) | English labels/help (raw x/y coordinates; apply to sprite info panel too) |
- In `vi.json`, ensure keys `mw.editor.forkProject/forkConfirm/forkMarked/forkRequired/uploadForkedProject`, `gui.authorInfo.byUser`, and the coordinate-setting ids map to the Vietnamese text (most already do). Regenerate/verify with `translate-vi-final.js` if that is the build path.

### 3. Editor visible "MistWarp" → "Turbo-IDE"
- Update `defaultMessage` (and any hardcoded JSX text) in the editor files listed above. Examples: `MistWarp home`→`Turbo-IDE home`, `MistWarp Project`→`Turbo-IDE Project`, `Save to MistWarp`→`Save to Turbo-IDE`, `Remix to MistWarp`→`Remix to Turbo-IDE`, `Rotur in MistWarp`→`Rotur in Turbo-IDE`, `MistWarp storage`→`Turbo-IDE storage`, chat strings, etc.
- `mw-project-metadata-modal.jsx:300,329` are plain string literals (`'MistWarp storage'`, `'Stored on MistWarp'`) — change to Turbo-IDE.

### 4. Community module visible "MistWarp" → "Turbo-IDE"
- Edit the `communityText('...MistWarp...')` / `text('...MistWarp...')` source strings and JSX text in `scratch-gui/src/community/**` (files listed above), plus `page-meta.js` `SITE_NAME='Turbo-IDE'` and description.
- Because untranslated locales fall back to the (new) English key, vi/other locales will show "Turbo-IDE" too. Optionally update `vi.json`/other locale keys that still key on the old English text (low priority; values are mostly empty).

### 5. scratch-vm visible display names
- `src/extensions/tw/index.js:28` `name: 'MistWarp'` → `'Turbo-IDE'` (extension display name).
- `src/extensions/mistwarp_games/index.js:72,73,93` block `text:` → `signed in to Turbo-IDE?`, `my Turbo-IDE username`, `my Turbo-IDE user ID`.
- Leave `rotur/core.js:597` `application: {name:'MistWarp'}` (protocol payload, not UI) unless a visible surface needs it.

### 6. Brand link
- `tw-platform.js` url (task 1) is the canonical project-source link. Where a visible "home"/brand link is rendered (menu-bar logo, About), point it to `https://studio.turboshare.org.uk/` if it currently targets mistwarp.org.

## Do not touch (identifiers / non-UI)
`mistwarpProject`, `getMistWarpAction`, `openMistWarpShareWindow`, `refreshMistWarpShared`, `handleClickMistWarpShare/SeeMistWarpPage`, `isMistWarp`, `__mistwarp*`, `os: 'MistWarp'`, `application/x-mistwarp-project`, `mistwarp_*` opcodes/extension ids, `mistwarpTheme`, `mistwarp_patching`, `mistwarp_games`, `ROTUR_APP_KEY=mistwarp`, `GITHUB_ORG`, `R2_BUCKET`, `api.mistwarp.org` / `mistwarp.org` API URLs, `WarpTheme` platform id `mistwarp`, tests, `.kilo/plans/*`, `translate-vi-final.js` keys (English side), `main-page/**`.

## Validation
1. `grep -ri "mistwarp" scratch-gui/src scratch-vm/src` → remaining hits must be identifiers/URLs only, no rendered text.
2. Build/lint the editor (per repo scripts) and the vm; fix any i18n/`defaultMessage` lint errors.
3. Manual:
   - Export/save a project, inspect `project.json` `meta.platform` → `{name:"Turbo-IDE", url:"https://studio.turboshare.org.uk/"}`; upload the `.sb3` to another platform and confirm it no longer says Mistwarp.
   - Toggle language English ↔ Vietnamese: editor menu, Fork button, author line, coordinate settings, chat, community wordmark all show correct language and "Turbo-IDE".
   - Confirm no code identifiers broke (extensions still load, save/upload/fork flows work).

## Notes / risks
- Changing `platform.name` means projects previously saved with `meta.platform.name="Mistwarp"` won't match the new runtime name on load (only affects platform-specific theme restore). Acceptable.
- Some non-vi locales (fr/de/...) have translations keyed on old English strings containing "MistWarp"; after the source rename those specific entries fall back to English. Acceptable for this rebrand; can be cleaned up later.