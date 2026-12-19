# Plan: Turbo-IDE Miraheze Wiki Page — Chi tiết (mạng xã hội, cộng tác real-time, đồng bộ, Extension Store, tiện ích)

## Goal

Viết nội dung wikitext MediaWiki cho trang Wiki Miraheze của TurboShare/Turbo-IDE. Nội dung phải:
- Ngắn gọn, câu đơn, từ phổ biến (phong cách PenguinMod), không từ nâng cao.
- Tập trung vào: mạng xã hội (TurboShare, bạn bè, hồ sơ, chia sẻ), cộng tác real-time (phòng làm việc, mã phòng, mời bạn, con chuột trực tiếp), đồng bộ dự án (lưu tự động, nhiều thiết bị, lịch sử, khôi phục).
- Bổ sung cơ chế cơ bản: Extension Store (cửa hàng tiện ích), danh sách tiện ích có sẵn, cloud variables, Asset Marketplace, git, restore points.
- Chỉ viết tính năng thật đã có trong docs/repo (không bịa).
- Dùng cú pháp wikitext MediaWiki (Miraheze), KHÔNG dùng Markdown.
- Sẵn sàng sao chép vào trình chỉnh sửa trang wiki Miraheze.

## Context (đã xác minh từ codebase)

### Nền tảng wiki (Miraheze = MediaWiki wikitext)
- Heading: `== Level 2 ==` (mục lớn), `=== Level 3 ===` (mục con). Level 1 `=` dành cho tiêu đề trang.
- In đậm: `'''bold'''`; in nghiêng: `''italic''`.
- Liên kết nội bộ: `[[Tên Trang]]` hoặc `[[Tên Trang|hiển thị]]`.
- Liên kết ngoài: `[https://url.com]` hoặc `[https://url.com văn bản]`.
- Danh sách: `* mục` (dấu đầu dòng), `# mục` (số).
- Mã: `<code>...</code>` hoặc dòng bắt đầu bằng khoảng trắng.
- Ảnh: `[[File:Tên.jpg|thumb|Chú thích]]`.
- Thể loại: `[[Category:Tên thể loại]]`.
- Mục lục xuất hiện tự động khi ≥ 4 heading.

### Thông tin thực tế từ codebase (không bịa)
- Turbo-IDE là mod của TurboWarp, làm bởi nhóm DANV (TurboWS). Trang docs: `https://editor.turboshare.org.uk/docs/` (`.github/profile/README.md:1-10`).
- Tài khoản: TurboShare cung cấp đăng nhập, quản lý thông tin xác thực. Không cần tài khoản để tạo/sửa/lưu về máy (`.kilo/plans/...` + `docs/docs/community/safety-and-account-controls.md:6`).
- TurboForge Studio (extension `turboforge`): tạo tiện ích tùy chỉnh, trợ lý AI BeaBea, xuất mã JS (`scratch-gui/TurboWS/Extensions/TurboForge.js`).
- Extension Store: `docs/docs/extensions/extension-store.md`; code `scratch-gui/src/components/tw-extension-library/extension-library.jsx` và `containers/extension-library.jsx`. Duyệt/cài/xuất bản tiện ích; ảnh bìa ≤ 2 MB, file JS ≤ 2 MB, chờ admin duyệt.
- Tiện ích có sẵn (built-in + TurboShare): Turbo-IDE Blocks (`tw`), Patching, Custom Extension, Music, Pen, Video Sensing, Face Sensing, Text to Speech, Translate, Makey Makey, micro:bit, EV3, BOOST, WeDo 2.0, Force & Acceleration, danvCloudDB, danvWowEconomy, EmbedWindowsv2, TurboForge Studio, BeaBea Coding Agent, G3 Physics/Particles/Lighting/Kamera (`scratch-gui/src/lib/libraries/extensions/index.jsx:70-633`).
- Cloud variables: `docs/docs/advanced/cloud-variables.md` (biến `☁`, chỉ số, duyệt real-time, server `wss://clouddata.turbowarp.org`).
- Asset Marketplace: `docs/docs/editor/asset-marketplace.md` (menu Project → Asset Store; danh mục All/Sprites/Backgrounds/Music/Sound effects/UI; thêm vào sprite/stage; nút Upload).
- Git version control: `docs/docs/editor/git.md` (Tools → Version history; History/Branches/Connections; restore phiên bản).
- Restore points: `docs/docs/editor/restore-points.md` (tự động mỗi 5 phút, thủ công File → Create restore point; File → Restore points Alt+R; lưu trong trình duyệt, không upload).
- Live collaboration: `docs/docs/editor/collaboration.md` (Tools → Live Collaboration; tạo/góp phòng bằng mã phòng URL `?room=`; bạn bè TurboShare; mời/xem yêu cầu vào; con chuột trực tiếp; chủ trì kick/công khai-riêng tư; tính năng alpha).
- Giao tiếp xã hội: mute/block, báo cáo, xuất/xoá dữ liệu (`docs/docs/community/safety-and-account-controls.md`).

