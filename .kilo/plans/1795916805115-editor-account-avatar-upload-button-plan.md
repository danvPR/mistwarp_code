# Kế hoạch: Sửa avatar TurboShare cho editor, gỡ Rotur account dư thừa, bỏ nút Chat, sửa My stuff, bỏ nút Upload cũ

## Mục tiêu
1. Avatar + username ở góc phải editor dùng **cấu trúc avatar TurboShare** (không dùng `avatars.rotur.dev`).
2. Gỡ các phần **Rotur account cũ không còn dùng** ở mức conservative (chỉ avatar/overlay + nhãn); GIỮ `lib/rotur/*` vì community/cloud/git vẫn dùng session Rotur ngầm.
3. Gỡ nút **Chat** trên navbar editor (`scratch-gui`).
4. Link **My stuff** trỏ `https://turboshare.org.uk/#mystuff`.
5. Gỡ **nút "Upload to TurboShare" cũ** trong menu File (giữ nút mới cạnh "View project page").

## Quyết định đã chốt
- Avatar TurboShare: resolve `username → avt` qua `GET https://turboshare.org.uk/api/users/batch?list=<user>` (CORS đã cho phép `.turboshare.org.uk`), rồi URL = `https://turboshare.org.uk/api/project/<avtId>` (bỏ `?ext`, auto-detect mime — đúng cơ chế profile `getAvtUrl`). `avt` có thể là `http(s)` (giữ nguyên) hoặc `id|||frame` (cắt `|||`). Fallback `DEFAULT_AVATAR = https://i.ibb.co/QFg1cVVD/image.png`.
- Conservative Rotur removal: chỉ thay avatar/overlay + nhãn; KHÔNG đụng `lib/rotur/*`, `reducers/rotur.js`, `community/rotur.js`, rotur login modal.
- Giữ nút Upload mới cạnh View project page; chỉ xóa mục Upload trong menu File.

## Nhiệm vụ triển khai (thứ tự)

### A. Helper avatar TurboShare
1. Tạo `scratch-gui/src/lib/mw/turboshare-avatar.js`
   - `DEFAULT_AVATAR`, `WORKER_URL='https://turboshare.org.uk'`.
   - `getAvtUrl(id)`: `!id/null/undefined → DEFAULT`; cắt `id.split('|||')[0].trim()`; nếu `http(s)` giữ nguyên; else `${WORKER_URL}/api/project/${realId}`.
   - `resolveAvatarUrl(username)`: chuẩn hóa lower; cache `Map` + `pending` dedupe; fetch batch, tìm user khớp, `avt ? getAvtUrl(avt) : DEFAULT`; `.catch(() => DEFAULT)`.
   - Export `{resolveAvatarUrl, getAvtUrl, DEFAULT_AVATAR}`.

### B. Avatar component bỏ overlay Rotur khi có src
2. `scratch-gui/src/components/mw-avatar/avatar.jsx`
   - Chỉ render `<img className={styles.overlay} src={...rotur...}>` khi **không có `src`** (tức legacy). Khi có `src` (TurboShare/collab) → không overlay.
   - `imageSource = src || <rotur fallback>` giữ nguyên cho nhánh legacy.

### C. Account menu dùng avatar TurboShare
3. `scratch-gui/src/components/menu-bar/mw-rotur-account.jsx`
   - Thêm `const [avatarSrc, setAvatarSrc] = React.useState('')`; `useEffect` theo `displayName`: `resolveAvatarUrl(displayName).then(setAvatarSrc)`, reset `''` khi đổi.
   - `<Avatar ... src={avatarSrc || undefined} />` (giữ `username` để fallback ký tự).
   - Import `resolveAvatarUrl` từ `../../lib/mw/turboshare-avatar.js`.
   - Sửa link **My profile** (nhánh cosmetic) từ `https://turboshare.org.uk/` → `https://turboshare.org.uk/users/${encodeURIComponent(displayName)}`.

### D. Bỏ nút Chat + sửa My stuff
4. `scratch-gui/src/components/menu-bar/mw-editor-nav.jsx`
   - Xóa `useChatButton`, `ChatNavItem`, và các import không còn dùng: `MessagesSquare`, `getChatUi/subscribeChatUi/toggleChat`, `getChatConnection/getDirectConnection` (giữ `BarChart3`, `FolderOpen`, `MwNotifications`).
   - Bỏ `<ChatNavItem intl={intl} />` khỏi `MwEditorNav`.
   - Đổi `href="/mystuff"` → `href="https://turboshare.org.uk/#mystuff"`.

### E. Bỏ nút Upload cũ trong menu File
5. `scratch-gui/src/components/menu-bar/menu-bar.jsx`
   - Xóa `MenuSection` chứa `tw.menuBar.uploadTurboworkshop` (khoảng dòng 2088–2101).
   - Giữ nguyên nút "Upload to TurboShare" cạnh View project page (đã thêm).

### F. i18n
6. Chạy `node scripts/editor-default-messages.mjs` rồi `--check` (Chat + File upload message không còn được trích → `default-messages.json` cập nhật).

## Rủi ro & giảm thiểu
- Batch avatar lỗi/CORS → fallback DEFAULT_AVATAR, cache theo username.
- `?ext` bỏ đi (theo profile) để auto-detect; nếu muốn ép png thêm `?ext=png` (tùy chọn).
- Xóa import Chat có thể để lại import thừa → lint bắt; dọn sạch.
- i18n phải regenerate để `--check` pass.

## Kiểm thử
1. Mở studio sau login → avatar top-right là URL `turboshare.org.uk/api/project/...` (không còn `avatars.rotur.dev`), username đúng.
2. Không có overlay rotur; ảnh fallback khi user chưa có avt.
3. Navbar editor không còn nút Chat; My stuff mở `https://turboshare.org.uk/#mystuff`; menu account → My profile mở `https://turboshare.org.uk/users/<username>`.
4. Menu File không còn mục Upload; nút Upload cạnh View project page vẫn hoạt động.
5. `npx eslint` sạch; `editor-default-messages.mjs --check` pass; test `rotur-account-controls`, `community-navbar-actions`, `tw-state-manager-parameters` pass.

## Ngoài phạm vi
- Gỡ toàn bộ `lib/rotur/*`, reducers, community/rotur, login modal.
- Đổi tên khóa layout `rotur-account` / file `mw-rotur-account.jsx`.
- Đồng bộ realtime 2 chiều.