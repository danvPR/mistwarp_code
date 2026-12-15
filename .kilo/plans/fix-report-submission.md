# Plan: Khắc phục lỗi Báo cáo (Report) không gửi được

## Vấn đề
Khi người dùng nhấn "Gửi báo cáo" trên modal `reportModal`, frontend gọi `POST /api/report` (index.html:24117) nhưng request luôn thất bại và hiển thị toast "Lỗi kết nối Google Sheets...".

## Nguyên nhân gốc
Trong `worker.js`, handler `POST /api/report` (dòng 6480-6566). Khi Google Sheets trả về OK (`putRes.ok` ở dòng 6534), code có khối copy-paste nhầm từ tính năng chuỗi claim cặp (`cLastClaim`, `ty`, `tm`, `td`, `cStreak`, `dailyInfo` — tất cả không tồn tại trong phạm vi handler này):

```js
if (putRes.ok) {
    writeSuccess = true;if (cLastClaim) {  // cLastClaim không định nghĩa → ReferenceError
         try {
             const [ld, lm, ly] = cLastClaim.split('/');
             ...
             if (cStreak > 0) dailyInfo.coupleLostStreak = cStreak;
             cStreak = 0;
         } catch(e) { cStreak = 0; }
     }
    break;
}
```

`cLastClaim` không định nghĩa → ném `ReferenceError` → bị `catch(netErr)` bắt → `errDetail` gán, vòng lặp retry 3 lần hết → `writeSuccess` vẫn `false` → trả về 500 `Lỗi kết nối Google Sheets: ...`. Do đó báo cáo không bao giờ được ghi vào sheet `Reports`.

## Lệnh sửa
Sửa `worker.js` dòng 6535-6546:

```js
if (putRes.ok) {
    writeSuccess = true;
    break;
}
```

Xóa hoàn toàn khối `if (cLastClaim) { ... }` dư thừa, giữ `writeSuccess = true; break;` để kết thúc retry loop sau khi ghi sheet thành công.

## Rủi ro / biên độ
- Chỉ sửa trong nhánh `/api/report`; không động tới `/api/admin/get_reports` và `/api/admin/action` (`resolve_report`).
- Không thay đổi schema sheet `Reports` (các cột A:G vẫn như cũ: date, reporter, targetType, targetId, reason, status, feedback).
- reCAPTCHA vẫn được xác thực trước khi ghi (dòng 6484-6490), giữ nguyên.

## Xác thực sau khi sửa
1. Kiểm tra cú pháp `worker.js` (Node parse / worker builds nếu có lệnh lint/typecheck trong repo).
2. Handler `/api/report` với `putRes.ok` trả về `{ success: true, rowIndex: <số dòng> }` status 200.
3. Dòng mới được ghi vào sheet `Reports` tại dòng trống đầu tiên tìm được từ cột A.
4. `/api/admin/get_reports` vẫn trả về danh sách báo cáo và filter status `pending` bình thường.
5. Frontend `handleReportSubmit` hiển thị toast "Cảm ơn bạn đã báo cáo..." và đóng modal khi `res.success`.
