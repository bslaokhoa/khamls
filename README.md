# App Khám Lâm Sàng Bs Phước (PWA + Firebase REST Sync)

Cấu trúc file hiện tại:
- `index.html`: Khung giao diện chính (topbar, danh sách buồng, 7 tab: overview, intake, labs, orders, tools, round, repository, modals).
- `style.css`: Toàn bộ CSS giao diện (mobile + desktop).
- `data.js`: Dữ liệu mặc định (`DEFAULT_LAB_CATALOG`, `DEFAULT_CLINICAL_TOOLS`, `DEFAULT_RULE_PACK`, `BASE_DRUG_SUGGESTIONS`).
- `core.js`: State (`db`, `rulePack`, `uiState`), `localStorage`, Undo/Redo, `escapeHtml`, `hideMobileKeyboard`, nút xóa `✕`, gợi ý xổ xuống (`openFocusAc`), biểu đồ SVG, danh sách buồng (`renderWardList`).
- `medical-record.js`: Header bệnh nhân, tab Tổng quan, tab Bệnh án (nhập/xem, sinh hoạt, tì đè), tab CLS (thêm/sửa/xóa), tab Đơn thuốc.
- `round-tools.js`: Tab Công cụ (thang điểm, bơm tiêm điện, lợi tiểu), tab Đi buồng (`renderRoundSection`, `saveWardRound`), tab Kho gợi ý, các modal (Tiếp nhận, Sinh hiệu, Vấn đề, Kết hồ sơ).
- `sync-init.js`: Xuất/nhập JSON, Firebase Auth & Firestore REST sync (`syncAllPatientsToFirestore`), bảng ma trận CLS (`renderLabsByDateList`), `showToast`, Enter lưu nhanh (`saveAllIntakeExamSilently`, `saveRoundInlineFieldOnEnter`), sửa phiếu đi buồng (`loadRoundIntoEntryForm`), khởi tạo app.
- `manifest.json` & `sw.js`: Cấu hình PWA và chạy offline (khi cập nhật code cần tăng `CACHE_NAME` trong `sw.js`).
- rx-auditor.js: PRESCRIPTION & BHYT AUDITOR module dữ liệu duyệt đơn
