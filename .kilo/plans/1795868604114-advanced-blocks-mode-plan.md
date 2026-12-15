# Kế hoạch: Nút chuyển "Advanced Blocks Mode" (TURBO-IDE / MistWarp)

## Mục tiêu
Thêm một toggle người dùng "Advanced Blocks Mode" cho phép bật/tắt toàn bộ khối nâng cao:
- Khối toán nâng cao: `operator_min`, `operator_max`, `operator_clamp`, `operator_pi`.
- Danh mục **Strings** (`mwStrings`) + các khối chuỗi mở rộng; 4 khối chuỗi cơ bản (`join`, `letter_of`, `length`, `contains`).
- Nút mở rộng tham số ▶ trên `+ - * / and or` (và `join`).

Trạng thái mặc định **TẮT** = giống TurboWarp gốc (Ảnh 1). BẬT = như Ảnh 2/3.

## Quyết định đã chốt (từ user)
1. **Cờ mới, độc lập** `mw:advanced-blocks` (mặc định `false`). KHÔNG tái sử dụng `vanilla`.
2. **Xử lý xung đột: không phá hủy.** Tắt Advanced Mode KHÔNG xóa khối đã kéo ra workspace; các khối đó vẫn render/chạy (vì định nghĩa khối luôn tồn tại trong scratch-blocks, advanced chỉ gating toolbox). Tùy chọn hiện 1 toast nhẹ.

## Bối cảnh hạ tầng đã có sẵn (tái sử dụng, không viết lại)
- `scratch-gui/src/lib/mw-vanilla-palette.js`: mẫu cờ localStorage + event (`mw:vanilla-palette`, `VANILLA_PALETTE_CHANGED`).
- `scratch-gui/src/lib/mw-operator-arrows.js`: điều khiển `OperatorUtils.arrowsHidden` qua `mw:hide-operator-arrows`.
- `scratch-gui/src/lib/make-toolbox-xml.js`: `operators()` (dòng ~608), `strings()` (dòng ~767), mảng `categories` (dòng ~1001). Đã có tham số `vanilla`.
- `scratch-gui/src/containers/blocks.jsx`: `handleToolboxPreferenceChanged` (dòng ~659) → `getToolboxXML()` → `updateToolboxState`; lắng nghe event ở `componentDidMount` (dòng ~211) và gỡ ở `componentWillUnmount` (dòng ~474).
- `scratch-gui/src/containers/tw-settings-modal.jsx` + `src/components/tw-settings-modal/settings-modal.jsx`: UI toggle trong mục **Editor → Block Palette** (dùng `createBooleanSetting` + `BooleanSetting`).
- scratch-blocks: `OperatorUtils.setArrowsHidden(hidden)` (blocks_vertical/operators.js:35) đã tự re-render mọi operator block live. Không cần sửa scratch-blocks.

## Nguyên tắc precedence (khi 2 cờ cùng bật)
- Khối toán nâng cao hiển thị ⟺ `advancedBlocks && !vanilla`.
- Danh mục Strings + khối chuỗi mở rộng hiển thị ⟺ `advancedBlocks && !vanilla`.
- 4 khối chuỗi cơ bản nằm trong Operators ⟺ `!advancedBlocks` (độc lập với vanilla).
- Nút ▶ hiển thị ⟺ `advancedBlocks && !hideOperatorArrows` (tức `arrowsHidden = hideOperatorArrows || !advancedBlocks`).
- `vanilla` vẫn là "purist superset" (che thêm Assets/switch-case/extensions/procedures_return) — giữ nguyên hành vi.

## Các bước triển khai (theo thứ tự)

### Bước 1 — Tạo lib cờ mới
- Tạo `scratch-gui/src/lib/mw-advanced-blocks.js` (mirror `mw-vanilla-palette.js`):
  - `STORAGE_KEY = 'mw:advanced-blocks'`, `ADVANCED_BLOCKS_CHANGED = 'mw:advanced-blocks-changed'`.
  - `getAdvancedBlocks()` → `localStorage.getItem(STORAGE_KEY) === 'true'` (try/catch, mặc định `false`).
  - `setAdvancedBlocks(enabled)` → ghi localStorage + `window.dispatchEvent(new CustomEvent(ADVANCED_BLOCKS_CHANGED))`.

### Bước 2 — Gating toolbox trong `make-toolbox-xml.js`
- Import `getAdvancedBlocks`.
- Trong `makeToolboxXML`: `const advanced = getAdvancedBlocks();` và truyền `advanced` vào `operators(...)` và `strings(...)` (giữ nguyên `vanilla`).
- `operators(...)`: đổi điều kiện min/max/clamp từ `vanilla ? '' : ...` thành `(!advanced || vanilla) ? '' : ...` (ẩn khi advanced OFF hoặc vanilla ON). `operator_pi` hiển thị khi `advanced && !vanilla`.
- `operators(...)`: khi `!advanced`, nối thêm 4 khối cơ bản vào cuối (sau `operator_mathop`, trước `categorySeparator`): `operator_join`, `operator_letter_of`, `operator_length`, `operator_contains` (copy đúng XML từ `strings()` dòng ~786–798, dùng `text(...)`/`number(...)`).
- `strings(...)`: chỉ trả về `<category id="mwStrings">...` khi `advanced && !vanilla`; nếu không, trả về chuỗi rỗng.
- Mảng `categories` (dòng ~1001): chỉ thêm `{id:'mwStrings', xml: stringsXML}` khi `advanced && !vanilla` (lọc `stringsXML` rỗng). `applyCategoryOrder` đã xử lý an toàn khi thiếu id.

