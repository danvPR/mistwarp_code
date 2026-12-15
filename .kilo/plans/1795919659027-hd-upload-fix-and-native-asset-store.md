# Kế hoạch: Sửa lỗi tooltip HD upload + Tích hợp Asset Store native vào editor

## Bối cảnh

Hai việc độc lập:

1. **Bug**: Khi bật addon *HD image uploads* (`better-img-uploads`), thanh "more buttons" của tab costume/sprite/stage hiện nguyên chữ tooltip `HD Upload` (thô, không ẩn).
2. **Tích hợp sâu hơn**: Asset Store của TurboShare hiện chỉ là iframe embed trong Assets modal (`https://turboshare.org.uk/?embed=editor#assets?editor=1`) + postMessage `turbo-ide:import-asset`. Chuyển sang **native React browser** trong editor.

### Quyết định đã chốt với user
- Asset Store: **Native React browser** (bỏ iframe).
- Điểm mở: **Assets modal + menu add của costume/sound tab**.
- Tính năng: **Core only** = search + category chips + preview (ảnh/audio) + chèn nhanh vào target đang chọn. Có nút **Upload** nhưng chỉ `window.open` sang trang store gốc (không upload native, không cần auth).
- Ngoài scope: upload native lên store, favorites/sort/format filter, paint editor, drag-drop, backpack, sửa backend/worker.

---

## Phần A — Sửa lỗi tooltip HD upload

### Nguyên nhân
`scratch-gui/src/addons/addons/better-img-uploads/userscript.js` tạo tooltip theo quy ước **react-tooltip v4**: class `__react_component_tooltip`, thuộc tính `data-for`/`data-tip`, và CSS `:hover + .__react_component_tooltip`. Fork này dùng **react-tooltip v5** (`scratch-gui/package.json` → `"react-tooltip": "^5.29.1"`). V5 không còn CSS mặc định cho class `__react_component_tooltip`, nên div tooltip do addon tạo ra **không có `position:absolute`/`visibility:hidden`** → luôn hiển thị như một flex item trong thanh `action-menu_more-buttons`, phơi ra chữ `HD Upload` thô.

### Cách sửa (khuyến nghị — chỉ CSS, ít rủi ro)
File: `scratch-gui/src/addons/addons/better-img-uploads/style.css`

Thêm base style cho `.sa-better-img-uploads-tooltip` để ẩn mặc định + định vị tuyệt đối (giữ nguyên rule hover hiện có):

```css
.sa-better-img-uploads-tooltip {
  position: absolute;
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  z-index: 9999;
  background: #333;
  color: #fff;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  line-height: 1.2;
  white-space: nowrap;
  transition: opacity .15s;
}
.sa-better-img-uploads-btn:hover + .sa-better-img-uploads-tooltip {
  visibility: visible;
  opacity: 1;
}
```

Giữ các rule `[data-for*="HD Upload"]:hover + .__react_component_tooltip { visibility: visible; }` và các rule canh `left/right` hiện có (chúng vẫn đúng vì `data-for` nằm trên button).

### Phương án thay thế (nếu CSS vẫn lệch vị trí)
Trong `userscript.js`: bỏ div tooltip + `doresize`/MutationObserver, đặt `button.title = uploadMsg` (tooltip native của trình duyệt), và xóa các rule tooltip trong `style.css`. Chọn 1 trong 2, không làm cả hai.

### Kiểm thử A
- Build editor (`pnpm build:editor` hoặc dev server), bật addon *HD image uploads*.
- Mở menu more-buttons ở tab Costume (và Sprite/Stage): tooltip **ẩn**, chỉ hiện khi hover; không còn chữ thô.
- Addon vẫn chèn được file HD (SVG) như cũ.

---

## Phần B — Asset Store native

### B1. Lib dữ liệu — `scratch-gui/src/lib/mw/turboshare-assets.js` (mới)
- `WORKER_URL = 'https://turboshare.org.uk'`.
- `fetchAssetList(forceRefresh=false)`: `fetch(`${WORKER_URL}/api/assets`)` → mảng `{assetId, fileId, title, keywords, author, fileType, ...}`. Cache in-memory + `localStorage` key `ts_assets_list` TTL ~15 phút (giống `fetchAssetsList` ở `main-page .../index.html:29766`). Trả `{assets, error, loading}`.
- `getAssetFileUrl(asset)`: `${WORKER_URL}/api/project/${asset.fileId || asset.assetId}?ext=${asset.fileType}`.
- `getAssetMimeType(format)`: map png/jpg/jpeg/gif/bmp/webp/svg/mp3/wav/ogg (copy từ `mw-assets-modal.jsx:174-187`).
- `filterAssets(assets, {query, category})`: port logic `matchAssetCategory` (`index.html:29898`) + search theo title/keywords/author/assetId.
- Categories: `all | sprite | background | music | sfx | ui`.

