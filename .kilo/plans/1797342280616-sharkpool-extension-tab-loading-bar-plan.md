# Plan: Tab SharkPool trong Extension Library + Loading bar khi load extension

## Mục tiêu

1. Thêm tab/tag **SharkPool** vào Extension Library của MistWarp (`scratch-gui`): fetch catalog trực tiếp từ `https://sharkpool-sp.github.io/SharkPools-Extensions/`, click card là load thẳng extension vào project (unsandboxed), giống pattern TurboWarp/Mistium hiện có.
2. Thêm **loading bar** khi load extension — hiện tại click card không có tín hiệu gì (modal vẫn mở, card không đổi trạng thái, chỉ có Set nội bộ chặn double-click). Bar là *indeterminate* (sweep), vì `loadExtensionURL` của VM không có progress callback nào.

## Quyết định đã chốt với user

| Quyết định | Lựa chọn |
|---|---|
| Dạng tab | Sidebar tag + section như Mistium/TurboWarp (không phải cửa sổ riêng như Extensions Store, không phải card link ngoài) |
| Unsandboxed/trust | Trusted sẵn theo đúng prefix repo `https://sharkpool-sp.github.io/SharkPools-Extensions/extension-code/` (giống cách TW/Mistium được trusted), không prompt từng cái |
| Nguồn catalog | Fetch live từ GitHub Pages lúc mở library, không vendor snapshot vào repo |
| Lọc catalog | **Mặc định khuyến nghị** (câu hỏi này bị dismiss — đổi lại chỉ là sửa filter): bỏ `Example`, bỏ `isDeprecated`, bỏ tag `PenguinMod Only` |
| Loading bar | Per-card trong Extension Library (mọi nguồn) + trong Custom Extension modal. Không làm global bar cho đường mở project |

## Bằng chứng hiện tại trong code

- `scratch-gui/src/containers/extension-library.jsx:91-207` — `fetchLibrary()` dùng `Promise.allSettled` fetch catalog TurboWarp (`extensions-v0.json`) + Mistium + marketplace; 1 nguồn lỗi thì `log.error` và các nguồn khác vẫn hiện; chỉ reject khi mọi nguồn fail (`:98-108`). Đây là chỗ gắn thêm nguồn SharkPool.
- `scratch-gui/src/lib/libraries/tw-extension-tags.js` — sidebar tags hiện có: turboshare, scratch, tw, mistium. Đây là chỗ thêm tag `sharkpool`.
- `scratch-gui/src/components/tw-extension-library/extension-library.jsx:77` — `sources = ['turboshare','marketplace','scratch','tw','mistium']` quyết định thứ tự section ở view All; `sourceOf()` (`:338-342`) ưu tiên `item.source` tường minh.
- `scratch-gui/src/lib/trusted-extension.js:1-4` — `isGalleryExtensionUrl` chỉ gồm `extensions.turbowarp.org` + `extensions.mistium.com`. URL không trusted → `getSandboxMode` trả `'iframe'` (`scratch-gui/src/containers/tw-security-manager.jsx:301-307`) → extension SharkPool throw ngay vì chúng có `if (!Scratch.extensions.unsandboxed) throw ...` (đã xác minh với `extension-code/Sharktilities.js`).
- `scratch-gui/src/containers/extension-library.jsx:325-341` — click card chỉ thêm vào `loadingExtensions` Set rồi xóa trong `finally`, không nối ra UI; modal không tự đóng khi load.
- `scratch-gui/src/components/script-load-indicator/` — pattern sweep bar indeterminate hiện có của editor (track 2px, sweep 20% `$looks-secondary`, `1.2s linear infinite`, có RTL + `prefers-reduced-motion`), dùng làm mẫu cho loading bar mới.
- `scratch-vm/src/extension-support/extension-manager.js:312,523-529` — `loadingAsyncExtensions` chỉ là counter nội bộ, không emit event; `loadExtensionURL` dedup theo URL (`:295`) và đăng ký extension theo id thật từ `getInfo().id` (`:346`, `_loadedExtensions.set`). GUI đã có tiền lệ truy cập field underscore của VM (vd `vm._mwCanTrustProject`, `runtime._mwProjectTrusted`).

## Catalog SharkPool (đã kiểm tra thực tế)

