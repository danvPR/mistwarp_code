# Kế hoạch: Thêm & đồng bộ đăng nhập giữa Editor (studio) và Trang chính (turboshare)

## Mục tiêu
- Người dùng đăng nhập trên **trang chính** (`turboshare.org.uk` / `accounts.turboshare.org.uk`) sẽ thấy trạng thái đăng nhập **đồng bộ** trong **editor** (`studio.turboshare.org.uk`).
- Đăng nhập trong editor **chỉ mang tính hình thức (cosmetic)**: editor **không bao giờ** nhận/lưu `sessionToken`, không tự thực hiện thao tác cần xác thực thật.
- Rotur (dịch vụ cũ của MistWarp) **không còn là danh tính hiển thị**; editor dùng tài khoản TurboShare (cosmetic). Code Rotur giữ nguyên, chỉ bỏ qua cho phần danh tính.

## Quyết định đã chốt
1. Cơ chế đồng bộ: **cookie cosmetic + query param + postMessage** (khi nhúng).
2. Danh tính hiển thị trong editor: **username cosmetic từ trang chính**; Rotur chạy ngầm (không hiển thị).
3. Phạm vi Rotur: **bỏ qua cho danh tính**, không gỡ code.
4. Sign in / Sign out trong editor: **redirect sang `accounts.turboshare.org.uk`**, mô phỏng cách trang chủ xử lý logout.
5. Phạm vi: **chỉ identity + redirect**. KHÔNG chuyển save/share/upload sang ủy quyền (làm sau).

## Nguồn sự thật & Luồng dữ liệu
- Nguồn sự thật = trang chính: `localStorage['danv_user'] = {username, sessionToken, ...}`.
- Trang chính/accounts set thêm **cookie cosmetic** `ts_uid=<username>` (Domain=`.turboshare.org.uk`, **không secret**, SameSite=Lax, ~30 ngày) khi login; xóa khi logout.
- Editor đọc danh tính cosmetic theo thứ tự ưu tiên:
  1. `?_auth=<base64>` (redirect từ accounts) → **chỉ lấy `username`**, xóa param, **hủy token ngay**.
  2. `?username=<user>` (trang chính đã gắn qua `getTurboIDEURL`).
  3. Cookie `ts_uid`.
- Khi editor tự nhận `_auth`/`username`: set cookie `ts_uid` để lần sau mở studio trực tiếp vẫn hiển thị.
- Khi nhúng (player/game host): giữ nguyên handshake `DANV_WOW_HANDSHAKE → DANV_WOW_INIT` (đã không chứa token) và dùng nó置nạp cosmetic.

## Nhiệm vụ triển khai (theo thứ tự)

### A. Trang chính & accounts — phát cookie cosmetic
1. `main-page (community page and main server)/index.html`
   - Chỗ lưu `danv_user` (~dòng 399): sau khi `localStorage.setItem('danv_user', ...)`, gọi helper set cookie `ts_uid` (bản ghi cosmetic, encodeURIComponent username).
   - `logout()` (~dòng 19966): xóa cookie `ts_uid` (set hết hạn Domain=.turboshare.org.uk) trước khi redirect accounts.
   - `getTurboIDEURL` (~dòng 18586) đã gắn `?username=` — giữ nguyên.
2. `main-page (community page and main server)/accounts/index.html`
   - `redirectAfterAuth()` (~dòng 1857): trước khi redirect, set cookie `ts_uid` từ `danv_user.username`.
   - Nhánh `action=logout` (~dòng 2850, 2868): xóa cookie `ts_uid`.
   - `isTrustedOrigin` đã tin `.turboshare.org.uk` → studio là redirect target hợp lệ (không cần đổi).