### B2. Lib chèn asset — `scratch-gui/src/lib/mw/import-store-asset.js` (mới)
- `importStoreAsset(vm, {name, format, mimeType, data})` → Promise.
  - Nếu là image: `costumeUpload(data, mimeType, vm, costumes => Promise.all(costumes.map((c,i)=>{c.name=...; return vm.addCostume(c.md5,c,target.id)})))`.
  - Nếu là audio: `soundUpload(data, mimeType, vm.runtime.storage, sound => {sound.name=...; vm.addSound(sound, target.id)})`.
  - Yêu cầu `vm.editingTarget`; nếu null → throw.
- Trích logic từ `containers/mw-assets-modal.jsx:164-228` (`handleStoreMessage`) để dùng chung, xóa phần postMessage sau.

### B3. Component presentational — `scratch-gui/src/components/mw-asset-store/asset-store.jsx` + `asset-store.css` (mới)
- Props: `assets, loading, error, query, category, onQueryChange, onCategoryChange, onRetry, onInsert, onUpload, inserting, status, selectedId, onSelect`.
- Layout: toolbar (search input + category chips + nút **Upload**), lưới card (thumbnail ảnh hoặc icon audio + title + author), pane preview bên phải (ảnh lớn / audio player), nút **Add to sprite/stage** (disabled khi `inserting` hoặc chưa chọn target).
- Nút Upload: `window.open('https://turboshare.org.uk/#assets', '_blank', 'noopener')`.
- Dùng `lucide-react` icons (đã có trong repo) + CSS module theo style `assets-modal.css`.

### B4. Modal container — `scratch-gui/src/containers/mw-asset-store-modal.jsx` (mới)
- `connect` tới `state.scratchGui.vm`; state: assets/loading/error/query/category/selectedId/inserting/status.
- `componentDidMount` → `fetchAssetList()`.
- `handleInsert` → `getAssetFileUrl` → `fetch` ArrayBuffer (chặn >20MB) → `importStoreAsset` → set status; lỗi → `onShowImportError`.
- Render `<Modal>` (từ `../../containers/windowed-modal.jsx`) bọc `<AssetStore>`.

### B5. Đăng ký modal
- `scratch-gui/src/reducers/modals.js`: thêm `MODAL_ASSET_STORE`, `openAssetStoreModal`, `closeAssetStoreModal`, export trong `initialState`/action list (mẫu: `MODAL_ASSETS` dòng 20, 156, 275, 312, 348).
- `scratch-gui/src/components/gui/gui-components.js`: thêm `MWAssetStoreModal = retryableLazy(() => import('../../containers/mw-asset-store-modal.jsx'))`.
- `scratch-gui/src/components/gui/gui.jsx`: thêm `assetStoreModalVisible` (map từ `state.scratchGui.modals.assetStoreModal`), render trong `IsolatedPanel` cạnh block `assetsModalVisible` (dòng 1064).
- `scratch-gui/src/containers/gui.jsx`: map `assetStoreModalVisible` + `closeAssetStoreModal`.

### B6. Thay iframe trong Assets modal
- `scratch-gui/src/components/mw-assets-modal/assets-modal.jsx`: khi `storeOpen`, thay khối `<iframe ...>` (dòng 163-169) bằng `<AssetStore .../>` native (truyền props từ container). Bỏ `storeFrameRef`.
- `scratch-gui/src/containers/mw-assets-modal.jsx`: xóa `handleStoreMessage`, listener `message`, `storeFrame`, `importingStoreAsset`, `setStoreFrame`; thay bằng state query/category/selected + gọi `fetchAssetList`/`importStoreAsset`. `storeStatus` giữ nguyên để báo "Added …".

### B7. Mở từ menu costume/sound
- `scratch-gui/src/containers/costume-tab.jsx`: thêm prop `onOpenAssetStore` (map `dispatch(openAssetStoreModal())`), thêm vào mảng `buttons` (dòng 338) một mục `{title: intl.formatMessage(messages.browseAssetStore), img: storeIcon, onClick: this.props.onOpenAssetStore}`.
- `scratch-gui/src/containers/sound-tab.jsx`: tương tự, thêm vào mảng `buttons` (dòng 305).
- Icon: dùng icon store có sẵn (ví dụ `ShoppingBag` của lucide đã dùng ở menu-bar) hoặc asset icon phù hợp.

