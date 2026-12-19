# Sửa lỗi "Phân tích với BeaBea" ở trang tải dự án + giới hạn 20 lượt/ngày

## Nguồn lỗi đã xác minh trong code

1. **Lỗi kiểu dữ liệu `project.json` (nguyên nhân chính khiến phân tích luôn lỗi khi tải từ editor):**
   - Editor lấy tệp từ `vm.saveProjectSb3DontZip()['project.json']` tại `scratch-gui/src/lib/mw/upload-to-workshop.js:82-85`. Giá trị này là **Uint8Array** (bằng chứng: `scratch-gui/node_modules/scratch-vm/test/integration/tw_save_project_sb3.js:75` truy cập `map['project.json'][0]` và so với `charCodeAt`), không phải string.
   - `postMessage` gửi nguyên Uint8Array sang TurboShare. Handler `DANV_IMPORT_PROJECT` ở `index.html:23406-23410` rẽ nhánh: string thì `JSON.parse`, còn lại là **object thì dùng thẳng làm `projectData`** → `projectData` thực chất là Uint8Array thô.
   - Hệ quả: `renderProjectAnalysisStats` (`index.html:23060`) đọc `targets` từ Uint8Array → toàn 0 nhưng card vẫn hiện vì `projectData` truthy (`index.html:23011`). Khi bấm phân tích, `analyzeProjectWithBeaBea` (`index.html:23177-23179`) làm `JSON.stringify(Uint8Array)` → chuỗi `{"0":123,"1":125,...}`, worker parse ra object không có `targets` → trả 400 `Invalid project structure` (`server-worker.js:8903-8905`) → người dùng thấy "không phân tích được".
2. **Worker nuốt lỗi HTTP của Gemini:** vòng lặp ở `server-worker.js:9012-9037` chỉ ghi `aiErrorDetail` khi `fetch` throw; nếu Gemini/proxy trả HTTP lỗi (400/404/429/5xx) thì bỏ qua lặng lẽ, cuối cùng trả 500 "AI returned invalid format" gây hiểu nhầm. Vòng lặp cũng không có timeout (3 key × 4 model chờ tuần tự), `generationConfig` thiếu ép JSON (`responseMimeType`), `maxOutputTokens: 2048` dễ cắt JSON giữa chừng, và parse regex chỉ gỡ fence đầu/cuối (`:9042`) nên model trả kèm chữ thừa là hỏng.
3. **Validate quá chặt:** worker bắt buộc đủ 5 trường (`:9050`) trong khi frontend chỉ dùng `description` + `credits` (`index.html:23213-23219`) — thiếu `summary/tags/complexity` là hỏng cả lượt.
4. **Chưa có giới hạn lượt:** endpoint `/api/project/analyze` là public (`:8888`), key Gemini bị dùng không giới hạn.

## Quyết định đã chốt với người dùng

- **Đối tượng đếm:** theo **tài khoản nếu có session hợp lệ**, không có thì theo **IP** (`CF-Connecting-IP`, hash SHA-256 như mẫu sẵn có). Endpoint giữ public.
- **Thời điểm tính lượt:** tăng bộ đếm **1 lần/request ngay trước khi gọi Gemini**, sau khi dữ liệu hợp lệ; các lần thử key×model nội bộ chỉ tính 1 lượt; request lỗi dữ liệu (400) không tốn lượt; AI lỗi sau khi đã đếm vẫn tốn lượt.
- **Cửa sổ reset:** cố định **24h từ lượt đầu tiên** trong cửa sổ (đúng cơ chế `allowMarketplaceSubmission`, `server-worker.js:316-337`).
- **Phạm vi sửa lỗi Uint8Array:** **cả hai phía** — TurboShare giải mã khi nhận, editor giải mã trước khi gửi.
- **Đường gọi Gemini:** **giữ nguyên proxy** `gemini-proxy-flame-mu.vercel.app` và tên biến `GEMINI_API_KEY*`; chỉ sửa cách bắt/lưu lỗi, thêm timeout, bỏ model `gemini-1.5-flash` đã ngừng hỗ trợ khỏi danh sách thử của endpoint analyze.

## Việc cần làm

### 1. Editor Turbo-IDE (repo mistwarp_code)
- `scratch-gui/src/lib/mw/upload-to-workshop.js` (đoạn 4b, khoảng dòng 79-89): chuẩn hoá `sb3Files['project.json']` về **string** trước khi đưa vào payload: string giữ nguyên; `Uint8Array`/`ArrayBuffer` dùng `TextDecoder('utf-8').decode(...)`; `Blob` (phòng khi VM đổi kiểu) dùng `await raw.text()`. Giữ nguyên các trường còn lại của payload và cơ chế `postMessage` + transfer list.
- `scratch-gui/test/unit/util/upload-to-workshop.test.js`: đổi mock `project.json` ở dòng 14-16 từ string sang `new TextEncoder().encode(JSON.stringify(...))`, khẳng định payload gửi đi chứa **string đã giải mã**; thêm một case giữ nguyên khi mock trả string.