### B. Editor — module danh tính cosmetic
3. Tạo `scratch-gui/src/lib/mw/account-identity.js`
   - `readAuthParam()`: đọc `_auth`, decode JSON, **chỉ giữ `username`**, `history.replaceState` xóa `_auth` khỏi URL, **không lưu token**.
   - `readUsernameParam()`: đọc `?username=`.
   - `readCookie()/writeCookie()/clearCookie()` cho `ts_uid` (Domain=.turboshare.org.uk).
   - `initAccountIdentity()`: theo thứ tự ưu tiên ở trên → trả `{username}` hoặc `null`; nếu có username thì set cookie.
   - `subscribe(cb)` + `getUsername()` để UI cập nhật.
   - Ghi chú an toàn: tuyệt đối không đọc/ghi `sessionToken`; cookie chỉ chứa username.

### C. Editor — hiển thị & menu tài khoản
4. `scratch-gui/src/reducers/rotur.js`: tái sử dụng `usernameOverride` (đã có) làm nơi chứa username cosmetic.
5. `scratch-gui/src/containers/rotur-session.jsx` (hoặc HOC khởi tạo): gọi `initAccountIdentity()` sớm; nếu có username → `onSetUsernameOverride(username)`.
6. `scratch-gui/src/lib/components/tw-state-manager-hoc.jsx` — `applyRoturIdentity()` (~dòng 669): nếu **không có** `roturUsername` nhưng có `usernameOverride` cosmetic → vẫn set `onSetUsername(usernameOverride)` (không random Guest).
7. `scratch-gui/src/components/menu-bar/mw-rotur-account.jsx`:
   - Nguồn hiển thị = `usernameOverride || rotur.username` (ưu tiên cosmetic).
   - `username` rỗng → nút **Sign in** chuyển hướng `https://accounts.turboshare.org.uk/?tab=login&redirect=<studio current url>`.
   - **Sign out / Switch account** → `https://accounts.turboshare.org.uk/?action=logout&redirect=<studio home>` (mô phỏng trang chủ).
   - Ẩn/gỡ các mục menu chỉ dành cho Rotur (Admin/Wallet/Leaderboard gắn Rotur) hoặc để trỏ về trang chính; không hiển thị như tài khoản Rotur.
8. (Tùy chọn) `scratch-gui/src/community/UserContext.jsx`: giữ nguyên cho tính năng nội bộ; **không** dùng làm danh tính hiển thị.

### D. Chống XSS (bắt buộc)
- Editor **không** lưu `sessionToken` vào localStorage/cookie/URL; `_auth` bị xóa ngay khi đọc.
- Cookie `ts_uid` chỉ là username (không secret), không dùng để ủy quyền.
- Giữ nguyên CSP hiện có của editor; không nới lỏng cho cosmetic.
- postMessage handshake giữ nguyên (không thêm token).

## Rủi ro & giảm thiểu
- Cookie cosmetic bị chặn (Safari ITP / third-party) → fallback: studio hiển thị Guest + nút Sign in (redirect). Chấp nhận được.
- Mở studio trực tiếp lần đầu (chưa login) → Guest, đúng thiết kế.
- Lẫn lộn Rotur vs TurboShare: ẩn mục Rotur khỏi menu, chỉ còn danh tính cosmetic.
- Không đồng bộ tức thời 2 chiều realtime (cookie + param chỉ cập nhật khi điều hướng/reload) — đủ cho "hình thức".

## Kiểm thử (validation)
1. Login trên trang chính → mở studio (cùng tab & tab mới) → menu & khối username xanh hiển thị đúng username.
2. Mở `studio.turboshare.org.uk` trực tiếp sau khi login → cookie `ts_uid` hiển thị đúng.
3. Sign out trong editor → redirect accounts logout → về studio hiển thị "Sign in".
4. Kiểm tra: không có `sessionToken` trong localStorage/cookie/URL của studio; `_auth` bị xóa khỏi URL.
5. Player nhúng (embed) vẫn chạy handshake WOW, không hồi quy.
6. `accounts` redirect về studio hoạt động (isTrustedOrigin cho phép).

## Ngoài phạm vi (làm sau)
- Chuyển save/share/upload của editor sang ủy quyền trang chính.
- Gỡ hoàn toàn code Rotur khỏi editor.
- Đồng bộ realtime 2 chiều (BroadcastChannel/postMessage khi mở 2 tab).

## Ghi chú
- Plan này chỉ mô tả thay đổi; cần agent có quyền implement để sửa file nguồn.