### B8. i18n
- Thêm key vào `scratch-gui/src/lib/tw-translations/default-messages.json` (en) và bản vi tương ứng: `mw.assetStore.title/search/add/upload/retry/empty/error/inserted/insertFailed`, `mw.assetStore.category.*`, `mw.assets.browseStore`.
- `mw-assets-modal.jsx` và tab dùng `intl` để lấy chuỗi; status text trong container nên dùng `intl` (hiện `mw-assets-modal` dùng chuỗi tiếng Anh cứng — chuyển sang message).

---

## Luồng dữ liệu (B)
`fetch /api/assets` → `filterAssets` → render grid → chọn card → preview → **Add** → `fetch /api/project/<fileId>?ext=<type>` (ArrayBuffer) → `importStoreAsset` → `vm.addCostume`/`vm.addSound` → `vm.emitWorkspaceUpdate()`.

## Rủi ro & giảm thiểu
- **CORS**: `/api/assets` và `/api/project` phải cho phép origin `studio.turboshare.org.uk`. Có tiền lệ `turboshare-avatar.js` gọi `/api/users/batch` trực tiếp (CORS đã mở `.turboshare.org.uk`). **Xác minh trước khi code**; nếu bị chặn → giữ nhánh iframe cũ sau cờ, hoặc proxy (worker không có trong repo).
- **Tên field API**: xác nhận `fileId` vs `assetId`, `fileType`, `keywords` bằng 1 request thật; `getAssetFileUrl` đã fallback cả hai.
- **Nested modal**: costume/sound mở `MWAssetStoreModal` (modal riêng), không lồng trong Assets modal → tránh chồng IsolatedPanel.
- **Asset lớn**: giữ chặn 20MB như hiện tại.
- **Format ảnh**: svg/gif/webp được `costumeUpload` xử lý; nếu lỗi → báo `insertFailed`.

## Kiểm thử B
1. Mở Assets modal → "Browse Assets Store": grid native hiện, search + category lọc đúng, preview ảnh/audio chạy, **Add** chèn costume/sound vào sprite/stage đang chọn.
2. Từ menu add của tab Costume và Sound: mở đúng Asset Store modal, chèn đúng loại (ảnh→costume, audio→sound).
3. Nút **Upload** mở tab mới tới `https://turboshare.org.uk/#assets`.
4. Mô phỏng lỗi CORS/network → hiện error + nút Retry.
5. Không còn iframe `?embed=editor` trong editor.

## Ngoài scope
Upload native lên store (cần auth thật), favorites/sort/format filter, paint editor, drag-drop, backpack, thay đổi backend/worker.

---

# Phase 2 — Sửa lỗi Asset Store + đổi mục dropdown thành Asset store

## Bối cảnh & quyết định đã chốt
- Asset Store mở từ menu-bar bị lỗi (không đóng được) và mục Asset Store trong dropdown tab Costume không vào được.
- **Nguyên nhân gốc**: `asset-store.jsx` import `Loader2` từ `lucide-react@0.562.0`, nhưng version này KHÔNG export `Loader2` (chỉ có `LoaderCircle`; file `loader-2.js` tồn tại nhưng không được re-export ở entry chính). → component crash khi render (spinner `loading` hiện ngay) → modal không mở/đóng đúng.
- Đổi mục **kính lúp (Library)** trong dropdown của cả 4 panel (sprite, backdrop, sound, costume) thành **Asset store** (icon `Store`, mở Asset Store). **Xóa** nút Asset Store riêng (icon kính lúp) đã thêm trước đó.
- Nút to ở dưới (main +) **giữ nguyên** (vẫn mở Library).
- Icon dùng `Store` (lucide).
- Chỉ đổi **các nút trong dropdown** của panel **sprite** và **backdrop** sang nền trắng, đồng bộ (icon tối để tương phản). Nút to giữ nguyên.

## Task 1 — Fix crash/đóng Asset Store
- `src/components/mw-asset-store/asset-store.jsx`: đổi `Loader2` → `LoaderCircle` (import + 2 chỗ dùng).
- Kiểm tra lại đóng: `onRequestClose` → `onClose` (dispatch `closeAssetStoreModal`) → `assetStoreModalVisible=false` → unmount → `window.destroy`. Sau khi hết crash, luồng này chạy bình thường. Nếu vẫn kẹt, xác nhận `assetStoreModalVisible` map ở `containers/gui.jsx` và render ở `components/gui/gui.jsx` (đã có).