### 2. Trang TurboShare — nhận dữ liệu từ editor (`C:\Coding Stuff\Engine\turboshare\index.html`)
- Handler `DANV_IMPORT_PROJECT` (khoảng dòng 23380-23468): chuyển listener thành `async`, thêm bước chuẩn hoá `projectJson` theo đúng các kiểu string / `Uint8Array` / `ArrayBuffer` / `DataView` / `Blob` / object thuần về một **chuỗi JSON duy nhất**; chỉ parse một lần từ chuỗi đó (giữ fallback cắt `{...}` hiện có ở dòng 23419-23433 cho chuỗi bị bọc thừa ký tự). Gán `pendingImportedData.projectJsonRaw` = chuỗi đã chuẩn hoá, `pendingImportedData.projectData` = object đã parse — hai trường luôn đi cùng nhau nên điều kiện hiện card (`:23011`) và điều kiện phân tích (`:23155`) không còn lệch nhau.

### 3. Trang TurboShare — gửi phân tích và hiển thị quota (`index.html` + fragment + locales)
- `analyzeProjectWithBeaBea` (khoảng dòng 23153-23239):
  - Gửi `projectData` (object đã parse) trong body `{ projectJson: ... }` thay cho chuỗi raw bị double-encode; nếu không có object thì gửi chuỗi raw. Worker đã chấp nhận cả object lẫn string (`server-worker.js:8897`) nên tương thích ngược.
  - Nếu đã đăng nhập, kèm `username` + `sessionToken` lấy từ `currentUser` (đã có sẵn ở `index.html:14842`, lưu trong `localStorage 'danv_user'`) để worker tính quota theo tài khoản; chưa đăng nhập thì không kèm (worker dùng IP).
  - Xử lý quota trả về: đọc `data.analysisLimit {limit, used, remaining, resetAt}` khi thành công và cả khi 429; hiện nhãn quota cạnh nút, lưu cache hiển thị vào `localStorage` (kèm định danh subject: username hoặc `anon`) để lần mở trang sau vẫn hiện đúng số lượt còn lại và vô hiệu hoá nút khi đã hết cho tới `resetAt`.
  - Khối `finally` hiện bật lại nút vô điều kiện — sửa để không bật lại khi quota = 0 và chưa tới `resetAt`. Toast riêng cho 429 bằng khoá i18n mới kèm thời điểm reset (định dạng giờ VN từ `resetAt`).
  - Trong `showUploadNew` (`:23008-23020`), khôi phục trạng thái quota từ cache khi hiện card phân tích.
- `route-fragments/uploadView.txt`: thêm một dòng hiển thị quota (`id="uploadAnalyzeQuota"`, mặc định ẩn) ngay dưới nút `#btnAnalyzeProject` trong card phân tích.
- Locales `locales/vi.json` (cạnh các khoá `upload_analyze_*` ở dòng 1472-1478) và `locales/en.json`, các locale còn lại (zh-CN/th/pt/ja/es) thêm bản tiếng Anh tạm: `upload_analyze_rate_limited` và `upload_analyze_quota_label` với placeholder `{remaining}`/`{limit}`/`{resetAt}` — hàm `t(key, params)` đã hỗ trợ thay `{param}` tại `index.html:15395-15401`.

### 4. Worker — giới hạn 20 lượt/ngày (`server-worker.js`)
- Thêm helper cạnh `allowMarketplaceSubmission` (`:316-337`), theo đúng mẫu đó:
  - Bảng D1 `BeaBea_Analysis_Limits(subject_hash TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL)`, tạo lười bằng `CREATE TABLE IF NOT EXISTS` ngay trong helper; dọn dòng hết hạn xác suất 2% như mẫu cũ.
  - Subject: nếu `payloadBody.username`/`sessionToken` hợp lệ qua `verifyUserFull` (`:2813`, trả `null` an toàn khi thiếu token ở `:2820`) và không bị ban (`isBanned`) → hash của `"user:" + username.toLowerCase()`; ngược lại hash của `"ip:" + CF-Connecting-IP`.
  - Upsert nguyên tử kiểu mẫu cũ: lần đầu đặt `count=1, reset_at=now+24h`; hết cửa sổ thì reset `count=1` và mốc mới; `RETURNING count, reset_at`. Trả `allowed = count <= 20` kèm `used`, `remaining = max(0, 20-count)`, `resetAt`.
  - Nếu `env.DB` không tồn tại (môi trường dev thiếu binding) → **fail-open**: bỏ qua giới hạn, `console.warn`, không làm hỏng tính năng phân tích.