## Quyết định thiết kế

1. Cú pháp wikitext MediaWiki (Miraheze), KHÔNG Markdown.
2. Tiếng Việt ngắn gọn, câu đơn, không từ nâng cao.
3. Trang có 6 mục lớn: Giới thiệu, Mạng xã hội, Cộng tác real-time, Đồng bộ dự án, Tiện ích & cửa hàng, Cách bắt đầu, Xem thêm.
4. Mỗi mục lớn có 2–4 mục con logic.
5. Chỉ ghi tính năng thật đã có trong repo/docs.
6. Liên kết nội bộ `[[...]]` và liên kết ngoài `[https://...]` phù hợp.
7. Không tạo file wiki trong repo; chỉ cung cấp nội dung wikitext sẵn sàng dán.

## Cấu trúc trang chi tiết

### == Turbo-IDE == (mục lớn 1: Giới thiệu)
- Turbo-IDE là công cụ chỉnh sửa cho TurboWarp, làm bởi nhóm DANV (TurboWS).
- Dùng để tạo game, hoạt ảnh, tiện ích cho Scratch, chạy trên trình chỉnh sửa Turbo-IDE.
- Không cần tài khoản để bắt đầu; đăng nhập TurboShare để xuất bản và đồng bộ.
- Liên kết ngoài đến trang docs và trang chủ.

### == Kết nối mạng xã hội == (mục lớn 2)
=== Tài khoản TurboShare ===
- Đăng nhập bằng TurboShare. TurboShare quản lý mật khẩu và khôi phục; Turbo-IDE dùng tên người dùng để nhận diện.
- Không bắt buộc tài khoản để tạo/sửa/lưu về máy.
=== Hồ sơ người dùng ===
- Mỗi người có hồ sơ: tên, hình đại diện, dự án đã làm.
- Vào hồ sơ người khác để xem công việc.
=== Bạn bè và theo dõi ===
- Thêm bạn bè TurboShare. Biết ai đang online trên Turbo-IDE.
- Theo dõi người dùng để thấy dự án mới.
=== Chia sẻ dự án ===
- Chia sẻ liên kết dự án; người khác bấm để mở trên Turbo-IDE.
- Remix dự án của người khác.

### == Công tác cùng lúc (thời gian thực) == (mục lớn 3)
=== Phòng làm việc chung ===
- Mở Tools → Live Collaboration.
- Tạo phòng mới: nhận mã phòng và URL chia sẻ (`?room=`), bạn là chủ phòng.
- Vào phòng đã có: nhập mã phòng.
- Chia sẻ URL để bạn bè vào.
=== Mời bạn bè ===
- Nếu đăng nhập TurboShare, thấy bạn bè đang mở Turbo-IDE.
- Gửi lời mời sửa dự án cùng bạn (hết hạn 2 phút).
- Yêu cầu vào phòng bạn bè đang ở; chủ phòng chấp nhận hoặc từ chối.
=== Con chuột trực tiếp ===
- Thấy tên, hình đại diện, và con chuột của mọi người trong phòng.
- Thấy mỗi người đang làm gì (ví dụ "Sửa mã trong Sprite1").
=== Quyền chủ phòng ===
- Chủ phòng có thể kick người tham gia.
- Đặt phòng công khai (ai có mã cũng vào) hoặc riêng tư (phải chờ duyệt).
- Trong phòng riêng, duyệt hoặc từ chối yêu cầu vào.
=== Lưu ý ===
- Tính năng alpha, có thể bị lỗi. Giữ điểm lưu hoặc bản sao trước khi dùng.

### == Đồng bộ dự án == (mục lớn 4)
=== Lưu tự động ===
- Dự án lưu lên đám mây qua TurboShare. Không phải nhấn lưu liên tục.
=== Nhiều thiết bị ===
- Đăng nhập TurboShare trên máy tính, máy tính bảng, điện thoại.
- Dự án đồng bộ giữa thiết bị; bắt đầu trên máy này, tiếp tục trên máy khác.
=== Lịch sử phiên bản ===
- Giữ các bản lưu trước. Quay về bản cũ khi cần.
=== Khôi phục điểm lưu ===
- Tự động mỗi 5 phút, hoặc thủ công qua File → Create restore point.
- File → Restore points (Alt+R) để tải lại hoặc xóa điểm lưu.
- Điểm lưu nằm trong trình duyệt, không upload lên đâu.

