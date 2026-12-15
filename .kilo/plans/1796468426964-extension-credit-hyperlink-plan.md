# Extension Author Hyperlink (`Name <url>`) Plan

## Goal
In the extension library/store, render an author credit string in the form
`"MubiLop <https://scratch.mit.edu/users/MubiLop>"` as a hyperlink on the
name (`MubiLop` → link to the URL), instead of showing the raw angle-bracket
text.

## Context / Data flow
- Container `scratch-gui/src/containers/extension-library.jsx` builds each
  extension's `credits` array for three sources:
  - TurboWarp (lines ~134-151) and Mistium (~174-191): each credit is already
    an `<a>` element when `credit.link` exists, otherwise a plain string
    (`credit.name`).
  - Marketplace (`mapMarketplaceExtensions`, ~line 78): `credits: [extension.author]`
    — a single plain string.
- The component `scratch-gui/src/components/tw-extension-library/extension-library.jsx`
  renders credits verbatim at lines 172-185 (the `.map` at 179-183 just prints
  `{credit}`).
- A string like `"MubiLop <https://...>"` therefore appears as literal text.

## Decision
Parse at render time in the component (single change, covers all sources and
future ones). Existing React `<a>` credit elements must be left untouched.

## Implementation steps
1. In `scratch-gui/src/components/tw-extension-library/extension-library.jsx`
   add a small helper (module scope, above `ExtensionCard`):
   - `const CREDIT_LINK_RE = /^\s*(.+?)\s*<([^>]+)>\s*$/;`
   - `renderCredit(credit)`:
     - If `React.isValidElement(credit)` → return `credit` unchanged.
     - If `typeof credit !== 'string'` → return `credit` unchanged.
     - Match `CREDIT_LINK_RE`. If no match → return `credit` unchanged.
     - Extract `name` and `url`. Only accept safe schemes: parse with
       `new URL(url)` and require `protocol === 'http:' || protocol === 'https:'`.
       If unsafe/invalid → return the original string unchanged (no link).
     - Return `<a href={url} target="_blank" rel="noreferrer">{name}</a>`.
2. In the credits `.map` (lines 179-183) replace `{credit}` with
   `{renderCredit(credit)}`. Keep the existing `key={index}` and the `', '`
   separator logic.
3. Do not change the container; the existing `<a>`-element credits keep working
   because `renderCredit` returns valid elements untouched.

## Edge cases
- Multiple authors remain separate array entries (one `Name <url>` per string).
- `javascript:`, `data:`, relative, or malformed URLs → render as plain text.
- Names containing extra text but no `<...>` → unchanged.
- Existing object/React-node credits (TurboWarp/Mistium with `credit.link`) →
  unchanged.

## Validation
- Run the repo lint/typecheck for the package (e.g. `npm run lint` in
  `scratch-gui`, plus `npm run typecheck` if present) — confirm no new warnings.
- Manual check in the extension library and Extensions Store: a marketplace
  author `MubiLop <https://scratch.mit.edu/users/MubiLop>` shows `MubiLop` as a
  clickable link opening in a new tab; a plain author string still shows as text.

## Out of scope
- No server/API changes; the `<url>` format is expected to already exist in the
  author/credit strings returned by the catalogs.
- No change to how credits are submitted in the publish form.