- Trong handler `/api/project/analyze` (`:8888-9064`): sau khi validate `targets` hợp lệ (`:8903-8905`) và **trước** vòng gọi Gemini, gọi helper; nếu vượt quá trả **429** `{success:false, error_code:"ANALYZE_RATE_LIMITED", error: <thông điệp tiếng Việt>, limit:20, used, remaining:0, resetAt}` và không gọi AI. Response thành công (`:9054-9063`) bổ sung `analysisLimit` để frontend hiện số lượt. Giữ nguyên các exemption bot-blocker sẵn có cho endpoint này (`:2276`, `:2297`).

### 5. Worker — sửa độ tin cậy của vòng gọi Gemini (giữ nguyên proxy)
- Trong nhánh `!aiRes.ok`: đọc status và một đoạn body phản hồi, ghi vào `aiErrorDetail` dạng `HTTP <status>: <snippet>` và `console.error` kèm tên model + thứ tự key (không log key), rồi mới thử tiếp. Nhờ đó lỗi thật luôn lộ ở `detail` thay vì thông điệp "invalid format" gây nhầm.
- Thêm `AbortController` timeout từng lần thử (mẫu ở `:1568-1584`, nhưng đặt 15 giây cho generateContent thay vì 3 giây của decisions), `clearTimeout` trong `finally`.
- Bỏ `"gemini-1.5-flash"` khỏi `modelsToTry` của endpoint analyze; giữ `gemini-2.5-flash`, `gemini-flash-lite-latest`, `gemini-flash-latest` qua proxy như cũ.
- `generationConfig`: thêm `responseMimeType: "application/json"`, tăng `maxOutputTokens` 2048 → 4096.
- Parse cứng cáp hơn: gỡ mọi ``` fence ở bất kỳ vị trí nào trước, `JSON.parse` thử; thất bại thì cắt substring từ dấu `{` đầu tới `}` cuối rồi parse lại lần hai.
- Nới validate thành chỉ bắt buộc `description` + `credits`; thiếu trường phụ thì điền mặc định: `summary` = "", `tags` = [] (ép mảng, tối đa 5 phần tử dạng chuỗi), `complexity` suy từ quy mô dự án (nhiều block/extension → `advanced`, vừa → `intermediate`, còn lại → `beginner`).
- Chặn payload quá khổ trước khi đếm lượt: nếu chuỗi hoá `projectJson` vượt ~5MB thì trả 413 (worker chỉ cần bản tóm tắt số liệu đã trích ở `:8951-8964`, không cần toàn bộ tệp).

### 6. Ngoài phạm vi
- Extension BeaBea trong editor (`BeaBeaCodingAgent.js`, `TurboForge.js`) dùng Pollinations — tính năng khác, không đụng.
- Vòng gọi Gemini của BeaBea chat trong worker (`:12157-12189`) cũng đang nuốt lỗi HTTP tương tự nhưng không thuộc yêu cầu này; chỉ ghi nhận để xử lý sau, tránh mở rộng phạm vi sửa.
- Không đổi endpoint/proxy Gemini, không đổi tên secret, không bắt buộc đăng nhập để phân tích.

## Thứ tự triển khai và rollback
1. Worker trước (tương thích ngược: chấp nhận cả string lẫn object, frontend cũ bỏ qua `analysisLimit`), rồi tới `index.html` + `route-fragments/uploadView.txt` + locales, cuối cùng là editor + test.
2. Repo turboshare không có file cấu hình wrangler trong `server-worker/` — người triển khai dùng đúng quy trình deploy worker hiện hành của dự án, không tự chế cấu hình mới; sau khi deploy worker thì deploy tĩnh (index/fragment/locales) và build editor.
3. Rollback: hoàn nguyên từng commit theo repo tương ứng; bảng `BeaBea_Analysis_Limits` tạo lười trong D1 vô hại nếu giữ nguyên.

## Kiểm chứng
- **Tái hiện trước khi sửa (tuỳ chọn, rẻ):** mở editor → Upload to TurboShare → trang upload hiện card với số liệu toàn 0; DevTools thấy body POST `/api/project/analyze` bắt đầu bằng `{"0":123...}` và response 400 `Invalid project structure`.
- **Unit test editor:** chạy test của `upload-to-workshop.test.js` sau khi đổi mock sang Uint8Array — mong đợi payload `projectJson` là string JSON đã giải mã.
- **E2E thủ công trên bản deploy:** import một dự án thật từ editor → card hiện số sprite/block đúng thực tế → bấm "Phân tích bằng BeaBea" → `upDesc`/`upCredits` được điền, toast thành công, nhãn quota hiện còn 19/20; lặp đủ 20 lượt thì lượt 21 trả 429, toast báo hết lượt kèm giờ reset, cả hai nút bị vô hiệu hoá tới khi qua `resetAt`. Đăng xuất (xoá `danv_user`) vẫn phân tích được nhưng ăn quota theo IP; đăng nhập tài khoản khác trên cùng IP thì quota tách riêng theo tài khoản. Kiểm tra `wrangler tail`/log của worker thấy `detail` chứa HTTP status thật khi Gemini/proxy lỗi (không còn thông điệp "invalid format" khó hiểu).