- URL: `https://sharkpool-sp.github.io/SharkPools-Extensions/Gallery%20Files/Extension-Keys.json`
- Shape: `{extensions: {<Key>: {...}}, "extension-tags": [...], site: {"is up": true}}` — **khác** shape `{extensions: [...]}` của TW/Mistium nên `fetchCatalog` dùng chung không được, cần hàm riêng.
- Mỗi mục: `desc`, `creator` (string, có thể chứa dấu phẩy + "(contributor)"), `url` (tên file, vd `Sharktilities.js`), `banner` (tên file, vd `Sharktilities.svg`), `tags` (vd `["Utility","Dangerous","Math"]`), `isDeprecated?`, `status?`, `date?`.
- Code chạy ở: `https://sharkpool-sp.github.io/SharkPools-Extensions/extension-code/<url>`; banner ở `.../extension-thumbs/<banner>` (theo logic `displayExts`/`downloadExt` trong `pages/scripts/extension-generator.js` của site gốc).
- **Không có** extension id thật trong JSON (id nằm trong `getInfo()` của file JS, vd `SharkPoolSharktilities`) — xem task 5.
- Tổng ~79 mục gồm cả `Example`; sau lọc còn khoảng ~70.

## Các task triển khai (theo thứ tự)

### 1. Trusted prefix cho SharkPool — `scratch-gui/src/lib/trusted-extension.js`
- Thêm hằng số base `https://sharkpool-sp.github.io/SharkPools-Extensions/extension-code/` và cho `isGalleryExtensionUrl` trả true với prefix **đầy đủ cả path của repo** (không trusted cả domain `github.io`), kèm guard `typeof url === 'string'` (hàm hiện tại giả định string).
- Hiệu ứng dây chuyền tự động, không cần sửa thêm: `getSandboxMode` → `'unsandboxed'`; `canLoadExtensionFromProject` tự load khi mở project cũ không prompt; `rewriteExtensionURL` bỏ qua pinned-copy cho gallery URL; nhánh platform-project cũng dùng hàm này.
- Packager không đổi: `src/packager/packager.js` đã ép unsandboxed cho mọi extension.

### 2. Sidebar tag + nguồn section
- `scratch-gui/src/lib/libraries/tw-extension-tags.js`: thêm message `mw.extensionTags.sharkpool` ("SharkPool") + `{tag: 'sharkpool', ...}` cuối danh sách.
- `scratch-gui/src/components/tw-extension-library/extension-library.jsx`: thêm `'sharkpool'` vào cuối mảng `sources` (`:77`) để có section riêng ở view All; `sourceOf` thêm fallback `sharkpool` cho robustness (item SharkPool sẽ có `source` tường minh nên đây chỉ là dự phòng).

### 3. Fetch + map catalog SharkPool — `scratch-gui/src/containers/extension-library.jsx`
- Thêm `fetchSharkPoolCatalog()`: fetch JSON, kiểm tra `response.ok` và `data.extensions` là object (không phải array) — sai shape thì throw để nhánh `Promise.allSettled` xử lý như các nguồn khác.
- Map mỗi `[key, ext]` (sau khi lọc ở quyết định phía trên) thành library item đúng shape các nguồn khác đang dùng:
  - `name`: key đã thay `-`/`_` bằng space (vd `YouTube-Operations` → `YouTube Operations`)
  - `extensionId`: key nguyên vẹn (duy nhất theo object JSON; chỉ là placeholder — xem task 5)
  - `description`: `ext.desc || ''`
  - `extensionURL`: `https://sharkpool-sp.github.io/SharkPools-Extensions/extension-code/${encodeURIComponent(ext.url)}`
  - `iconURL`: `.../extension-thumbs/${encodeURIComponent(ext.banner)}` (thiếu banner thì bỏ qua, `toLibraryItem` tự fallback icon mặc định)
  - `credits`: `[ext.creator]` nếu có (giữ nguyên string; `renderCredit` hiển thị text thường)
  - `source: 'sharkpool'`, `tags: ['sharkpool', ...ext.tags]` (giữ tag nội bộ của SharkPool để search theo từ khóa như "utility"/"sound" vẫn khớp qua `matchesExtensionQuery`; các tag này không trùng tên source nào nên không phá `sourceOf`)
  - `incompatibleWithScratch: true`, `featured: true`, `docsURI: null`, `samples: null`; bỏ qua `date`/`status` (card không có UI cho hai trường này)
