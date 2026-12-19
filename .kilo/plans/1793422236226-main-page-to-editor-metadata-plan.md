# Plan: Transfer project metadata from main-page to web editor

## Goal
When a user clicks **"Mã nguồn"** ("Source code") on the main-page project page (`/projects/:id`), the project's metadata (author + title) should carry over to the web editor (scratch-gui), which should display the author name and project title, and offer a **"Xem trang dự án"** ("View project page") button to return to the main-page project page.

## Context (researched)

### main-page — `main-page/index.html`
- Project header renders `proj.title` → `#projPageTitle` (`index.html:19051`) and `proj.author` → `#projPageAuthor` (links `/users/<author>`) (`index.html:19052-19054`).
- `fileUrl = WORKER_URL/api/project/<fileId>` (`index.html:19056`).
- **`#btnSeeInside`** ("Mã nguồn", `index.html:11739`) href is built at `index.html:19079-19087`:
  ```
  editorBaseUrl = 'https://editor.turboshare.org.uk/?project_url='   // turboshare default
                 | 'https://aftercode.pages.dev/editor.html?project_url='
                 | 'https://turbowarp.org/editor?project_url='
  btnSeeInside.href = editorBaseUrl + encodeURIComponent(fileUrl)
  btnSeeInside.target = engineChoice === 'turbowarp' ? '_blank' : '_self'
  ```

### scratch-gui editor — current author/title handling
- `src/lib/components/tw-project-meta-fetcher-hoc.jsx:50-137`: fetches meta from trampoline API keyed by `projectState.projectId`; sets author (username + thumbnail), title, description via `setAuthor`/`setProjectTitle`. **Skips when projectId === `'0'`** — which is the common case when opening via `?project_url=<sb3>` from main-page.
- `src/lib/mw-project-metadata.js`: VM `deserializeProject` records sb3 `meta.author` into `loadedMeta` (used on save), but **never surfaces it in the header**.
- `src/components/menu-bar/author-info.jsx`: header shows avatar + `<h1>{projectTitle}</h1>` + `"by {username}"`; links to `scratch.mit.edu/projects/<id>` when `projectId` present.
- `src/components/menu-bar/menu-bar.jsx:836-848`: `handleClickSeeMistWarpPage` navigates back to `mistwarpProject.url` or `/project/:id` / `/p/:vanitySlug` — only works when the project is remembered on the MistWarp platform.

### Gaps vs. described feature
1. Opening via `?project_url=<sb3>` usually has `projectId='0'` → no trampoline fetch → author/title not populated from server; sb3 `meta.author` is never shown in the header.
2. No persistent **"Xem trang dự án"** button next to title/author in the editor header (back button only exists in the share modal + CommunityButton when platform-remembered).
3. No way to pass the main-page project page URL back to the editor when opening via `project_url`.
4. `authorId` prop declared in `AuthorInfo` but never populated in `mapStateToProps`.

## Decision (confirmed by user)
The editor obtains the main-page project page URL via a **query parameter** appended to `#btnSeeInside`'s href: `&referrer=<main-page-project-url>`. The editor reads it to drive the "Xem trang dự án" back button.

## Tasks (implementation-ready)

### A. main-page — pass referrer when opening editor
1. `main-page/index.html` (~line 19085-19087): build `referrer` = current project page URL (`window.location.origin + pathname` for `/projects/:id`) and append `&referrer=encodeURIComponent(referrer)` to `btnSeeInside.href`. Keep `target` logic unchanged.

### B. scratch-gui — read referrer + surface author/title
2. `src/lib/components/tw-project-meta-fetcher-hoc.jsx`: when `projectId === '0'` (fresh project opened via `?project_url=`), fall back to reading the sb3's loaded metadata for title/author instead of skipping. Source options (pick one):
   - Read `document.URL` search params for `referrer` and store for the back button.
   - Title: already set by VM projectName via `titled-hoc.jsx`; keep. Author: surface `meta.author.username` from `getLoadedProjectMeta()` (`src/lib/mw-project-metadata.js`) when trampoline author is empty.
3. `src/components/menu-bar/author-info.jsx`: change the byline from `"by {username}"` to a Vietnamese-styled label **"Nhà phát triển {username}"** matching the screenshot/main-page `proj_dev_label`, keeping the avatar + title layout. Link to `/users/<username>` on the same origin instead of `scratch.mit.edu` (optional, matches main-page behavior).
4. `src/components/menu-bar/menu-bar.jsx`: add an **"Xem trang dự án"** button (i18n key `mw.shareWindow.openProjectPage`, already translated "Mở trang dự án") in the header next to AuthorInfo/CommunityButton. Click → `window.location.href = referrer` (fall back to existing `mistwarpProject.url`/`/project/:id` logic). Populate `authorId` in `mapStateToProps` if used.

### C. i18n
5. Add Vietnamese translation for the new header label/button keys in `src/lib/tw-translations/vi.json` (and `en.json` default) if new keys are introduced; reuse existing `mw.shareWindow.openProjectPage` ("Mở trang dự án") / "Mở trang dự án" where applicable.

## Validation
- Open a `/projects/:id` page on main-page, click "Mã nguồn", confirm editor opens with `?project_url=...&referrer=...`.
- Confirm editor header shows project title + "Nhà phát triển <author>" (from sb3 meta when projectId is 0).
- Confirm "Xem trang dự án" button returns to the main-page project URL.

## Open question / scope note
- Whether to link author to `/users/<username>` on same origin vs. keep `scratch.mit.edu/projects/<id>` — planned as same-origin to match main-page `projPageAuthorLinkAvt`.
- Title source when `projectId='0'`: rely on VM projectName (already set via `titled-hoc`); no additional change needed unless title is empty.
