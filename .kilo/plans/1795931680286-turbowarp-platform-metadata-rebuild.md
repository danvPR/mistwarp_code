# Plan: Make exported projects report Turbo-IDE (fix "Unknown Platform: Mistwarp" on TurboWarp)

## Goal
When a project is exported from Turbo-IDE and uploaded to TurboWarp, `project.json` `meta.platform`
must say **Turbo-IDE** (not Mistwarp). User decision: **keep `name: 'Turbo-IDE'`** and only rebuild.
(TurboWarp will still show `Unknown Platform: "Turbo-IDE"` — accepted. This plan does NOT strip
`meta.platform` and does NOT impersonate TurboWarp.)

## Root cause (evidence — this is the key finding)
The platform metadata source is already correct; the build simply is not using it:
- `scratch-vm/src/engine/tw-platform.js` already = `{name: 'Turbo-IDE', url: 'https://studio.turboshare.org.uk/'}`.
- `scratch-vm/src/engine/runtime.js:466` copies it into `runtime.platform`.
- `scratch-vm/src/serialization/sb3.js:1128` writes `meta.platform = Object.assign({}, runtime.platform)` on save.
- **But** `scratch-gui/package.json:116` pins scratch-vm to a REMOTE tarball:
  `"scratch-vm": "https://codeload.github.com/MistWarp/scratch-vm/tar.gz/c775381a..."`.
  That pinned commit still has `name: 'Mistwarp'`. The local `scratch-vm/` edit is ignored unless linked.
- `scratch-gui/scripts/link-forks.mjs` symlinks `scratch-gui/node_modules/<fork>` → `../<fork>` for each
  sibling checkout (`scratch-vm` is a sibling at `C:\Coding Stuff\mistwarp_code\scratch-vm`).
- `scratch-gui/README.md:79-96`: to change a fork you clone it next to scratch-gui and run `pnpm run link`;
  each linked fork needs its own `npm install`; any `pnpm install` in scratch-gui reverts to the pinned copy.

Conclusion: there is **no leftover Mistwarp metadata to edit**. The deployed/running build used the pinned
remote tarball. Fix = link the local fork, then rebuild + redeploy.

## Decisions
- No source edits. `tw-platform.js` stays `Turbo-IDE`.
- Use `pnpm run link` to make the editor compile the local `scratch-vm` (Turbo-IDE) instead of the pinned tarball.
- Rebuild and redeploy. Accept the TurboWarp "Unknown Platform: Turbo-IDE" notice.

## Tasks (ordered)
1. **Confirm source state** (no change): `scratch-vm/src/engine/tw-platform.js` = Turbo-IDE; `sb3.js:1128`
   uses `runtime.platform`. If it ever reverts to Mistwarp, restore Turbo-IDE here.
2. **Install the local fork's deps** (the fork uses npm, not pnpm):
   - `cd scratch-vm` then `npm install` (needs network; uses `scratch-vm/package-lock.json`).
3. **Link forks into the editor** (from `scratch-gui`):
   - `pnpm run link` → prints `scratch-vm -> ../scratch-vm` (and links other siblings if present).
   - Verify: `scratch-gui/node_modules/scratch-vm` is a junction/symlink to `../scratch-vm`.
4. **Build** (from `scratch-gui`):
   - Local/dev check: `pnpm start` (or `pnpm run build` then `pnpm run preview`).
   - Production/community: `pnpm run build:deploy`.
5. **Verify the metadata** (pick one):
   - Export/save a project from the rebuilt editor, unzip the `.sb3`, read `project.json`, confirm
     `meta.platform == {name:"Turbo-IDE", url:"https://studio.turboshare.org.uk/"}`.
   - Or grep the built output for the platform string and confirm it is Turbo-IDE, not Mistwarp.
6. **Redeploy** the `build/` output to its host (Cloudflare Pages / studio.turboshare.org.uk) so the live
   editor uses the new bundle.
7. **Re-test upload to TurboWarp**: the notice should now read `Unknown Platform: "Turbo-IDE"` (expected),
   no longer "Mistwarp".

## Caveats / risks
- `pnpm install` / `pnpm add` in scratch-gui silently replaces the symlink with the pinned Mistwarp tarball.
  Re-run `pnpm run link` after any install. `pnpm run reinstall` = force install + link.
- For a durable fix that survives fresh installs/CI (no sibling checkout), push the `tw-platform.js`
  change to the `MistWarp/scratch-vm` fork and bump the pin in `scratch-gui/package.json:116`
  (`pnpm run deps:sync` moves pins to each fork's latest `develop`). Out of scope for "just rebuild"
  but required if the build must be reproducible without linking.
- Linked fork must have its own `npm install` or the editor cannot resolve the fork's dependencies.

## Validation
- `meta.platform` in an exported project = Turbo-IDE (primary success criterion).
- Editor still loads extensions, save/upload/fork flows work (no identifier breakage).
- Live site no longer reports "Mistwarp" on TurboWarp upload.