- Nối vào `fetchLibrary()`: thêm làm phần tử thứ 4 trong `Promise.allSettled` (sau marketplace để giảm xáo trộn thứ tự fetch), rejected thì `log.error` + mảng rỗng; cập nhật điều kiện "mọi nguồn fail" và chuỗi lỗi join cho đủ 4 nguồn. Kết quả vào cache dùng chung `cachedGallery` như hiện tại. Chế độ vanilla palette tự động không hiện (gallery chỉ được push khi `!vanilla`, `extension-library.jsx:411-431`) — không cần sửa.

### 4. Loading bar per-card trong Extension Library
- Container (`containers/extension-library.jsx`): giữ `loadingExtensions` Set làm guard đồng bộ (test cũ đang assert Set này, `test/unit/containers/extension-library-workflows.test.jsx:81,98`), đồng thời mirror sang state `loadingExtensionId` (thêm vào constructor state, set khi bắt đầu load, xóa trong `finally`, guard unmounted như các setState khác). Truyền prop `loadingExtensionId` xuống `LibraryComponent`.
- Chuyển sang **single-flight**: đang load thì click card khác bị bỏ qua (trả về sớm như đang làm với double-click cùng card). Đây là thay đổi hành vi nhỏ so với việc cho load song song, đổi lại UX rõ ràng và việc phát hiện id thật ở task 5 đáng tin cậy.
- Component (`components/tw-extension-library/extension-library.jsx`): `ExtensionCard` nhận thêm `loading` (so sánh `item.extensionId === loadingExtensionId`); khi loading: button `disabled`, `aria-busy`, và render thanh bar. Truyền xuống ở cả 3 chỗ render card (top / sections / grid phẳng).
- CSS (`components/tw-extension-library/extension-library.css`): card thêm `position: relative`; bar đặt ở mép trên của card (tránh phải restructure DOM quanh ảnh banner có `aspect-ratio 2/1`): track cao 3px nền `$ui-black-transparent`, sweep span rộng 20% nền `$looks-secondary`, animation `1.2s linear infinite` copy keyframes từ `script-load-indicator.css` (gồm biến thể RTL và `@media (prefers-reduced-motion)` đứng yên mờ). Bar có `role="progressbar"` + `aria-label` từ message mới `mw.extensionLibrary.loadingExtension` ("Loading extension…").
- Áp dụng tự động cho cả Extensions Store (`storeOnly`) vì dùng chung container/component — không làm riêng.

### 5. Nhảy đúng category sau khi load SharkPool
- Vấn đề: placeholder `extensionId` từ catalog không bằng id thật trong `getInfo()` (vd key `Sharktilities` vs id `SharkPoolSharktilities`), nên `onCategorySelected(extensionId)` hiện tại sẽ trượt. Các nguồn TW/Mistium không gặp vì catalog của họ có id thật.
- Cách làm trong nhánh load thành công của `handleItemSelect`: chụp `new Set(vm.extensionManager._loadedExtensions.keys())` trước `loadExtensionURL`, sau khi resolve tính hiệu tập hợp; nếu có id mới thì `onCategorySelected(idMới)`, không có thì fallback `extensionId` như cũ. Bọc optional-chaining + try/catch vì `_loadedExtensions` là field private (GUI đã có tiền lệ dùng field underscore của VM) và phụ thuộc vào mock trong test.
- Trường hợp đã load trước đó bằng chính URL này: VM dedup theo URL và resolve ngay, hiệu tập hợp rỗng → fallback placeholder, category không nhảy (giới hạn đã biết, không crash).

### 6. Loading bar trong Custom Extension modal
- `scratch-gui/src/components/tw-custom-extension-modal/custom-extension-modal.jsx`: khi `props.loading`, render cùng kiểu bar (track + sweep) phía trên hàng nút; giữ nguyên chữ "Loading…" trên nút và trạng thái disabled của input như hiện tại.
- Thêm CSS tương ứng vào `tw-custom-extension-modal.css` (copy keyframes sweep, kể cả reduced-motion trong suốt với modal này thì giữ nguyên chữ Loading… là đủ tín hiệu phụ).