### Bước 3 — Nút ▶ theo cờ advanced
- Trong `mw-operator-arrows.js`: sửa `getHideOperatorArrows()` để trả về `hideOperatorArrows || !getAdvancedBlocks()` (import `getAdvancedBlocks`). `setHideOperatorArrows`, `applyHideOperatorArrows`, `initOperatorArrows` giữ nguyên; `initOperatorArrows` sẽ tự áp dụng đúng khi khởi động.
- Trong `tw-lazy-scratch-blocks.js` (dòng ~30): khi set `operatorUtils.arrowsHidden`, dùng `getHideOperatorArrows()` (đã gộp advanced) thay vì đọc thẳng `mw:hide-operator-arrows`.

### Bước 4 — Rebuild toolbox + re-apply arrows khi đổi cờ
- `blocks.jsx`: import `ADVANCED_BLOCKS_CHANGED`; thêm `window.addEventListener(ADVANCED_BLOCKS_CHANGED, this.handleToolboxPreferenceChanged)` trong `componentDidMount` và `removeEventListener` trong `componentWillUnmount`.
- `handleToolboxPreferenceChanged` đã gọi `getToolboxXML()` → rebuild. Bổ sung gọi `applyHideOperatorArrows(getHideOperatorArrows())` để cập nhật ▶ trên các block đang mở (setArrowsHidden tự re-render).
- `getToolboxXML()` (dòng ~1156) không cần đổi tham số vì `makeToolboxXML` tự đọc cờ.

### Bước 5 — UI toggle trong Settings
- `settings-modal.jsx`:
  - Thêm `settingDefinitions.advancedBlocks` (label "Advanced Blocks Mode", help mô tả bật/tắt min/max/clamp/pi, Strings, ▶).
  - `const AdvancedBlocks = createBooleanSetting('AdvancedBlocks', settingDefinitions.advancedBlocks);`
  - Thêm vào `pageConfigurations.editor` → section `headerBlockPalette` (đặt cạnh `VanillaPalette`/`HideOperatorArrows`).
- `tw-settings-modal.jsx` (container):
  - `state.advancedBlocks = getAdvancedBlocks()`.
  - `handleAdvancedBlocksChange(e)` → `setState` + `setAdvancedBlocks(e.target.checked)`.
  - bindAll thêm `'handleAdvancedBlocksChange'`; truyền props `advancedBlocks` + `onAdvancedBlocksChange` xuống component.

### Bước 6 — (Tùy chọn) Toast khi tắt
- Trong `handleAdvancedBlocksChange`, nếu chuyển sang OFF, hiện toast nhẹ (tái dùng hệ toast có sẵn của GUI) đại ý: "Advanced blocks ẩn khỏi palette; khối đã dùng vẫn hoạt động." Không có logic xóa khối.

## Xung đột/tương thích (yêu cầu #3) — kết luận
- Không cần xử lý destructive: khối nâng cao đã ở workspace vẫn chạy khi OFF (định nghĩa block luôn tồn tại; chỉ toolbox bị lọc). Bật lại là palette đầy đủ trở lại.
- Nút ▶ bị ẩn không làm mất trạng thái collapse/expand của block; block giữ nguyên số input hiện tại (một input thiếu được coi như rỗng/0). `setArrowsHidden` re-render live.

## Phạm vi KHÔNG đụng tới (out of scope)
- Không sửa scratch-blocks (định nghĩa khối giữ nguyên).
- Không đổi hành vi `vanilla` với Assets/switch-case/extensions/`procedures_return` (vẫn do `vanilla` quản lý). Advanced OFF không ảnh hưởng extension library.
- Không thay đổi `mw:category-order`.

## Rủi ro & lưu ý
- Thứ tự khối trong Operators khi OFF phải khớp Scratch gốc (join/letter_of/length/contains ở cuối, sau `operator_mathop`). Kiểm tra bằng mắt so Ảnh 1.
- `colors.strings` chỉ dùng khi advanced ON; nếu theme thiếu, chỉ ảnh hưởng khi bật.
- Đảm bảo rebuild toolbox chạy khi toggle (đã có event + handler).
- `blocks_compressed_vertical.js` là bản build; nếu build lại scratch-blocks cần giữ đồng bộ — nhưng kế hoạch này không sửa scratch-blocks nên không ảnh hưởng.

## Kiểm thử (validation)
1. Mặc định (localStorage chưa set): palette giống Ảnh 1 — không có Strings, 4 khối chuỗi ở Operators, không min/max/clamp/pi, không ▶.
2. Bật toggle: palette giống Ảnh 2/3 — có Strings + khối mở rộng, min/max/clamp/pi, ▶.
3. Tắt toggle khi workspace đang có khối nâng cao: khối vẫn còn, vẫn chạy; palette trở lại Ảnh 1; không mất dữ liệu.
4. Bật/tắt nhiều lần: rebuild toolbox + re-render ▶ đúng, không lỗi console.
5. `vanilla` ON + advanced ON: khối nâng cao vẫn ẩn (vanilla thắng) — xác nhận precedence.
6. Reload trang: trạng thái toggle đọc đúng từ localStorage.
7. Chạy lint/typecheck của scratch-gui (`npm run lint` / lệnh trong package.json) sau khi sửa.

## File sẽ sửa
- `scratch-gui/src/lib/mw-advanced-blocks.js` (mới)
- `scratch-gui/src/lib/make-toolbox-xml.js`
- `scratch-gui/src/lib/mw-operator-arrows.js`
- `scratch-gui/src/lib/tw-lazy-scratch-blocks.js`
- `scratch-gui/src/containers/blocks.jsx`
- `scratch-gui/src/containers/tw-settings-modal.jsx`
- `scratch-gui/src/components/tw-settings-modal/settings-modal.jsx`