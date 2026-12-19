# Plan: Turbo-IDE Docs — Rebrand Accounts + Add Extension Store / Asset Marketplace / Collaboration Intros

## Context

Docusaurus docs, song ngữ:
- EN: `docs/docs/...`
- VI: `docs/i18n/vi/docusaurus-plugin-content-docs/current/...` (bản Việt **chưa đầy đủ** — chỉ có `intro.md`, `getting-started/{introduction,installation,quick-start,editor-tour}`, `editor/{interface,menu-bar}`, `extensions/overview`).

Quyết định đã chốt với user:
1. **Rotur → TurboShare**: chỉ đổi ở phần **người dùng đọc**. Giữ nguyên định danh code/API/dịch vụ thật: `api.rotur.dev`, `rotur.js`, `RoturGit`, `src/lib/rotur/identity.js`, state `rotur`.
2. **Bỏ "BỞI MISTIUM"**: chỉ xóa phần ghi tác giả (`by Mistium` / `made by Mistium` / `bởi Mistium` / `do Mistium tạo ra`). **Giữ nguyên** các URL `mistium.com`.
3. **Nội dung mới**: tạo **trang riêng** + thêm liên kết.
4. **Tên kho tài nguyên**: đổi `Asset Store` → `Asset Marketplace` trong docs.

Lưu ý rủi ro: nút UI thật vẫn hiển thị "Asset Store" (`menu-bar.jsx`, `mw-assets-modal`); docs sẽ gọi là "Asset Marketplace" và ghi chú "(hiển thị là Asset Store trong menu)" để tránh lệch.

---

## Task 1 — Xóa ghi tác giả Mistium

EN:
- `docs/docs/intro.md` dòng 9: bỏ `, by Mistium` → "...built on TurboWarp. It keeps..."
- `docs/docs/getting-started/introduction.md` dòng 8: bỏ `, made by Mistium` → "...built on top of TurboWarp. If you have used Scratch..."

VI:
- `docs/i18n/vi/.../intro.md` dòng 9: bỏ `, bởi Mistium`.
- `docs/i18n/vi/.../getting-started/introduction.md` dòng 8: bỏ `, do Mistium tạo ra`.

Không đụng tới các URL `extensions.mistium.com`, `packager.warp.mistium.com` và cụm "MistWarp API" (kỹ thuật).

---

## Task 2 — Rotur → TurboShare (chỉ phần người dùng đọc)

Đổi "Rotur" → "TurboShare" (giữ "RoturGit", `api.rotur.dev`, `rotur.js`, đường dẫn code):

EN:
- `docs/docs/intro.md:11` — "Sign in with a Rotur account" → "TurboShare account".
- `docs/docs/getting-started/introduction.md:22` — "Accounts are handled through Rotur" → "through TurboShare".
- `docs/docs/getting-started/installation.md:14` — "**Rotur account**" → "**TurboShare account**".
- `docs/docs/getting-started/quick-start.md:41` — "With a Rotur account" → "TurboShare account".
- `docs/docs/getting-started/migrating-from-scratch.md:36` — "**Rotur account**" → "**TurboShare account**".
- `docs/docs/getting-started/migrating-from-turbowarp.md:12` (heading "Community platform and Rotur accounts" → "...TurboShare accounts") và `:16` ("**Rotur account**" → "**TurboShare account**").
- `docs/docs/editor/menu-bar.md:70` — "Your **Rotur account**" → "**TurboShare account**".
- `docs/docs/editor/collaboration.md:23,25,30` — "signed in with Rotur", "your Rotur friends", "Rotur asks you once", "a Rotur friend request" → TurboShare (giữ "RoturGit" nếu có).
- `docs/docs/editor/git.md:32` — "uses your Rotur sign-in automatically" → "TurboShare sign-in"; **giữ** "RoturGit".
- `docs/docs/editor/project-management.md:29` ("[Rotur account]" → "[TurboShare account]") và `:33` ("your Rotur sign-in" → "TurboShare sign-in"; giữ "RoturGit URLs").
- `docs/docs/community/safety-and-account-controls.md:6,12,13,27` — "Rotur provides...", "Rotur username", "on Rotur", "Rotur account", "with Rotur again" → TurboShare.

**Giữ nguyên (kỹ thuật, KHÔNG đổi):**
- `docs/docs/contributing/project-structure.md:76` (`Rotur`, `Rotur token`, `api.rotur.dev`).
- `docs/docs/internals/state.md:74` (`rotur` / `rotur.js`).
- `docs/docs/internals/architecture.md:114` (`Rotur-based`, `src/lib/rotur/identity.js`, `api.rotur.dev`).