### 7. i18n
- Hai message id mới: `mw.extensionTags.sharkpool`, `mw.extensionLibrary.loadingExtension` (định nghĩa inline bằng `defineMessages`/`FormattedMessage` như các message kề bên).
- Chạy `pnpm run i18n:editor:extract` trong `scratch-gui` để sinh lại `default-messages.json`, kiểm tra `pnpm run i18n:editor:check` pass. "SharkPool" là tên riêng, không cần dịch; câu "Loading extension…" để fallback defaultMessage nếu chưa có bản dịch vi.

## Test cần viết/sửa

1. `test/unit/containers/extension-library-workflows.test.jsx`:
   - Mock fetch hiện dùng `mockResolvedValueOnce` theo thứ tự TW→Mistium→marketplace (`:19-23`, `:39-42`) sẽ vỡ khi thêm nguồn thứ 4 — chuyển sang mock dispatch theo URL (chứa `turbowarp` / `mistium` / `Extension-Keys` / `turboshare`).
   - Test mới: map đúng SharkPool (URL code/banner, credits, source/tags); lọc bỏ Example/deprecated/PenguinMod Only; SharkPool lỗi thì TW/Mistium/marketplace vẫn còn; sửa test "error only when every catalog fails" cho đủ 4 nguồn.
   - Test selection hiện có (`:78-99`): stub thêm `setState`, assert bar state được set lúc bắt đầu và clear trong `finally` kể cả khi reject; thêm case load thành công với `_loadedExtensions`Map được mock thêm id mới → `onCategorySelected` nhận id thật.
2. Thêm `test/unit/lib/trusted-extension.test.js` (chưa có file): prefix SharkPool → true; path repo khác trên cùng host `sharkpool-sp.github.io` → false; TW/Mistium giữ nguyên; `null`/undefined → false.
3. `test/unit/containers/tw-custom-extension-modal.test.jsx`: thêm assert thanh progress xuất hiện khi `loading=true`.
4. Chạy lint các file đã sửa và `pnpm run i18n:editor:check`.

## Kiểm tra thủ công trên browser

1. Mở Extension Library → sidebar có mục **SharkPool**; chọn vào chỉ thấy extension SharkPool đã lọc; view All có section SharkPool cuối danh sách; banner/desc/creator hiển thị đúng.
2. Click một extension nặng (vd Sharktilities) với network throttling: thấy sweep bar trên card, card disabled, các card khác không load chồng được; load xong category mới được chọn trong toolbox.
3. Custom Extension modal: dán URL bất kỳ, bấm Load → thấy bar + nút "Loading…".
4. Chặn domain `sharkpool-sp.github.io` trong DevTools (Request blocking) rồi mở library: tab SharkPool trống/log lỗi, TurboWarp/Mistium/TurboShare/Scratch vẫn bình thường.
5. Lưu project có extension SharkPool, tải lại project: extension tự load unsandboxed không hỏi (đúng hành vi gallery trusted).
6. Đối chứng trust: URL `https://sharkpool-sp.github.io/<repo-khác>/x.js` qua Custom Extension **không** được tự trusted.

## Rủi ro và trường hợp biên

- **CORS**: GitHub Pages thường trả `Access-Control-Allow-Origin: *` và code/banner cũng từ đó — bước thủ công 1/4 sẽ xác minh. Nếu bị chặn, đổi base sang `https://raw.githubusercontent.com/SharkPool-SP/SharkPools-Extensions/main/` (cùng cấu trúc path) chỉ sửa 1 hằng số.
- **Trùng id ngữ nghĩa với TurboWarp gallery**: cùng một extension thật có thể xuất hiện ở cả hai catalog với URL khác nhau; load cả hai thì VM đăng ký service thứ hai đè lên `_loadedExtensions` cùng id — toolbox có thể trùng category. v1 chấp nhận (chỉ dedup được theo URL như hiện tại); hướng xử lý sau này là parse `// ID:` header của file khi click.
- **Site SharkPool đổi shape JSON/offline**: validation trong `fetchSharkPoolCatalog` throw → `allSettled` log lỗi, tab trống, các tab khác không ảnh hưởng.
- **Extension contributor lỗi sẵn**: giữ nguyên đường hiện tại (alert lỗi chuẩn + bar tự clear trong `finally`).