## Task 2 — ActionMenu: theme nút dropdown sáng
- `src/components/action-menu/action-menu.jsx`: thêm prop `moreButtonTheme` (`'dark'` mặc định, `'light'`).
  - `moreButtonsOuter`: thêm class `styles.lightMoreButtonsOuter` khi `light`.
  - `moreButton`: thêm class `styles.lightMoreButton` khi `light`.
  - Thêm vào `propTypes`/`defaultProps`.
- `src/components/action-menu/action-menu.css`: thêm (đặt SAU `.more-button` để override):
  ```css
  .light-more-buttons-outer { background: $ui-white; }
  .light-more-button { background: $ui-white; color: $text-primary; }
  .light-more-button:hover { background: $ui-white; filter: brightness(.94); }
  ```

## Task 3 — 4 panel: mục Library → Asset store
Mẫu chung: thêm message `assetStore` (defaultMessage `Asset store`), import `Store` từ `lucide-react`, thêm prop `onOpenAssetStore`, thay entry Library (icon `Search`/`searchIcon`) bằng `{title: assetStore, img: Store, onClick: onOpenAssetStore}`; gỡ import `Search`/`searchIcon` nếu không còn dùng.

- **Sprite** `src/components/sprite-selector/sprite-selector.jsx`:
  - moreButtons entry cuối (đang là `addSpriteFromLibrary` + `Search` + `onNewSpriteClick`) → Asset store (`Store`, `onOpenAssetStore`).
  - Main button (`onClick={onNewSpriteClick}`) giữ nguyên.
  - Truyền `moreButtonTheme="light"` cho `<ActionMenu>`.
  - Thêm `onOpenAssetStore` vào destructure + propTypes.
- **Stage** `src/components/stage-selector/stage-selector.jsx`: tương tự (entry `addBackdropFromLibrary` + `Search` → Asset store; `moreButtonTheme="light"`).
- **Costume** `src/containers/costume-tab.jsx`:
  - Xóa nút Asset store (searchIcon) đã thêm ở đầu moreButtons.
  - Entry `addLibraryMessage`+`searchIcon` (bản duplicate cuối mảng) → Asset store (`Store`, `onOpenAssetStore`).
  - Gỡ import `searchIcon`; thêm `import {Store} from 'lucide-react'`; thêm message `browseAssetStore` (đã có) → đổi defaultMessage `Asset store`.
- **Sound** `src/containers/sound-tab.jsx`:
  - Xóa nút Asset store (searchIcon) đã thêm.
  - Thêm entry Asset store (`Store`, `onOpenAssetStore`) vào mảng `buttons` (sau `recordSound`).
  - Gỡ import `searchIcon`; thêm `import {Store} from 'lucide-react'`.

## Task 4 — Nối `onOpenAssetStore`
- `src/containers/target-pane.jsx`: import `openAssetStoreModal`; thêm `onOpenAssetStore: () => dispatch(openAssetStoreModal())` vào `mapDispatchToProps`.
- `src/components/target-pane/target-pane.jsx`: destructure `onOpenAssetStore`, truyền `onOpenAssetStore={onOpenAssetStore}` xuống `SpriteSelectorComponent`; thêm propTypes.
- `src/containers/stage-selector.jsx`: import `openAssetStoreModal`; thêm `onOpenAssetStore` vào `mapDispatchToProps` (component đã spread `...componentProps` xuống `StageSelectorComponent`).
- `costume-tab.jsx` / `sound-tab.jsx`: `onOpenAssetStore` đã có trong `mapDispatchToProps` (giữ).

## Validation
- `npx eslint --ext .js,.jsx` trên các file đổi: 0 error.
- Mở Asset Store từ menu-bar → đóng được (nút X).
- Dropdown 4 panel: mục "Asset store" (icon Store) mở đúng modal; nút Asset store kính lúp cũ đã biến mất; nút to vẫn mở Library.
- Panel sprite & backdrop: các nút dropdown nền trắng, icon tối; nút to không đổi màu.
- Không còn import `Loader2`/`Search`/`searchIcon` thừa.

## Ngoài scope
Không đổi nút to (main +), không đổi màu nút to, không đụng backend/worker.

---

# Phase 3 — Dropdown Asset store mở đúng + icon trắng

