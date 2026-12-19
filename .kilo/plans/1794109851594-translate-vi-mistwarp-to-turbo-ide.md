# Plan: Replace "MistWarp" with "Turbo-IDE" in translate-vi-final.js values

## Goal
Replace every Vietnamese translation value containing "MistWarp" with "Turbo-IDE" in `scratch-gui/translate-vi-final.js`, without breaking the translation lookup.

## Constraint (do not break)
- The English KEYS (left of `:`) must stay exactly "MistWarp" because `T[enText]` looks them up against `english-fallback.json`. Changing a key makes its translation fall back to English.
- Only the Vietnamese VALUES (right of `: "`) change.
- Line 792's value already reads "Turbo-IDE" — leave it; only its key says "MistWarp" and must stay.

## Edits (value-only, `replaceAll: true` to cover duplicated sections)
None of these substrings appear in any English key, so they are value-safe. Replacements never reintroduce "MistWarp", so order is irrelevant.

| oldString (value side) | newString |
|---|---|
| "Trang chủ MistWarp" | "Trang chủ Turbo-IDE" |
| "Dự án MistWarp" | "Dự án Turbo-IDE" |
| "Tệp > Lưu lên MistWarp" | "Tệp > Lưu lên Turbo-IDE" |
| "cùng phiên bản MistWarp." | "cùng phiên bản Turbo-IDE." |
| "chưa được lưu lên MistWarp" | "chưa được lưu lên Turbo-IDE" |
| "sau Lưu lên MistWarp" | "sau Lưu lên Turbo-IDE" |
| "trực tiếp từ MistWarp." | "trực tiếp từ Turbo-IDE." |
| "Trò chơi MistWarp" | "Trò chơi Turbo-IDE" |
| "JSON của MistWarp" | "JSON của Turbo-IDE" |
| "lên MistWarp mỗi" | "lên Turbo-IDE mỗi" |
| "trên MistWarp." | "trên Turbo-IDE." |
| "sử dụng MistWarp trên" | "sử dụng Turbo-IDE trên" |
| "MistWarp không gửi" | "Turbo-IDE không gửi" |
| "theo dõi MistWarp trên GitHub." | "theo dõi Turbo-IDE trên GitHub." |
| "lên MistWarp hoặc" | "lên Turbo-IDE hoặc" |
| "lên MistWarp và chơi" | "lên Turbo-IDE và chơi" |
| "Trò chuyện MistWarp chạy" | "Trò chuyện Turbo-IDE chạy" |
| "Discord MistWarp" | "Discord Turbo-IDE" |
| "nhà sáng tạo MistWarp khác" | "nhà sáng tạo Turbo-IDE khác" |
| "máy chủ trò chuyện MistWarp." | "máy chủ trò chuyện Turbo-IDE." |
| "trong MistWarp sẽ thấy" | "trong Turbo-IDE sẽ thấy" |
| "lưu lên MistWarp được" | "lưu lên Turbo-IDE được" |
| "vào MistWarp. Nó có thể" | "vào Turbo-IDE. Nó có thể" |

## Coverage
These cover all 33 grep matches (incl. duplicated blocks at lines ~501/1131, 622, 648/1425, 670/1391, 710/1472, 833/1159, 834/1160, 1093, 1101, 1201, 1519). Line 792 value already correct.

## Validation
1. After edits, grep `MistWarp` in the file — remaining matches must be ONLY on English key side.
2. Confirm no value still contains "MistWarp" and line 792 value stays "Turbo-IDE".
3. Run the script (node translate-vi-final.js) to confirm it writes vi-translations-output.json without syntax errors and the count log prints.
4. Spot-check a few translated outputs read naturally in Vietnamese.

## Rollback
None needed; edits are value-only string substitutions. Revert via git if a mistake is found.