## Ngoài phạm vi

- Global loading bar khi mở project có extension (cần scratch-vm emit event theo `loadingAsyncExtensions` — không đụng `scratch-vm` trong đợt này).
- Hiển thị tên/icon extension SharkPool ở trang community: `src/community/extension-meta.js` chỉ resolve catalog TurboWarp — để đợt sau.
- Vendor snapshot catalog/code của SharkPool vào repo (đã chốt fetch live).
- Sửa tab Extensions Store, packager, player — không cần thay đổi (dùng chung cơ chế trusted/unsandboxed sẵn có).

## Follow-up (2026-12-15): crash ngay khi mở Extension Library — đã xác định nguyên nhân

Báo cáo từ bản deploy `studio.turboshare.org.uk`: vừa mở cửa sổ extension là panel crash —
`TypeError: Cannot read properties of undefined (reading 'en')` tại `Array.map` trong `render` của component library, `Panel 'Extension library' crashed`.

**Nguyên nhân gốc (đã xác minh trong code hiện tại):** mapper SharkPool (`fetchSharkPoolExtensions`, `src/containers/extension-library.jsx:86-99`) không set `nameTranslations`/`descriptionTranslations`, trong khi `translateGalleryItem` (`:43-47`) đọc thẳng `extension.nameTranslations[locale]` với `locale = 'en'`. Mapper TurboWarp (`:164,166`) và Mistium (`:204,206`) đều set `|| {}` nên không crash; marketplace cũng không crash vì bị filter loại khỏi đường này (`:483`, `source !== 'marketplace'`), còn item SharkPool thì qua. Crash chỉ xảy ra khi gallery đã load xong (state.gallery có dữ liệu, hoặc từ cache). Test cũ không bắt được vì test workflows chỉ assert shape item từ `fetchLibrary()`, không test nào render container với gallery chứa item SharkPool. `translateGalleryItem` là consumer duy nhất của hai field này trong `src/` (đã grep xác minh).

### Task sửa (file: `scratch-gui/src/containers/extension-library.jsx`)

1. Bổ sung `nameTranslations: {}` và `descriptionTranslations: {}` vào object mapper SharkPool — khớp shape với mapper TurboWarp/Mistium.
2. Phòng thủ tại consumer: đổi `translateGalleryItem` thành `(extension.nameTranslations || {})[locale]` và `(extension.descriptionTranslations || {})[locale]` — nguồn nào sau này quên set field cũng không crash panel nữa. (Cả hai thay đổi, không thay thế nhau.)
3. Không đụng các file khác; không đổi hành vi dịch (SharkPool không có bản dịch nên fallback về `name`/`description` gốc như hiện tại với TW/Mistium khi thiếu locale).

### Test hồi quy cần thêm (`test/unit/containers/extension-library-workflows.test.jsx`)

1. Mở rộng test map SharkPool hiện có: assert item có `nameTranslations: {}` và `descriptionTranslations: {}`.
2. Test render container: tạo instance từ prototype như các test selection hiện có, đặt `state.gallery` = kết quả `fetchLibrary()` với mock dispatch trả catalog SharkPool **và** một item cố ý thiếu hai field translations, `props.intl = {locale: 'en'}`; gọi `render()` phải không throw và `data` truyền xuống `LibraryComponent` chứa item SharkPool với name/description gốc. (Nếu trích element tree khó dò, phương án yếu hơn chấp nhận được: export `translateGalleryItem` để test trực tiếp — nhưng ưu tiên render-level vì nó bắt đúng đường crash thật.)

### Kiểm chứng sau sửa

- `pnpm jest` các suite liên quan: `extension-library-workflows`, `extension-search`, `trusted-extension`, `tw-custom-extension-modal` (bỏ qua failure pre-existing `roturEconomy` trong extension-search — data đã xóa extension đó từ trước đợt này).
- Lint file đã sửa.
- Build + deploy lại bản `studio.turboshare.org.uk` rồi mở Extension Library trên bản deploy: panel không crash, tab SharkPool hiện, click một extension SharkPool load được. Đây là bước bắt buộc vì lỗi chỉ thấy trên bản build deploy.