## Bối cảnh & nguyên nhân
- Nút "Asset Store" trên **navigation bar** dispatch `openAssetsModal()` → mở **Assets modal** (đã hoạt động).
- Nút "Asset store" trong **dropdown** (costume/sound/sprite/backdrop) dispatch `openAssetStoreModal()` → mở **native window** `MWAssetStoreModal` riêng, nhưng trong môi trường này cửa sổ native đó **không mở** (khác với Assets modal).
- **Hướng sửa**: cho dropdown mở **Assets modal ở chế độ store** (dùng lại đường đã chạy được), hiển thị trực tiếp Asset Store (không phải project asset).
- Icon `Store` trong dropdown **costume/sound** (nền tối) đang tối màu → đổi sang **trắng**.

## Task 1 — Thêm chế độ store cho Assets modal
- `src/reducers/modals.js`:
  - `initialState` thêm `assetsStoreMode: false`.
  - Thêm `openAssetsStoreModal = () => ({type: OPEN_MODAL, modal: MODAL_ASSETS, assetsStoreMode: true})`.
  - `OPEN_MODAL`: khi `action.modal === MODAL_ASSETS` set `assetsStoreMode: Boolean(action.assetsStoreMode)`; modal khác giữ nguyên.
  - `CLOSE_MODAL`: khi `action.modal === MODAL_ASSETS` set `assetsStoreMode: false`.
  - Export `openAssetsStoreModal`.
- `src/containers/mw-assets-modal.jsx`:
  - `mapStateToProps` thêm `assetsStoreMode: state.scratchGui.modals.assetsStoreMode`.
  - Constructor: `storeOpen: this.props.assetsStoreMode`.
  - `propTypes` thêm `assetsStoreMode: PropTypes.bool`.

## Task 2 — Dropdown dùng `openAssetsStoreModal`
Đổi import + dispatch trong 4 nơi (thay `openAssetStoreModal` → `openAssetsStoreModal`):
- `src/containers/costume-tab.jsx`
- `src/containers/sound-tab.jsx`
- `src/containers/target-pane.jsx`
- `src/containers/stage-selector.jsx`
(Giữ nguyên prop `onOpenAssetStore`, chỉ đổi action được dispatch.)

## Task 3 — Icon trắng cho costume/sound
- Trong `costume-tab.jsx` và `sound-tab.jsx` (module scope):
  ```js
  const AssetStoreIcon = props => <Store {...props} color="#fff" />;
  ```
  Dùng `img: AssetStoreIcon` cho entry Asset store (thay `Store`).
- `src/components/asset-panel/selector.jsx`: nới `buttons.img` propType sang `PropTypes.oneOfType([PropTypes.string, PropTypes.elementType])` (đang là `string.isRequired`, sẽ cảnh báo với icon component).

## Task 4 — Dọn native modal (tùy chọn, khuyến nghị)
`MWAssetStoreModal` không còn ai mở (dropdown đã chuyển sang Assets modal). Xóa để tránh code chết:
- `src/components/gui/gui.jsx`: bỏ import `closeAssetStoreModal`, bỏ `MWAssetStoreModal` khỏi destructure, bỏ block `IsolatedPanel name="Asset Store"`, bỏ propType `assetStoreModalVisible`.
- `src/containers/gui.jsx`: bỏ `assetStoreModalVisible`.
- `src/components/gui/gui-components.js`: bỏ const + entry trong `components` và `lazyComponents`.
- `src/reducers/modals.js`: bỏ `MODAL_ASSET_STORE`, `openAssetStoreModal`, `closeAssetStoreModal`, entry initial, export.
- Xóa file `src/containers/mw-asset-store-modal.jsx`.
- **Giữ** `src/components/mw-asset-store/asset-store.jsx` (Assets modal inline store vẫn dùng) và `lib/mw/*`.

## Validation
- `npx eslint --ext .js,.jsx` trên các file đổi: 0 error.
- Mở dropdown ở costume/sound/sprite/backdrop → mục "Asset store" mở **Assets modal ở chế độ store** (thấy grid store ngay, không phải project asset).
- Icon Asset store ở costume/sound **trắng**, ở sprite/backdrop **tối** (nền trắng).
- Navigation bar → Asset Store vẫn mở Assets modal như cũ.
- Không còn tham chiếu `MWAssetStoreModal`/`openAssetStoreModal`/`assetStoreModalVisible`.

## Ngoài scope
Không đổi nút to, không đụng backend/worker.