### == Tiện ích & cửa hàng == (mục lớn 5)
=== Tiện ích có sẵn ===
- Turbo-IDE Blocks (phím cuối cùng, nút chuột).
- Patching, Custom Extension, Music, Pen, Video Sensing, và các tiện ích phần cứng (micro:bit, EV3, BOOST, v.v.).
- Tiện ích TurboShare: danvCloudDB, danvWowEconomy, EmbedWindowsv2, TurboForge Studio, BeaBea Coding Agent, G3 engine.
=== TurboForge Studio ===
- Tạo tiện ích tùy chỉnh với trợ lý AI BeaBea.
- Thêm/sửa/xóa khối lệnh; đổi tên, màu, ID tiện ích.
- Xuất mã JavaScript để nạp vào Turbo-IDE.
=== Cửa hàng tiện ích (Extension Store) ===
- Mở Tools → Extensions Store.
- Duyệt, tìm kiếm, lọc tiện ích cộng đồng; cài một lần nhấp; khối lưu với dự án.
- Xuất bản tiện ích: ID, tên, tác giả, phiên bản, mô tả, ảnh bìa (≤ 2 MB), file JS (≤ 2 MB); chờ admin duyệt.
=== Biến đám mây ===
- Biến `☁` chia sẻ real-time giữa mọi người mở cùng dự án.
- Chỉ chứa số; dùng cho bảng xếp hạng, bộ đếm khách.
=== Asset Marketplace ===
- Mở Project → Asset Store.
- Duyệt hình ảnh và âm thanh theo danh mục (All, Sprites, Backgrounds, Music, Sound effects, UI).
- Thêm vào sprite hoặc sân khấu; nút Upload để thêm tài sản của riêng bạn.
=== Git kiểm soát phiên bản ===
- Tools → Version history; xem lịch sử, tạo nhánh, gộp nhánh.

### == Cách bắt đầu == (mục lớn 6)
# Đăng nhập TurboShare (hoặc bỏ qua để dùng ngay).
# Tạo dự án mới hoặc mở dự án cũ.
# Mở Tools → Live Collaboration để mời bạn bè sửa cùng.
# Mở Tools → Extensions Store để cài tiện ích, hoặc TurboForge để tạo tiện ích mới.
# Lưu dự án để đồng bộ trên nhiều thiết bị.

### == Xem thêm == (mục lớn 7)
- [[TurboWarp]]
- [[TurboForge]]
- [[BeaBea]]
- [https://editor.turboshare.org.uk/docs/ Trang docs Turbo-IDE]
- [[Category:Turbo-IDE]]

## Tasks (theo thứ tự thực hiện)

1. Đọc lại plan này và xác nhận cấu trúc 7 mục lớn phù hợp với yêu cầu user.
2. Viết nội dung wikitext cho mỗi mục, dùng cú pháp MediaWiki, tiếng Việt ngắn gọn.
3. Chèn liên kết nội bộ `[[...]]` và liên kết ngoài `[https://...]` tại nơi phù hợp.
4. Thêm `[[Category:Turbo-IDE]]` ở cuối.
5. Kiểm tra cú pháp wikitext: không thiếu `]]`, `==`, `'''`, `''`; không dùng Markdown `#`, `**`, `[text](url)`.
6. Kiểm tra chỉ ghi tính năng thật đã có trong repo/docs (đã liệt kê ở Context).
7. Xuất nội dung wikitext cuối cùng sẵn sàng sao chép vào trình chỉnh sửa trang wiki Miraheze.

## Validation

1. Nội dung dùng cú pháp wikitext MediaWiki (Miraheze), không phải Markdown.
2. Có mục lớn riêng cho: mạng xã hội, cộng tác real-time, đồng bộ, tiện ích & cửa hàng, cơ chế cơ bản.
3. Mỗi mục lớn có ít nhất 2 mục con.
4. Có mục Cách bắt đầu (5 bước) và Xem thêm ở cuối.
5. Tiếng Việt ngắn gọn, câu đơn, không từ nâng cao.
6. Chỉ ghi tính năng thật từ repo/docs (Extension Store, danh sách extensions, cloud variables, Asset Marketplace, git, restore points, TurboForge, BeaBea, live collaboration).
7. Có liên kết nội bộ và liên kết ngoài phù hợp.
8. Có thể dán trực tiếp vào trình chỉnh sửa trang wiki Miraheze và lưu được.

## Out of scope

- Không tạo file wiki trong repo này (trang wiki nằm trên Miraheze).
- Không dịch sang tiếng Anh hay ngôn ngữ khác.
- Không thiết kế giao diện hay thay đổi mã nguồn Turbo-IDE.
- Không đăng/trang bị lên wiki thực tế (chỉ cung cấp nội dung wikitext).
