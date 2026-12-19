# Kế hoạch: Sửa lỗi nút "Upload Sprite" khi tải ảnh

## Mục tiêu
Khi Upload Sprite với file ảnh (png/jpg/svg/gif/webp/bmp): tạo sprite trống (giống nút Paint), rồi gắn ảnh vừa tải làm costume, xóa costume trống mặc định. File `.sprite2`/`.sprite3`/zip vẫn giữ luồng `addSprite(bytes)` cũ. Không đổi `file-uploader.js`, UI, nút Paint, hay Upload Costume.

## Trạng thái hiện tại (dựa trên đọc code)
- `scratch-gui/src/containers/target-pane.jsx`:
  - `IMAGE_SPRITE_TYPES` Set đã định nghĩa (dòng 31-38): svg, png, bmp, jpeg, webp, gif.
  - `handleSpriteUpload` được bind (dòng 64) và test `target-pane-workflows.test.jsx:199` đã gọi `targetPane.handleSpriteUpload(...)`, nhưng **không có định nghĩa phương thức** đúng đắn. Dòng 212-236 là khối code rời rạc: thiếu khai báo `handleSpriteUpload (e) {`, dùng biến chưa định nghĩa `vm`, `finishFile`, `e`, và có khối `spriteUpload` trùng lặp → đây là gốc rễ lỗi.
- `file-uploader.js`: `spriteUpload` nhánh ảnh dựng object sb3 + asset `Uint8Array` ném thẳng vào `addSprite` → dễ fail (deserialize/collab/unsupported asset). `costumeUpload(buffer, fileType, vm, handleCostume, handleError)` đã chạy ổn (dùng bởi Upload Costume).
- `empty-assets.js`: `emptySprite(name, soundName, costumeName)` trả object sb2 (`objName`, `costumes[].costumeName`, `baseLayerMD5`, `scratchX`/`scratchY`).
- `randomize-sprite-position.js`: gán `.x`/`.y` (sb3) lên đối tượng sprite.
- VM: `addSprite(spriteData)`, `addCostume(md5, costume, optTargetId)`, `deleteCostume(index, optTargetId)`, `deleteSprite(id)`, `editingTarget` (sau `addSprite` là sprite mới — cùng giả định với Paint), `postSpriteInfo({x, y})`, `runtime.getTargetById(id)`.
- Test cộng tác `sprite-upload-object.test.js` vẫn dựa object ảnh qua `addSprite` → KHÔNG được đổi `spriteUpload`.

## Quyết định
- Chỉ sửa `target-pane.jsx`. Thêm helper riêng `addImageAsNewSprite(buffer, fileType, fileName)`.
- Nhánh ảnh: `emptySprite` → `vm.addSprite(JSON.stringify(...))` → `targetId = vm.editingTarget.id` → `costumeUpload` → mỗi costume `vm.addCostume(c.md5, c, targetId)` (đặt `costume.name` theo file) → nếu >1 costume xóa `deleteCostume(0, targetId)` bỏ costume trống → `randomizeSpritePosition` + `vm.postSpriteInfo({x, y})` → `handleActivateBlocksTab()`.
- Xử lý lỗi: nếu `costumeUpload`/`addCostume` fail sau khi đã tạo sprite → `vm.deleteSprite(targetId)` rồi `onShowImportError()` (tránh sprite trống mồ côi).
- Nhánh zip/sprite2/sprite3: giữ `spriteUpload(bytes)` → `handleNewSprite`.
- Không đụng `file-uploader.js`, `sprite-selector.jsx`, Paint, Upload Costume.

## Nhiệm vụ triển khai (thứ tự)
1. Viết lại `handleSpriteUpload(e)` trong `target-pane.jsx`: đọc `fileType`, nhánh ảnh gọi `addImageAsNewSprite`, nhánh zip gọi `spriteUpload`+`handleNewSprite`, cuốn xong gọi `handleActivateBlocksTab()` và `finishFile`/`failFile` đúng luồng file đa tệp.
2. Thêm helper private `addImageAsNewSprite(buffer, fileType, fileName)` theo luồng trên (tách ra để `handleSpriteUpload` không phình).
3. Thêm unit test vào `scratch-gui/test/unit/containers/target-pane-workflows.test.jsx`: mock VM; ảnh PNG → `addSprite` với JSON chứa `objName`, rồi `addCostume`, rồi `deleteCostume(0)`; file `.sprite3` (`Uint8Array`) vẫn `addSprite(Uint8Array)`.
4. Chạy lint + test mục tiêu.

## Rủi ro & giảm thiểu
- `editingTarget` sau `addSprite` có thể không phải sprite mới ở chế độ cộng tác (cập nhật qua editing commands). Giảm thiểu: giữ nguyên giả định như nút Paint (đã chạy ổn); unit test mock VM tự kiểm soát `editingTarget`.
- GIF nhiều frame: `costumeUpload` gọi `handleCostume` một lần với mảng costume → lặp `addCostume` cho mỗi frame, xóa costume 0 sau.
- BMP/WebP: `costumeUpload` gọi đệ quy sang PNG → xử lý trong `handleCostume` callback, không ảnh hưởng luồng.
- Nếu quên xóa costume trống → sprite có 2 costume (trống + ảnh). Test phải cover.

## Kiểm thử
- Unit: `target-pane-workflows.test.jsx` thêm 2 case (ảnh PNG, .sprite3).
- Manual: Upload Sprite PNG/JPG/SVG/GIF/WebP → sprite mới, costume là ảnh, không có costume trống; `.sprite3` import vẫn chạy; HD upload (PNG→SVG) vẫn chạy vì là `image/svg+xml`.
- Regression: nút Paint không đổi; Upload Costume trên sprite được chọn không đổi; `npx eslint` sạch, test liên quan pass.

## Ngoài phạm vi
- Đổi `file-uploader.js` (`spriteUpload` nhánh ảnh giữ nguyên cho test cộng tác).
- Thay đổi UI sprite-selector.