VI (chỉ đổi ở các tệp bản Việt hiện có):
- `.../intro.md:11`, `.../getting-started/introduction.md:22`, `.../getting-started/installation.md:14`, `.../getting-started/quick-start.md:41`, `.../editor/menu-bar.md:70` — "Rotur" → "TurboShare".

---

## Task 3 — Trang mới: Extension Store

Tạo `docs/docs/extensions/extension-store.md` (EN) + `docs/i18n/vi/.../extensions/extension-store.md` (VI).

Nội dung (dựa trên `extensions/overview.md` + `tw-extension-library/extension-library.jsx`):
- **Là gì**: kho tiện ích cộng đồng do đội Turbo-IDE kiểm duyệt; mở từ menu **Tools** của trình biên tập hoặc nút **Visit Extension Store** trong thư viện tiện ích.
- **Duyệt & dùng**: tìm kiếm/lọc, bấm để nạp; khối được lưu cùng dự án.
- **Đăng (Publish an extension)**: gửi tệp JS kèm ID, tên, tên tác giả công khai, phiên bản, mô tả, ảnh bìa PNG/JPEG/WebP tùy chọn (≤ 2 MB). Không cần session token; giới hạn theo IP; chờ admin duyệt.
- **Kiểm duyệt**: admin duyệt trong admin panel; duyệt xong tự xuất bản; bản chờ chưa hiển thị.
- **Tùy chọn khác**: dùng **Custom Extension** nếu chưa muốn công khai.
- Liên kết tới `/extensions/overview` và `/extensions/custom-extension`.

Thêm liên kết "See also" trong `docs/docs/extensions/overview.md` (EN) và bản VI tương ứng.

---

## Task 4 — Trang mới: Asset Marketplace

Tạo `docs/docs/editor/asset-marketplace.md` (EN) + `docs/i18n/vi/.../editor/asset-marketplace.md` (VI).

Nội dung (dựa trên `mw-asset-store/asset-store.jsx`, `menu-bar.md`):
- **Là gì**: kho tài nguyên (catalog) TurboShare gồm hình ảnh và âm thanh.
- **Mở**: menu **Project → Asset Store** (ghi chú: "Asset Marketplace, hiển thị là Asset Store trong menu"), hoặc từ menu costume/sound, stage/target pane.
- **Duyệt**: ô tìm kiếm; chip danh mục (All, Sprites, Backgrounds, Music, Sound effects, UI); xem trước ảnh/audio; hiển thị tác giả.
- **Thêm**: chèn vào sprite/sân khấu đang chọn.
- **Tải lên**: nút Upload để thêm tài nguyên của bạn.
- Liên kết tới `/editor/menu-bar`.

Đổi tên trong menu-bar:
- `docs/docs/editor/menu-bar.md:51` — "**Asset Store** opens the TurboShare asset catalog..." → "**Asset Marketplace** (shown as Asset Store in the menu) opens the TurboShare asset catalog...".
- `.../editor/menu-bar.md:51` (VI) — đổi tương tự.

---

## Task 5 — Giới thiệu tính năng cộng tác

Bổ sung một mục ngắn trong `docs/docs/getting-started/introduction.md` (EN) và `.../getting-started/introduction.md` (VI), đặt sau bullet "Git version control and live collaboration" (dòng 20):
- 1–2 câu: cộng tác trực tuyến cho phép nhiều người sửa cùng một dự án theo thời gian thực, có con trỏ trực tiếp; dùng menu **Project → Live Collaboration** (hoặc **Tools → Live Collaboration**).
- Liên kết tới `/editor/collaboration`.
- (Tùy chọn, ngoài scope chính) bản Việt chưa có `editor/collaboration.md`; có thể tạo thêm để sửa link hỏng — xác nhận nếu muốn.

---

## Validation

1. Tìm còn sót: `by Mistium`, `made by Mistium`, `bởi Mistium`, `do Mistium tạo ra` → không còn.
2. Tìm `Rotur account` trong các tệp người dùng (getting-started, editor, community, intro) → không còn; xác nhận `RoturGit`, `api.rotur.dev`, `rotur.js`, `src/lib/rotur` vẫn còn ở tệp kỹ thuật.
3. `npm run build` (hoặc `npx docusaurus build`) trong `docs/` để kiểm tra link hỏng; kiểm tra 4 trang mới xuất hiện ở cả EN và VI.
4. Kiểm tra `Asset Marketplace` xuất hiện ở `menu-bar.md` (EN+VI) và trang mới.

## Out of scope
- Dịch đầy đủ các trang VI còn thiếu (migrating-*, community/*, editor/collaboration/git/project-management).
- Đổi tên UI thật trong `scratch-gui` (chỉ sửa docs).