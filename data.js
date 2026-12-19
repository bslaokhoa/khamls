/* ==========================================================================
   1. PRESET LAB CATALOG & CLINICAL KNOWLEDGE / SUGGESTION BASE
   ========================================================================== */
const DEFAULT_LAB_CATALOG = [
  // Công thức máu
  { code: "WBC", name: "Bạch cầu (WBC)", unit: "G/L", group: "Công thức máu", low: 4.0, high: 10.0, isNumeric: true },
  { code: "NEU_PCT", name: "NEU%", unit: "%", group: "Công thức máu", low: 45, high: 75, isNumeric: true },
  { code: "NEU_ABS", name: "NEU#", unit: "G/L", group: "Công thức máu", low: 1.8, high: 7.5, isNumeric: true },
  { code: "LYM_PCT", name: "LYM%", unit: "%", group: "Công thức máu", low: 20, high: 35, isNumeric: true },
  { code: "LYM_ABS", name: "LYM#", unit: "G/L", group: "Công thức máu", low: 0.8, high: 3.5, isNumeric: true },
  { code: "MONO_PCT", name: "MONO%", unit: "%", group: "Công thức máu", low: 4, high: 10, isNumeric: true },
  { code: "MONO_ABS", name: "MONO#", unit: "G/L", group: "Công thức máu", low: 0.16, high: 1.0, isNumeric: true },
  { code: "EOS_PCT", name: "EOS%", unit: "%", group: "Công thức máu", low: 1, high: 8, isNumeric: true },
  { code: "EOS_ABS", name: "EOS#", unit: "G/L", group: "Công thức máu", low: 0.01, high: 0.8, isNumeric: true },
  { code: "BASO_PCT", name: "BASO%", unit: "%", group: "Công thức máu", low: 0, high: 2, isNumeric: true },
  { code: "BASO_ABS", name: "BASO#", unit: "G/L", group: "Công thức máu", low: 0, high: 0.2, isNumeric: true },
  { code: "IG_PCT", name: "IG%", unit: "%", group: "Công thức máu", low: 0.16, high: 0.61, isNumeric: true },
  { code: "RBC", name: "Hồng cầu (RBC)", unit: "T/L", group: "Công thức máu", low: 3.8, high: 5.5, isNumeric: true },
  { code: "HGB", name: "Hemoglobin (Hb)", unit: "g/L", group: "Công thức máu", low: 120, high: 160, isNumeric: true },
  { code: "HCT", name: "Hematocrit (HCT)", unit: "%", group: "Công thức máu", low: 35, high: 50, isNumeric: true },
  { code: "MCV", name: "MCV", unit: "fL", group: "Công thức máu", low: 78, high: 100, isNumeric: true },
  { code: "MCH", name: "MCH", unit: "pg", group: "Công thức máu", low: 26.7, high: 30.7, isNumeric: true },
  { code: "MCHC", name: "MCHC", unit: "g/L", group: "Công thức máu", low: 320, high: 350, isNumeric: true },
  { code: "RDW", name: "RDW", unit: "%", group: "Công thức máu", low: 12, high: 20, isNumeric: true },
  { code: "NRBC_PCT", name: "NRBC%", unit: "%", group: "Công thức máu", low: 0, high: 2.0, isNumeric: true },
  { code: "NRBC_ABS", name: "NRBC#", unit: "G/L", group: "Công thức máu", low: 0, high: 2.0, isNumeric: true },
  { code: "PLT", name: "Tiểu cầu (PLT)", unit: "G/L", group: "Công thức máu", low: 150, high: 450, isNumeric: true },
  { code: "MPV", name: "MPV", unit: "fL", group: "Công thức máu", low: 7, high: 12, isNumeric: true },

  // Chức năng thận
  { code: "CR", name: "Creatinin máu", unit: "µmol/L", group: "Chức năng thận", low: 53, high: 115, isNumeric: true },
  { code: "URE", name: "Ure máu", unit: "mmol/L", group: "Chức năng thận", low: 2.5, high: 7.5, isNumeric: true },
  { code: "EGFR", name: "eGFR (CKD-EPI)", unit: "ml/ph/1.73m²", group: "Chức năng thận", low: 60, high: 999, isNumeric: true },

  // Sinh hóa - Điện giải
  { code: "NA", name: "Natri máu (Na+)", unit: "mmol/L", group: "Sinh hóa - Điện giải", low: 135, high: 145, isNumeric: true },
  { code: "K", name: "Kali máu (K+)", unit: "mmol/L", group: "Sinh hóa - Điện giải", low: 3.5, high: 5.0, isNumeric: true },
  { code: "CL", name: "Clo máu (Cl-)", unit: "mmol/L", group: "Sinh hóa - Điện giải", low: 98, high: 107, isNumeric: true },
  { code: "CA", name: "Calci máu toàn phần", unit: "mmol/L", group: "Sinh hóa - Điện giải", low: 2.1, high: 2.6, isNumeric: true },
  { code: "MG", name: "Magie máu", unit: "mmol/L", group: "Sinh hóa - Điện giải", low: 0.7, high: 1.05, isNumeric: true },
  { code: "GLU", name: "Glucose máu", unit: "mmol/L", group: "Sinh hóa - Điện giải", low: 3.9, high: 7.8, isNumeric: true },
  { code: "HBA1C", name: "HbA1c", unit: "%", group: "Sinh hóa - Điện giải", low: 4.0, high: 6.5, isNumeric: true },
  { code: "AMYLASE", name: "Amylase máu", unit: "U/L", group: "Gan - Mật - Tụy", low: 28, high: 100, isNumeric: true },
  { code: "LIPASE", name: "Lipase máu", unit: "U/L", group: "Gan - Mật - Tụy", low: 13, high: 60, isNumeric: true },

  // Chức năng gan - Mật
  { code: "AST", name: "AST (GOT)", unit: "U/L", group: "Gan - Mật - Tụy", low: 0, high: 40, isNumeric: true },
  { code: "ALT", name: "ALT (GPT)", unit: "U/L", group: "Gan - Mật - Tụy", low: 0, high: 40, isNumeric: true },
  { code: "GGT", name: "GGT", unit: "U/L", group: "Gan - Mật - Tụy", low: 0, high: 40, isNumeric: true },
  { code: "BIL_T", name: "Bilirubin toàn phần", unit: "µmol/L", group: "Gan - Mật - Tụy", low: 0, high: 17.1, isNumeric: true },
  { code: "BIL_D", name: "Bilirubin trực tiếp", unit: "µmol/L", group: "Gan - Mật - Tụy", low: 0, high: 5.0, isNumeric: true },
  { code: "ALB", name: "Albumin máu", unit: "g/L", group: "Gan - Mật - Tụy", low: 35, high: 52, isNumeric: true },
  { code: "NH3", name: "NH3 máu", unit: "µmol/L", group: "Gan - Mật - Tụy", low: 16, high: 60, isNumeric: true },

  // Viêm - Nhiễm trùng
  { code: "CRP", name: "CRP định lượng", unit: "mg/L", group: "Viêm - Nhiễm trùng", low: 0, high: 5.0, isNumeric: true },
  { code: "PCT", name: "Procalcitonin (PCT)", unit: "ng/mL", group: "Viêm - Nhiễm trùng", low: 0, high: 0.05, isNumeric: true },

  // Tim mạch & Đông máu
  { code: "NTPROBNP", name: "NT-proBNP", unit: "pg/mL", group: "Tim mạch", low: 0, high: 125, isNumeric: true },
  { code: "TROPONIN", name: "Troponin I/T hs", unit: "ng/L", group: "Tim mạch", low: 0, high: 14, isNumeric: true },
  { code: "INR", name: "INR (Đông máu)", unit: "chỉ số", group: "Đông máu", low: 0.8, high: 1.2, isNumeric: true },

  // Khí máu - Hồi sức
  { code: "PH", name: "pH máu động mạch", unit: "", group: "Khí máu - Hồi sức", low: 7.35, high: 7.45, isNumeric: true },
  { code: "PCO2", name: "pCO2", unit: "mmHg", group: "Khí máu - Hồi sức", low: 35, high: 45, isNumeric: true },
  { code: "PO2", name: "pO2", unit: "mmHg", group: "Khí máu - Hồi sức", low: 80, high: 100, isNumeric: true },
  { code: "HCO3", name: "HCO3-", unit: "mmol/L", group: "Khí máu - Hồi sức", low: 22, high: 26, isNumeric: true },
  { code: "LACTATE", name: "Lactate máu", unit: "mmol/L", group: "Khí máu - Hồi sức", low: 0.5, high: 2.0, isNumeric: true },

  // Nước tiểu
  { code: "NA_URINE", name: "Natri niệu", unit: "mmol/L", group: "Nước tiểu", low: 160, high: 250, isNumeric: true },
  { code: "K_URINE", name: "Kali niệu", unit: "mmol/L", group: "Nước tiểu", low: 26, high: 123, isNumeric: true },
  { code: "CL_URINE", name: "Clo niệu", unit: "mmol/L", group: "Nước tiểu", low: 200, high: 270, isNumeric: true },
  { code: "CA_URINE", name: "Calci niệu", unit: "mmol/L", group: "Nước tiểu", low: 2.5, high: 7.5, isNumeric: true },
  { code: "URINE_SG", name: "Tỷ trọng nước tiểu (SG)", unit: "", group: "Nước tiểu", low: 1.01, high: 1.025, isNumeric: true },
  { code: "URINE_PH", name: "pH nước tiểu", unit: "", group: "Nước tiểu", low: 4.8, high: 7.5, isNumeric: true },
  { code: "URINE_PRO", name: "Protein niệu", unit: "g/L", group: "Nước tiểu", low: 0, high: 0.1, isNumeric: true },
  { code: "URINE_LEU", name: "Bạch cầu niệu", unit: "Leu/µL", group: "Nước tiểu", low: 0, high: 10, isNumeric: true },
  { code: "URINE_URO", name: "Urobilinogen niệu", unit: "µmol/L", group: "Nước tiểu", low: 0, high: 17, isNumeric: true },
  { code: "URINE_ALB_CR", name: "uACR (Albumin/Creatinin niệu)", unit: "mg/g", group: "Nước tiểu", low: 0, high: 30, isNumeric: true },
  { code: "URINE_GLU", name: "Glucose niệu", unit: "mô tả", group: "Nước tiểu", isNumeric: false },
  { code: "URINE_BIL", name: "Bilirubin niệu", unit: "mô tả", group: "Nước tiểu", isNumeric: false },
  { code: "URINE_KET", name: "Ketone niệu", unit: "mô tả", group: "Nước tiểu", isNumeric: false },
  { code: "URINE_NIT", name: "Nitrit niệu", unit: "mô tả", group: "Nước tiểu", isNumeric: false },
  { code: "URINE_BLD", name: "Hồng cầu niệu (BLD)", unit: "mô tả", group: "Nước tiểu", isNumeric: false },
  { code: "URINE_COLOR", name: "Màu sắc nước tiểu", unit: "mô tả", group: "Nước tiểu", isNumeric: false },
  { code: "URINE_CLARITY", name: "Độ trong nước tiểu", unit: "mô tả", group: "Nước tiểu", isNumeric: false },

  // Siêu âm
  { code: "ECHO", name: "Siêu âm tim", unit: "mô tả", group: "Siêu âm", isNumeric: false },
  { code: "US_ABD", name: "Siêu âm bụng tổng quát", unit: "mô tả", group: "Siêu âm", isNumeric: false },
  { code: "US_KUB", name: "Siêu âm thận – tiết niệu", unit: "mô tả", group: "Siêu âm", isNumeric: false },
  { code: "US_PLEURA", name: "Siêu âm màng phổi / dịch màng phổi", unit: "mô tả", group: "Siêu âm", isNumeric: false },
  { code: "US_DVT", name: "Siêu âm Doppler tĩnh mạch chi dưới", unit: "mô tả", group: "Siêu âm", isNumeric: false },
  { code: "US_CAROTID", name: "Siêu âm Doppler động mạch cảnh", unit: "mô tả", group: "Siêu âm", isNumeric: false },
  { code: "US_THYROID", name: "Siêu âm tuyến giáp", unit: "mô tả", group: "Siêu âm", isNumeric: false },
  { code: "US_SOFT", name: "Siêu âm phần mềm / hạch", unit: "mô tả", group: "Siêu âm", isNumeric: false },
  { code: "US_FIBRO", name: "Siêu âm đàn hồi mô gan (FibroScan/ARFI)", unit: "mô tả", group: "Siêu âm", isNumeric: false },

  // Chẩn đoán hình ảnh & TDCN
  { code: "ECG", name: "Điện tâm đồ (ECG)", unit: "mô tả", group: "Chẩn đoán hình ảnh & TDCN", isNumeric: false },
  { code: "CXR", name: "X-quang ngực thẳng", unit: "mô tả", group: "Chẩn đoán hình ảnh & TDCN", isNumeric: false },
  { code: "CT_CHEST", name: "CT-Scan ngực", unit: "mô tả", group: "Chẩn đoán hình ảnh & TDCN", isNumeric: false },
  { code: "CT_ABD", name: "CT-Scan bụng – chậu", unit: "mô tả", group: "Chẩn đoán hình ảnh & TDCN", isNumeric: false },
  { code: "CT_BRAIN", name: "CT-Scan sọ não", unit: "mô tả", group: "Chẩn đoán hình ảnh & TDCN", isNumeric: false },
  { code: "ENDO_GI", name: "Nội soi dạ dày – tá tràng", unit: "mô tả", group: "Chẩn đoán hình ảnh & TDCN", isNumeric: false }
];

const DEFAULT_CLINICAL_TOOLS = [
  {
    id: "mand_admission_triage",
    name: "Checklist Tiếp nhận & An toàn Nội trú",
    diseaseTag: "Tất cả bệnh nhân nội trú",
    priorityRank: 1,
    type: "checklist_panel",
    checklistItems: [
      { label: "Khai thác đầy đủ lý do vào viện, 7 thuộc tính triệu chứng & bệnh sử", points: 1 },
      { label: "Xác nhận tiền sử dị ứng thuốc / thức ăn & ghi rõ trên đầu hồ sơ", points: 1 },
      { label: "Đo sinh hiệu đầy đủ (Mạch, HA, Nhịp thở, SpO2, Nhiệt độ, Cân nặng)", points: 1 },
      { label: "Lập danh sách vấn đề lâm sàng & mục tiêu điều trị ban đầu", points: 1 },
      { label: "Kiểm tra tương tác thuốc – CLS – bệnh kèm trước khi ký y lệnh", points: 1 }
    ],
    thresholdHigh: 1,
    highText: "Còn hạng mục cần bổ sung trước khi hoàn thiện hồ sơ.",
    lowText: "Đã hoàn tất checklist ban đầu."
  },
  {
    id: "mand_hf_acute_bundle",
    name: "Đánh giá Suy tim cấp / Phù phổi cấp (ESC)",
    diseaseTag: "Suy tim cấp / Phù phổi cấp",
    priorityRank: 2,
    type: "checklist_panel",
    checklistItems: [
      { label: "Đánh giá kiểu lâm sàng suy tim cấp (Ấm/Lạnh × Ướt/Khô) & tình trạng tưới máu mô", points: 1 },
      { label: "Đo NT-proBNP / BNP, Ion đồ (Na+, K+), Ure, Creatinin/eGFR, Troponin, ECG 12 chuyển đạo, X-quang ngực", points: 1 },
      { label: "Theo dõi cân nặng hằng ngày, dịch vào/ra 24h & thể tích nước tiểu (ml/giờ)", points: 1 },
      { label: "Đánh giá đáp ứng lợi tiểu (Natri niệu 2h & lượng nước tiểu 6h) & điều chỉnh liều lợi tiểu", points: 1 },
      { label: "Rà soát tứ trụ GDMT (ARNI/ACEi, Chẹn beta, MRA, SGLT2i) & dự phòng huyết khối tĩnh mạch", points: 1 }
    ],
    thresholdHigh: 1,
    highText: "Chưa đủ gói đánh giá Suy tim cấp/Phù phổi (ESC).",
    lowText: "Đã hoàn tất đánh giá Suy tim cấp/Phù phổi."
  },
  {
    id: "mand_cirrhosis_bundle",
    name: "Đánh giá Xơ gan & Biến chứng (AASLD / EASL)",
    diseaseTag: "Xơ gan / Cổ trướng / Bệnh não gan",
    priorityRank: 3,
    type: "checklist_panel",
    checklistItems: [
      { label: "Tính điểm Child-Pugh & MELD-Na đánh giá mức độ suy chức năng gan", points: 1 },
      { label: "Xét nghiệm Bilirubin TP/TT, Albumin, INR, CTM (tiểu cầu), Creatinin, Na+, AST/ALT", points: 1 },
      { label: "Siêu âm bụng tầm soát cổ trướng & chọc dò dịch báng chẩn đoán nếu mới xuất hiện/sốt/đau bụng", points: 1 },
      { label: "Đánh giá bệnh não gan (West Haven) & tìm yếu tố thúc đẩy", points: 1 },
      { label: "Dự phòng xuất huyết giãn TMTQ & tránh thuốc độc gan / NSAID", points: 1 }
    ],
    thresholdHigh: 1,
    highText: "Chưa đủ gói đánh giá Xơ gan.",
    lowText: "Đã hoàn tất gói đánh giá Xơ gan."
  },
  {
    id: "mand_pancreatitis_bundle",
    name: "Đánh giá Viêm tụy cấp (ACG / Atlanta)",
    diseaseTag: "Viêm tụy cấp",
    priorityRank: 4,
    type: "checklist_panel",
    checklistItems: [
      { label: "Xác nhận tiêu chuẩn chẩn đoán (≥ 2/3: đau bụng kiểu tụy, Lipase/Amylase ≥ 3× ULN, hình ảnh học)", points: 1 },
      { label: "Phân tầng mức độ nặng & tiên lượng (BISAP, SIRS, suy tạng theo Marshall hiệu chỉnh)", points: 1 },
      { label: "Xét nghiệm Lipase/Amylase, CTM (Hct), CRP, Glucose, Canxi, Triglyceride, Ure/Creatinin", points: 1 },
      { label: "Hồi sức dịch tinh thể có kiểm soát (ưu tiên Ringer Lactate), giảm đau & theo dõi nước tiểu", points: 1 },
      { label: "Tìm nguyên nhân (siêu âm gan mật tìm sỏi, rượu, tăng Triglyceride) & nuôi dưỡng sớm", points: 1 }
    ],
    thresholdHigh: 1,
    highText: "Chưa đủ gói đánh giá Viêm tụy cấp.",
    lowText: "Đã hoàn tất gói đánh giá Viêm tụy cấp."
  },
  {
    id: "mand_gi_bleed_bundle",
    name: "Đánh giá Xuất huyết tiêu hóa (ESGE / ACG)",
    diseaseTag: "Xuất huyết tiêu hóa trên / dưới",
    priorityRank: 5,
    type: "checklist_panel",
    checklistItems: [
      { label: "Đánh giá huyết động (Mạch, HA, hạ HA tư thế, dấu sốc) & đặt ≥ 2 đường truyền TM lớn", points: 1 },
      { label: "Xét nghiệm CTM (Hb, Hct, tiểu cầu), nhóm máu/dự trù hồng cầu lắng, đông máu, Ure/Creatinin", points: 1 },
      { label: "Tính điểm Glasgow-Blatchford (GBS) / Rockall hoặc Oakland", points: 1 },
      { label: "Chiến lược truyền máu hạn chế (ngưỡng Hb < 70 g/L; hoặc < 80 g/L nếu bệnh tim mạch)", points: 1 },
      { label: "Khởi trị PPI liều cao / thuốc co mạch tạng (nếu nghi vỡ giãn TMTQ) & nội soi kịp thời", points: 1 }
    ],
    thresholdHigh: 1,
    highText: "Chưa đủ gói đánh giá Xuất huyết tiêu hóa.",
    lowText: "Đã hoàn tất gói đánh giá XHTH."
  },
  {
    id: "mand_dm_foot_exam",
    name: "Khám Bàn Chân Đái Tháo Đường (ADA / IWGDF)",
    diseaseTag: "Đái tháo đường",
    priorityRank: 6,
    type: "checklist_panel",
    checklistItems: [
      { label: "Kiểm tra da bàn chân, kẽ ngón, vết chai, vết loét hoặc dấu hiệu nhiễm trùng", points: 1 },
      { label: "Đánh giá biến dạng bàn chân / ngón chân búa / nghi ngờ bàn chân Charcot", points: 1 },
      { label: "Bắt mạch mu chân và mạch chày sau 2 bên", points: 1 },
      { label: "Kiểm tra cảm giác bảo vệ bàn chân (monofilament 10g / âm thoa 128Hz)", points: 1 }
    ],
    thresholdHigh: 1,
    highText: "Phát hiện nguy cơ bàn chân ĐTĐ → Đưa vào theo dõi & chăm sóc bàn chân.",
    lowText: "Bàn chân ĐTĐ chưa ghi nhận bất thường rõ."
  },
  {
    id: "cv_cha2ds2_va_esc2024",
    name: "Thang điểm CHA₂DS₂-VA Đột quỵ Rung nhĩ (ESC 2024)",
    diseaseTag: "Rung nhĩ",
    priorityRank: 7,
    type: "af_cha2ds2_va",
    checklistItems: [
      { label: "C — Suy tim sung huyết / Rối loạn chức năng thất trái (+1 điểm)", points: 1 },
      { label: "H — Tăng huyết áp (+1 điểm)", points: 1 },
      { label: "A₂ — Tuổi ≥ 75 tuổi (+2 điểm)", points: 2 },
      { label: "D — Đái tháo đường (+1 điểm)", points: 1 },
      { label: "S₂ — Tiền sử Đột quỵ / TIA / Thuyên tắc hệ thống (+2 điểm)", points: 2 },
      { label: "V — Bệnh mạch máu (NMCT cũ, bệnh ĐM ngoại biên, mảng xơ vữa ĐMC chủ) (+1 điểm)", points: 1 },
      { label: "A — Tuổi 65–74 tuổi (+1 điểm; không cộng dồn nếu đã chọn ≥ 75 tuổi)", points: 1 }
    ],
    thresholdHigh: 2,
    highText: "CHA₂DS₂-VA ≥ 2 điểm: Khuyến cáo dùng thuốc chống đông đường uống (OAC, ưu tiên DOAC) nếu không chống chỉ định.",
    lowText: "CHA₂DS₂-VA 0–1 điểm: Đánh giá chỉ định OAC cá thể hóa."
  },
  {
    id: "cv_has_bled_score",
    name: "Thang điểm HAS-BLED Nguy cơ Chảy máu (ESC 2024)",
    diseaseTag: "Rung nhĩ / Chống đông",
    priorityRank: 8,
    type: "af_has_bled",
    checklistItems: [
      { label: "H — Tăng huyết áp không kiểm soát (HA tâm thu > 160 mmHg) (+1 điểm)", points: 1 },
      { label: "A (thận) — Rối loạn chức năng thận (lọc máu, ghép thận, Creatinin > 200 µmol/L) (+1 điểm)", points: 1 },
      { label: "A (gan) — Rối loạn chức năng gan (xơ gan hoặc Bilirubin > 2× kèm AST/ALT/ALP > 3×) (+1 điểm)", points: 1 },
      { label: "S — Tiền sử đột quỵ (+1 điểm)", points: 1 },
      { label: "B — Tiền sử xuất huyết nặng hoặc cơ địa dễ chảy máu / thiếu máu (+1 điểm)", points: 1 },
      { label: "L — INR dao động / không ổn định hoặc TTR < 60% (+1 điểm)", points: 1 },
      { label: "E (tuổi) — Tuổi > 65 tuổi (+1 điểm)", points: 1 },
      { label: "D (thuốc) — Dùng đồng thời thuốc chống kết tập tiểu cầu hoặc NSAID (+1 điểm)", points: 1 },
      { label: "D (rượu) — Uống rượu bia ≥ 8 đơn vị/tuần (+1 điểm)", points: 1 }
    ],
    thresholdHigh: 3,
    highText: "HAS-BLED ≥ 3 điểm: Nguy cơ chảy máu CAO → Kiểm soát chặt yếu tố chỉnh sửa được & theo dõi sát.",
    lowText: "HAS-BLED 0–2 điểm: Nguy cơ chảy máu thấp/trung bình."
  },
  {
    id: "gi_child_pugh_score",
    name: "Thang điểm Xơ gan Child-Pugh (EASL / AASLD)",
    diseaseTag: "Xơ gan",
    priorityRank: 9,
    type: "cirrhosis_child_pugh",
    maxScore: 15,
    childPughDomains: [
      {
        key: "bil",
        label: "1. Bilirubin toàn phần",
        options: [
          { points: 1, label: "< 34 µmol/L (< 2 mg/dL)" },
          { points: 2, label: "34–50 µmol/L (2–3 mg/dL)" },
          { points: 3, label: "> 50 µmol/L (> 3 mg/dL)" }
        ]
      },
      {
        key: "alb",
        label: "2. Albumin máu",
        options: [
          { points: 1, label: "> 35 g/L (> 3.5 g/dL)" },
          { points: 2, label: "28–35 g/L (2.8–3.5 g/dL)" },
          { points: 3, label: "< 28 g/L (< 2.8 g/dL)" }
        ]
      },
      {
        key: "inr",
        label: "3. INR (hoặc PT kéo dài)",
        options: [
          { points: 1, label: "< 1.7 (PT kéo dài < 4 giây)" },
          { points: 2, label: "1.7–2.3 (PT kéo dài 4–6 giây)" },
          { points: 3, label: "> 2.3 (PT kéo dài > 6 giây)" }
        ]
      },
      {
        key: "ascites",
        label: "4. Báng bụng (Cổ trướng)",
        options: [
          { points: 1, label: "Không có" },
          { points: 2, label: "Nhẹ (đáp ứng lợi tiểu / thấy trên siêu âm)" },
          { points: 3, label: "Trung bình – Nhiều (căng / kháng trị)" }
        ]
      },
      {
        key: "encephalopathy",
        label: "5. Bệnh não gan",
        options: [
          { points: 1, label: "Không có (Độ 0)" },
          { points: 2, label: "Độ I–II (nhẹ – vừa)" },
          { points: 3, label: "Độ III–IV (nặng / hôn mê)" }
        ]
      }
    ],
    checklistItems: [
      { label: "Bilirubin toàn phần 34–50 µmol/L (+2đ) / > 50 µmol/L (+3đ)", points: 1 },
      { label: "Albumin máu 28–35 g/L (+2đ) / < 28 g/L (+3đ)", points: 1 },
      { label: "INR 1.7–2.3 (+2đ) / > 2.3 (+3đ)", points: 1 },
      { label: "Báng bụng nhẹ (+2đ) / trung bình–nhiều (+3đ)", points: 1 },
      { label: "Bệnh não gan độ I–II (+2đ) / độ III–IV (+3đ)", points: 1 }
    ],
    thresholdHigh: 7,
    highText: "Child-Pugh B (7–9đ) hoặc C (10–15đ): Xơ gan mất bù → Nguy cơ biến chứng cao.",
    lowText: "Child-Pugh A (5–6đ): Xơ gan còn bù."
  },
  {
    id: "gi_bisap_pancreatitis",
    name: "Thang điểm BISAP Tiên lượng Viêm tụy cấp (ACG)",
    diseaseTag: "Viêm tụy cấp",
    priorityRank: 10,
    type: "pancreatitis_bisap",
    checklistItems: [
      { label: "B — BUN > 25 mg/dL (Ure máu > 8.9 mmol/L) (+1 điểm)", points: 1 },
      { label: "I — Suy giảm tri giác / Rối loạn tâm thần (GCS < 15) (+1 điểm)", points: 1 },
      { label: "S — Có ≥ 2 tiêu chuẩn SIRS (+1 điểm)", points: 1 },
      { label: "A — Tuổi > 60 tuổi (+1 điểm)", points: 1 },
      { label: "P — Tràn dịch màng phổi trên X-quang ngực hoặc CT (+1 điểm)", points: 1 }
    ],
    thresholdHigh: 3,
    highText: "BISAP ≥ 3 điểm: Viêm tụy cấp NẶNG → Theo dõi sát hồi sức.",
    lowText: "BISAP 0–2 điểm: Nguy cơ thấp hơn trong 24h đầu."
  },
  {
    id: "gi_gbs_upper_bleed",
    name: "Thang điểm Glasgow-Blatchford (GBS) XHTH trên (ESGE)",
    diseaseTag: "Xuất huyết tiêu hóa trên",
    priorityRank: 11,
    type: "gi_bleed_gbs",
    checklistItems: [
      { label: "Ure máu tăng: 6.5–7.9 (+2đ) | 8.0–9.9 (+3đ) | 10.0–24.9 (+4đ) | ≥ 25.0 (+6đ)", points: 2 },
      { label: "Hemoglobin (Nam): 120–129 g/L (+1đ) | 100–119 (+3đ) | < 100 (+6đ)", points: 3 },
      { label: "Hemoglobin (Nữ): 100–119 g/L (+1đ) | < 100 (+6đ)", points: 1 },
      { label: "Huyết áp tâm thu: 100–109 (+1đ) | 90–99 (+2đ) | < 90 (+3đ)", points: 1 },
      { label: "Mạch ≥ 100 ck/ph (+1đ) | Đi cầu phân đen (+1đ) | Ngất (+2đ)", points: 1 },
      { label: "Bệnh gan (+2đ) | Suy tim (+2đ)", points: 2 }
    ],
    thresholdHigh: 2,
    highText: "GBS ≥ 2 điểm: Nguy cơ cần truyền máu / can thiệp cầm máu nội soi cao.",
    lowText: "GBS 0–1 điểm: Nguy cơ rất thấp."
  },
  {
    id: "resp_curb65_dyspnea",
    name: "Thang điểm CURB-65 Viêm phổi Cộng đồng (BTS / ATS)",
    diseaseTag: "Viêm phổi cộng đồng",
    priorityRank: 12,
    type: "resp_curb65_mmrc",
    checklistItems: [
      { label: "C — Lú lẫn cấp tính mới xuất hiện (+1 điểm)", points: 1 },
      { label: "U — Ure máu > 7 mmol/L (BUN > 19 mg/dL) (+1 điểm)", points: 1 },
      { label: "R — Nhịp thở ≥ 30 lần/phút (+1 điểm)", points: 1 },
      { label: "B — Huyết áp tâm thu < 90 mmHg hoặc tâm trương ≤ 60 mmHg (+1 điểm)", points: 1 },
      { label: "65 — Tuổi ≥ 65 tuổi (+1 điểm)", points: 1 }
    ],
    thresholdHigh: 2,
    highText: "CURB-65 ≥ 2 điểm: Viêm phổi mức độ trung bình–nặng → Điều trị nội trú.",
    lowText: "CURB-65 0–1 điểm: Nguy cơ thấp theo CURB-65."
  },
  {
    id: "icu_qsofa_sepsis",
    name: "Thang điểm qSOFA & Giờ đầu Nhiễm trùng huyết (Surviving Sepsis)",
    diseaseTag: "Nhiễm trùng huyết / Sốc nhiễm khuẩn",
    priorityRank: 13,
    type: "icu_qsofa",
    checklistItems: [
      { label: "qSOFA: Nhịp thở ≥ 22 lần/phút (+1 điểm)", points: 1 },
      { label: "qSOFA: Thay đổi tri giác / lơ mơ (GCS < 15) (+1 điểm)", points: 1 },
      { label: "qSOFA: Huyết áp tâm thu ≤ 100 mmHg (+1 điểm)", points: 1 },
      { label: "Hour-1 Bundle: Đo Lactate máu & Cấy máu trước kháng sinh", points: 1 },
      { label: "Hour-1 Bundle: Kháng sinh phổ rộng TM trong 1h đầu & truyền 30 ml/kg dịch tinh thể nếu tụt HA", points: 1 }
    ],
    thresholdHigh: 2,
    highText: "qSOFA ≥ 2 điểm → Kích hoạt gói Hour-1 Bundle, đánh giá SOFA & theo dõi sát.",
    lowText: "qSOFA < 2 điểm → Tiếp tục theo dõi sinh hiệu & ổ nhiễm trùng."
  },
  {
    id: "ger_jh_fall_risk_tug",
    name: "Nguy cơ Té ngã Lão khoa (Johns Hopkins FRAT + TUG)",
    diseaseTag: "Người cao tuổi / Nguy cơ té ngã",
    priorityRank: 14,
    type: "fall_risk_jh_tug",
    checklistItems: [
      { label: "Tiền sử té > 1 lần trong 6 tháng qua hoặc té trong đợt nằm viện này", points: 2 },
      { label: "Tuổi ≥ 70, rối loạn bài tiết tiểu gấp/tiểu đêm, dùng thuốc nguy cơ cao", points: 1 },
      { label: "Dụng cụ hỗ trợ đi lại, nhận thức/kích động, vận động yếu/thăng bằng kém", points: 1 },
      { label: "Test TUG ≥ 12 giây hoặc Test đứng lên ngồi xuống ghế 30 giây giảm", points: 1 }
    ],
    thresholdHigh: 2,
    highText: "Nguy cơ té ngã CAO → Kích hoạt gói phòng ngừa té ngã nội trú.",
    lowText: "Nguy cơ té ngã thấp/trung bình."
  },
  {
    id: "ger_cga_comprehensive",
    name: "Đánh giá Lão khoa Toàn diện (CGA)",
    diseaseTag: "Người cao tuổi (≥ 65T)",
    priorityRank: 15,
    type: "ger_cga_bundle",
    checklistItems: [
      { label: "Thị lực & Thính lực giảm ảnh hưởng giao tiếp/sinh hoạt", points: 1 },
      { label: "Nhận thức (MMSE / Mini-Cog bất thường) & Tâm lý (nghi trầm cảm)", points: 1 },
      { label: "Dinh dưỡng (MNA < 17: suy dinh dưỡng; 17–23.5: nguy cơ suy dinh dưỡng)", points: 1 },
      { label: "Chức năng sinh hoạt (Katz ADL, Lawton IADL, Barthel giảm phụ thuộc)", points: 1 },
      { label: "Thang suy yếu lâm sàng Rockwood CFS ≥ 5 & rà soát đa dược", points: 1 }
    ],
    thresholdHigh: 2,
    highText: "Phát hiện hội chứng lão khoa / suy yếu → Lập kế hoạch chăm sóc cá thể hóa.",
    lowText: "Các lĩnh vực CGA tương đối bảo tồn."
  },
  {
    id: "ger_katz_adl",
    name: "Thang điểm Katz ADL — Chức năng sinh hoạt cơ bản hằng ngày (0–6đ)",
    diseaseTag: "Lão khoa / Chức năng sinh hoạt cơ bản (ADL)",
    priorityRank: 16,
    type: "ger_katz_adl",
    scoreMode: "lower_abnormal",
    maxScore: 6,
    thresholdLow: 5,
    checklistItems: [
      { label: "1. Tắm rửa (Bathing): Tự tắm hoàn toàn hoặc chỉ cần trợ giúp rửa một bộ phận đơn lẻ (như lưng hoặc chi bị khiếm khuyết) (+1 điểm)", points: 1 },
      { label: "2. Mặc quần áo (Dressing): Tự lấy quần áo từ tủ/ngăn kéo và tự mặc/cài nút hoàn chỉnh (không tính thao tác buộc dây giày) (+1 điểm)", points: 1 },
      { label: "3. Đi vệ sinh (Toileting): Tự đi vào nhà vệ sinh, tự cởi/mặc quần áo và tự làm sạch vùng kín không cần người hỗ trợ (+1 điểm)", points: 1 },
      { label: "4. Di chuyển / Chuyển vị thế (Transferring): Tự nằm xuống, ngồi dậy, ra/vào giường hoặc ghế an toàn (cho phép dùng gậy/khung tập đi cơ học) (+1 điểm)", points: 1 },
      { label: "5. Kiểm soát đại tiểu tiện (Continence): Tự chủ hoàn toàn việc đi tiểu và đại tiện (không són tiểu/phân) (+1 điểm)", points: 1 },
      { label: "6. Ăn uống (Feeding): Tự đưa thức ăn từ đĩa vào miệng không cần giúp (không tính việc cắt thịt hoặc phết bơ) (+1 điểm)", points: 1 }
    ],
    highText: "Suy giảm chức năng ADL cơ bản (< 5/6 điểm: 3–4đ phụ thuộc mức độ vừa; ≤ 2đ phụ thuộc nặng) → Cần hỗ trợ chăm sóc điều dưỡng & phục hồi chức năng.",
    lowText: "Độc lập chức năng sinh hoạt cơ bản Katz ADL (5–6/6 điểm)."
  },
  {
    id: "ger_lawton_iadl",
    name: "Thang điểm Lawton-Brody IADL — Hoạt động sống có dụng cụ (0–8đ)",
    diseaseTag: "Lão khoa / Chức năng sinh hoạt có dụng cụ (IADL)",
    priorityRank: 17,
    type: "ger_lawton_iadl",
    scoreMode: "lower_abnormal",
    maxScore: 8,
    thresholdLow: 6,
    checklistItems: [
      { label: "1. Sử dụng điện thoại: Chủ động sử dụng điện thoại, tự tra danh bạ và quay số liên lạc (+1 điểm)", points: 1 },
      { label: "2. Mua sắm (Shopping): Tự đi mua sắm độc lập các nhu yếu phẩm cần thiết (+1 điểm)", points: 1 },
      { label: "3. Chuẩn bị bữa ăn (Food Preparation): Tự lên thực đơn, chuẩn bị nguyên liệu và nấu được bữa ăn đầy đủ (+1 điểm)", points: 1 },
      { label: "4. Dọn dẹp nhà cửa (Housekeeping): Tự duy trì việc nhà hoặc chỉ cần hỗ trợ các công việc nặng nhọc định kỳ (+1 điểm)", points: 1 },
      { label: "5. Giặt giũ (Laundry): Tự giặt toàn bộ quần áo cá nhân hoặc tự giặt được các đồ dùng nhỏ (+1 điểm)", points: 1 },
      { label: "6. Phương tiện đi lại (Transportation): Tự đi lại bằng phương tiện công cộng, tự lái xe hoặc tự gọi taxi (+1 điểm)", points: 1 },
      { label: "7. Tự quản lý dùng thuốc (Medication): Tự chịu trách nhiệm uống đúng thuốc, đúng liều lượng và đúng giờ quy định (+1 điểm)", points: 1 },
      { label: "8. Quản lý tài chính (Finances): Tự quản lý chi tiêu cá nhân, giao dịch ngân hàng và thanh toán hóa đơn (+1 điểm)", points: 1 }
    ],
    highText: "Suy giảm chức năng IADL (< 6/8 điểm) → Nguy cơ mất khả năng sống độc lập tại cộng đồng, cần tầm soát sa sút trí tuệ & bố trí người hỗ trợ.",
    lowText: "Bảo tồn tốt chức năng sống có dụng cụ Lawton IADL (6–8/8 điểm)."
  },
  {
    id: "ger_barthel_adl",
    name: "Chỉ số Barthel ADL — Mức độ độc lập sinh hoạt & Phục hồi chức năng (0–100đ)",
    diseaseTag: "Lão khoa / Đột quỵ / Phục hồi chức năng (ADL)",
    priorityRank: 18,
    type: "ger_barthel_adl",
    scoreMode: "lower_abnormal",
    maxScore: 100,
    thresholdLow: 80,
    checklistItems: [
      { label: "1. Ăn uống: Độc lập hoàn toàn tự xúc ăn (+10đ) [Nếu cần trợ giúp cắt thức ăn: chỉ đạt 5đ]", points: 10 },
      { label: "2. Tắm rửa: Tự tắm/lau người hoàn toàn không cần trợ giúp (+5đ)", points: 5 },
      { label: "3. Chải chuốt vệ sinh cá nhân: Tự rửa mặt, chải tóc, đánh răng, cạo râu (+5đ)", points: 5 },
      { label: "4. Mặc quần áo: Tự mặc/cởi quần áo, cài nút, buộc dây giày độc lập (+10đ)", points: 10 },
      { label: "5. Kiểm soát đại tiện: Tự chủ hoàn toàn, không són phân (+10đ)", points: 10 },
      { label: "6. Kiểm soát tiểu tiện: Tự chủ hoàn toàn cả ngày và đêm (+10đ)", points: 10 },
      { label: "7. Đi vệ sinh (Toileting): Tự vào/ra nhà vệ sinh, tự lau chùi và chỉnh trang quần áo (+10đ)", points: 10 },
      { label: "8. Di chuyển giường – ghế: Tự chuyển từ giường sang ghế và ngược lại an toàn (+15đ)", points: 15 },
      { label: "9. Đi lại trên mặt phẳng: Tự đi bộ ≥ 50m (có thể dùng gậy/nạng nhưng không cần người đỡ) (+15đ)", points: 15 },
      { label: "10. Lên xuống cầu thang: Tự lên xuống cầu thang an toàn không cần người đỡ (+10đ)", points: 10 }
    ],
    highText: "Giảm điểm Barthel (< 80/100đ: 60–79đ phụ thuộc nhẹ; 40–59đ phụ thuộc trung bình; 20–39đ phụ thuộc nặng; < 20đ phụ thuộc hoàn toàn) → Cần lập kế hoạch PHCN & chăm sóc hỗ trợ.",
    lowText: "Độc lập chức năng sinh hoạt theo chỉ số Barthel (80–100/100 điểm)."
  },
  {
    id: "vte_padua_score",
    name: "Thang điểm Padua — Nguy cơ Huyết khối Tĩnh mạch Nội khoa (ACCP / ASH)",
    diseaseTag: "Dự phòng VTE nội khoa",
    priorityRank: 19,
    type: "checklist_panel",
    checklistItems: [
      { label: "Ung thư đang hoạt động (di căn tại chỗ/xa hoặc hóa/xạ trị trong 6 tháng qua) (+3 điểm)", points: 3 },
      { label: "Tiền sử thuyên tắc huyết khối tĩnh mạch (DVT/PE, trừ huyết khối TM nông) (+3 điểm)", points: 3 },
      { label: "Giảm vận động (nằm giường tại chỗ, chỉ đi vệ sinh được ≥ 3 ngày) (+3 điểm)", points: 3 },
      { label: "Tình trạng tăng đông đã biết (AT-III, Protein C/S, Factor V Leiden, G20210A, APS) (+3 điểm)", points: 3 },
      { label: "Chấn thương và/hoặc phẫu thuật gần đây (≤ 1 tháng) (+2 điểm)", points: 2 },
      { label: "Tuổi cao (≥ 70 tuổi) (+1 điểm)", points: 1 },
      { label: "Suy tim và/hoặc suy hô hấp (+1 điểm)", points: 1 },
      { label: "Nhồi máu cơ tim cấp và/hoặc đột quỵ thiếu máu não cấp (+1 điểm)", points: 1 },
      { label: "Nhiễm trùng cấp và/hoặc bệnh lý thấp khớp cấp (+1 điểm)", points: 1 },
      { label: "Béo phì (BMI ≥ 30 kg/m²) (+1 điểm)", points: 1 },
      { label: "Đang điều trị nội tiết tố (hormone) (+1 điểm)", points: 1 }
    ],
    thresholdHigh: 4,
    highText: "Padua ≥ 4 điểm: Nguy cơ VTE CAO (11% nếu không dự phòng) → Khuyến cáo dự phòng huyết khối (LMWH / UFH / Fondaparinux; hoặc dự phòng cơ học nếu IMPROVE ≥ 7 / chống chỉ định).",
    lowText: "Padua < 4 điểm: Nguy cơ VTE thấp (0.3%) → Chưa cần dự phòng thuốc thường quy, vận động sớm & đánh giá lại khi diễn biến thay đổi."
  },
  {
    id: "vte_improve_bleed_score",
    name: "Thang điểm IMPROVE — Nguy cơ Chảy máu khi Dự phòng VTE (ACCP)",
    diseaseTag: "Dự phòng VTE / Nguy cơ xuất huyết",
    priorityRank: 20,
    type: "checklist_panel",
    checklistItems: [
      { label: "Loét dạ dày – tá tràng đang hoạt động (+4.5 điểm)", points: 4.5 },
      { label: "Chảy máu trong vòng 3 tháng trước nhập viện (+4 điểm)", points: 4 },
      { label: "Tiểu cầu < 50 G/L (< 50 × 10⁹/L) (+4 điểm)", points: 4 },
      { label: "Tuổi ≥ 85 tuổi (+3.5 điểm; không cộng dồn với 40–84 tuổi)", points: 3.5 },
      { label: "Suy gan (INR > 1.5) (+2.5 điểm)", points: 2.5 },
      { label: "Suy thận nặng (eGFR < 30 ml/ph/1.73m²) (+2.5 điểm; không cộng dồn với 30–59)", points: 2.5 },
      { label: "Nhập khoa Hồi sức tích cực / Tim mạch can thiệp (ICU/CCU) (+2.5 điểm)", points: 2.5 },
      { label: "Có catheter tĩnh mạch trung tâm (+2 điểm)", points: 2 },
      { label: "Bệnh lý thấp khớp đang hoạt động (+2 điểm)", points: 2 },
      { label: "Ung thư đang hoạt động (trong 6 tháng qua) (+2 điểm)", points: 2 },
      { label: "Tuổi 40–84 tuổi (+1.5 điểm)", points: 1.5 },
      { label: "Giới nam (+1 điểm)", points: 1 },
      { label: "Suy thận trung bình (eGFR 30–59 ml/ph/1.73m²) (+1 điểm)", points: 1 }
    ],
    thresholdHigh: 7,
    highText: "IMPROVE ≥ 7 điểm: Nguy cơ chảy máu CAO → Tránh chống đông dự phòng nếu có thể; ưu tiên dự phòng cơ học & kiểm soát yếu tố nguy cơ chảy máu.",
    lowText: "IMPROVE < 7 điểm: Nguy cơ chảy máu thấp → Có thể dự phòng VTE bằng thuốc an toàn nếu Padua ≥ 4."
  },
  {
    id: "cv_spesi_score",
    name: "Thang điểm sPESI — Tiên lượng Thuyên tắc phổi cấp (ESC 2019)",
    diseaseTag: "Thuyên tắc phổi (PE)",
    priorityRank: 21,
    type: "checklist_panel",
    checklistItems: [
      { label: "Tuổi > 80 tuổi (+1 điểm)", points: 1 },
      { label: "Tiền sử ung thư (+1 điểm)", points: 1 },
      { label: "Tiền sử bệnh tim phổi mạn tính (suy tim hoặc bệnh phổi mạn) (+1 điểm)", points: 1 },
      { label: "Mạch ≥ 110 lần/phút (+1 điểm)", points: 1 },
      { label: "Huyết áp tâm thu < 100 mmHg (+1 điểm)", points: 1 },
      { label: "SpO₂ < 90% (+1 điểm)", points: 1 }
    ],
    thresholdHigh: 1,
    highText: "sPESI ≥ 1 điểm: Nguy cơ tử vong 30 ngày CAO/TRUNG BÌNH (~8.9%) → Nhập viện theo dõi sát, đánh giá rối loạn chức năng thất phải & Troponin.",
    lowText: "sPESI = 0 điểm: Nguy cơ thấp (~1.1%) → Cân nhắc xuất viện sớm/điều trị ngoại trú nếu ổn định và tuân thủ tốt."
  },
  {
    id: "gi_bclc_staging",
    name: "Phân giai đoạn Ung thư biểu mô tế bào gan BCLC 2022 (EASL / AASLD)",
    diseaseTag: "Ung thư gan (HCC)",
    priorityRank: 22,
    type: "stage_classification",
    stageOptions: [
      {
        code: "BCLC 0",
        label: "BCLC 0 — Rất sớm (Trung vị sống còn kỳ vọng > 5 năm)",
        criteria: "1 khối u đơn độc ≤ 2 cm, không xâm lấn mạch máu, không di căn ngoài gan; chức năng gan bảo tồn (Child-Pugh A); ECOG PS 0. Tiên lượng sống trung vị: > 5 năm.",
        management: "Ưu tiên Cắt gan (nếu đủ điều kiện) hoặc Đốt sóng cao tần/vi sóng (RFA/MWA); cân nhắc ghép gan nếu nguy cơ tái phát cao.",
        isAbnormal: true
      },
      {
        code: "BCLC A",
        label: "BCLC A — Giai đoạn sớm (Trung vị sống còn kỳ vọng > 5 năm)",
        criteria: "1 khối u > 2 cm hoặc ≤ 3 khối u mỗi u ≤ 3 cm, không xâm lấn mạch máu, không di căn ngoài gan; chức năng gan bảo tồn; ECOG PS 0. Tiên lượng sống trung vị: > 5 năm.",
        management: "Cắt gan (u đơn độc, không tăng áp lực tĩnh mạch cửa nặng), Ghép gan (tiêu chuẩn Milan nếu không cắt được) hoặc RFA/MWA.",
        isAbnormal: true
      },
      {
        code: "BCLC B",
        label: "BCLC B — Giai đoạn trung gian (Trung vị sống còn kỳ vọng ~ 2.5 năm)",
        criteria: "Nhiều khối u (> 3 u hoặc ngoài tiêu chuẩn A), không xâm lấn mạch máu, không di căn ngoài gan; chức năng gan bảo tồn; ECOG PS 0. Tiên lượng sống trung vị: ~ 2.5 năm (~30 tháng).",
        management: "Ghép gan (nếu đạt tiêu chuẩn mở rộng), Nút mạch hóa chất (TACE) nếu u khu trú/tiếp cận được, hoặc Liệu pháp toàn thân nếu lan tỏa/kháng TACE.",
        isAbnormal: true
      },
      {
        code: "BCLC C",
        label: "BCLC C — Giai đoạn tiến triển (Trung vị sống còn kỳ vọng ~ 2 năm)",
        criteria: "Có xâm lấn tĩnh mạch cửa (macrovascular invasion) và/hoặc di căn ngoài gan; chức năng gan bảo tồn; ECOG PS 1–2. Tiên lượng sống trung vị: ~ 2 năm (với miễn dịch/toàn thân hiện đại).",
        management: "Liệu pháp toàn thân bước 1 (Atezolizumab + Bevacizumab hoặc Durvalumab + Tremelimumab; thay thế: Sorafenib / Lenvatinib).",
        isAbnormal: true
      },
      {
        code: "BCLC D",
        label: "BCLC D — Giai đoạn cuối (Trung vị sống còn kỳ vọng ~ 3 tháng)",
        criteria: "Suy gan mất bù nặng (Child-Pugh C không đủ điều kiện ghép gan) và/hoặc thể trạng ECOG PS 3–4 (bất kể kích thước/số lượng u). Tiên lượng sống trung vị: ~ 3 tháng.",
        management: "Chăm sóc giảm nhẹ, kiểm soát triệu chứng & nâng đỡ toàn diện (Best Supportive Care).",
        isAbnormal: true
      }
    ],
    thresholdHigh: 1,
    highText: "Đã phân giai đoạn HCC theo BCLC 2022 → Lựa chọn chiến lược điều trị đa mô thức & tiên lượng sống phù hợp.",
    lowText: "Chưa chọn giai đoạn BCLC."
  },
  {
    id: "cv_heart_score",
    name: "Thang điểm HEART — Đau ngực cấp & Nguy cơ MACE 6 tuần (0–10đ)",
    diseaseTag: "Đau ngực cấp / Hội chứng vành cấp",
    priorityRank: 23,
    type: "domain_select",
    maxScore: 10,
    thresholdHigh: 4,
    domains: [
      {
        key: "history",
        label: "H — Bệnh sử đau ngực (History)",
        options: [
          { points: 0, label: "Ít nghi ngờ ĐMV (triệu chứng không đặc hiệu)" },
          { points: 1, label: "Nghi ngờ vừa (phối hợp triệu chứng điển hình & không điển hình)" },
          { points: 2, label: "Rất nghi ngờ (đau thắt ngực kiểu ĐMV điển hình)" }
        ]
      },
      {
        key: "ecg",
        label: "E — Điện tâm đồ (ECG)",
        options: [
          { points: 0, label: "Bình thường hoàn toàn" },
          { points: 1, label: "Rối loạn tái cực không đặc hiệu / LBBB / LVH / Digoxin" },
          { points: 2, label: "ST chênh lên hoặc chênh xuống có ý nghĩa (không do LBBB/LVH)" }
        ]
      },
      {
        key: "age",
        label: "A — Tuổi (Age)",
        options: [
          { points: 0, label: "< 45 tuổi" },
          { points: 1, label: "45–64 tuổi" },
          { points: 2, label: "≥ 65 tuổi" }
        ]
      },
      {
        key: "risk",
        label: "R — Yếu tố nguy cơ tim mạch (Risk factors)",
        options: [
          { points: 0, label: "Không có yếu tố nguy cơ nào" },
          { points: 1, label: "1–2 yếu tố nguy cơ (THA, ĐTĐ, RLLM, hút thuốc, béo phì, tiền sử GĐ)" },
          { points: 2, label: "≥ 3 yếu tố nguy cơ hoặc đã có bệnh xơ vữa mạch máu (ĐMV/đột quỵ/PAD)" }
        ]
      },
      {
        key: "troponin",
        label: "T — Troponin (hs-Troponin ban đầu)",
        options: [
          { points: 0, label: "≤ Giới hạn bình thường trên (ULN)" },
          { points: 1, label: "Tăng > 1 đến 3× ULN" },
          { points: 2, label: "Tăng > 3× ULN" }
        ]
      }
    ],
    checklistItems: [],
    highText: "HEART ≥ 4 điểm (4–6đ: Nguy cơ trung bình ~12–17% MACE → nhập viện theo dõi & làm thêm Troponin/thăm dò; ≥ 7đ: Nguy cơ cao ~50–65% → chiến lược xâm lấn sớm).",
    lowText: "HEART 0–3 điểm: Nguy cơ thấp (< 1.7% MACE trong 6 tuần) → Cân nhắc xuất viện sớm nếu Troponin lặp lại âm tính."
  },
  {
    id: "cv_nyha_class",
    name: "Phân độ Suy tim NYHA (I–IV) (ESC / AHA)",
    diseaseTag: "Suy tim",
    priorityRank: 24,
    type: "stage_classification",
    stageOptions: [
      {
        code: "NYHA I",
        label: "NYHA Độ I — Không hạn chế vận động",
        criteria: "Hoạt động thể lực thông thường không gây khó thở, mệt hoặc hồi hộp.",
        management: "Duy trì điều trị nền (GDMT), kiểm soát yếu tố nguy cơ & theo dõi định kỳ.",
        isAbnormal: false
      },
      {
        code: "NYHA II",
        label: "NYHA Độ II — Hạn chế nhẹ vận động",
        criteria: "Khỏe khi nghỉ ngơi; hoạt động thể lực thông thường (đi bộ nhanh, leo cầu thang) gây khó thở, mệt hoặc hồi hộp.",
        management: "Tối ưu hóa tứ trụ GDMT (ARNI/ACEi, Chẹn beta, MRA, SGLT2i) & chỉnh liều lợi tiểu nếu ứ dịch.",
        isAbnormal: true
      },
      {
        code: "NYHA III",
        label: "NYHA Độ III — Hạn chế nhiều vận động",
        criteria: "Khỏe khi nghỉ ngơi; hoạt động thể lực nhẹ dưới mức thông thường (đi bộ vài chục mét, sinh hoạt nhẹ) đã gây khó thở, mệt.",
        management: "Tích cực tối ưu GDMT, kiểm soát dịch chặt chẽ, đánh giá chỉ định thiết bị (ICD/CRT) nếu EF giảm.",
        isAbnormal: true
      },
      {
        code: "NYHA IV",
        label: "NYHA Độ IV — Triệu chứng cả khi nghỉ",
        criteria: "Không thể thực hiện bất kỳ hoạt động thể lực nào mà không khó chịu; khó thở ngay cả khi nghỉ ngơi.",
        management: "Nhập viện xử trí suy tim mất bù cấp, lợi tiểu tĩnh mạch / giãn mạch / vận mạch tùy huyết động.",
        isAbnormal: true
      }
    ],
    thresholdHigh: 1,
    highText: "Suy tim có triệu chứng (NYHA II–IV) → Tối ưu hóa điều trị suy tim theo hướng dẫn ESC/AHA.",
    lowText: "NYHA I — Không hạn chế vận động."
  },
  {
    id: "cv_killip_class",
    name: "Phân độ Killip — Nhồi máu cơ tim cấp (I–IV)",
    diseaseTag: "Nhồi máu cơ tim cấp / Suy tim cấp",
    priorityRank: 25,
    type: "stage_classification",
    stageOptions: [
      {
        code: "Killip I",
        label: "Killip Độ I — Không có dấu hiệu suy tim",
        criteria: "Không có ran ẩm ở phổi, không có tiếng T3, huyết động ổn định.",
        management: "Tái tưới máu & điều trị chuẩn NMCT cấp; tiên lượng tử vong nội viện thấp (~6%).",
        isAbnormal: false
      },
      {
        code: "Killip II",
        label: "Killip Độ II — Suy tim nhẹ – vừa",
        criteria: "Ran ẩm < 50% trường phổi và/hoặc có tiếng ngựa phi T3, tĩnh mạch cổ nổi.",
        management: "Lợi tiểu tĩnh mạch thận trọng, thở oxy nếu SpO2 < 90%, tái tưới máu kịp thời.",
        isAbnormal: true
      },
      {
        code: "Killip III",
        label: "Killip Độ III — Phù phổi cấp",
        criteria: "Ran ẩm ≥ 50% trường phổi (khắp hai phế trường), khó thở dữ dội.",
        management: "Cấp cứu phù phổi cấp: Oxy / NIV, Furosemide TM, Nitroglycerin TM nếu HATT cho phép & can thiệp mạch vành khẩn.",
        isAbnormal: true
      },
      {
        code: "Killip IV",
        label: "Killip Độ IV — Sốc tim",
        criteria: "Huyết áp tâm thu < 90 mmHg kèm dấu hiệu giảm tưới máu mô (lạnh đầu chi, thiểu niệu < 30 ml/h, lú lẫn).",
        management: "Hồi sức sốc tim (vận mạch Noradrenaline/Dobutamine), tái tưới máu mạch vành cấp cứu & hỗ trợ tuần hoàn cơ học nếu cần.",
        isAbnormal: true
      }
    ],
    thresholdHigh: 1,
    highText: "Killip II–IV: Có suy tim cấp / phù phổi / sốc tim kèm NMCT cấp → Xử trí cấp cứu & theo dõi ICU/CCU.",
    lowText: "Killip I — Chưa ghi nhận dấu hiệu suy tim trên lâm sàng."
  },
  {
    id: "resp_gold_abe",
    name: "Phân loại COPD GOLD (2025): Nhóm A / B / E",
    diseaseTag: "COPD (Bệnh phổi tắc nghẽn mạn tính)",
    priorityRank: 26,
    type: "stage_classification",
    stageOptions: [
      {
        code: "GOLD A",
        label: "Nhóm A — Ít triệu chứng, ít đợt cấp",
        criteria: "mMRC 0–1 hoặc CAT < 10 VÀ 0–1 đợt cấp mức độ trung bình trong năm qua (không có đợt cấp phải nhập viện).",
        management: "Khởi trị 1 thuốc giãn phế quản (SABA/SAMA khi cần hoặc LABA/LAMA tác dụng kéo dài).",
        isAbnormal: false
      },
      {
        code: "GOLD B",
        label: "Nhóm B — Nhiều triệu chứng, ít đợt cấp",
        criteria: "mMRC ≥ 2 hoặc CAT ≥ 10 VÀ 0–1 đợt cấp mức độ trung bình trong năm qua (không có đợt cấp phải nhập viện).",
        management: "Khởi trị phối hợp kép LABA + LAMA, phục hồi chức năng hô hấp & tiêm ngừa cúm/phế cầu.",
        isAbnormal: true
      },
      {
        code: "GOLD E",
        label: "Nhóm E — Nguy cơ đợt cấp cao",
        criteria: "≥ 2 đợt cấp mức độ trung bình HOẶC ≥ 1 đợt cấp phải nhập viện trong 12 tháng qua (bất kể mMRC/CAT).",
        management: "Khởi trị LABA + LAMA; cân nhắc LABA + LAMA + ICS nếu bạch cầu ái toan (EOS) máu ≥ 300 tế bào/µL.",
        isAbnormal: true
      }
    ],
    thresholdHigh: 1,
    highText: "COPD nhóm B hoặc E → Cần điều trị duy trì LABA + LAMA (± ICS nếu EOS ≥ 300) & dự phòng đợt cấp.",
    lowText: "COPD nhóm A — Mức độ triệu chứng và nguy cơ đợt cấp thấp."
  },
  {
    id: "neph_aki_kdigo",
    name: "Phân độ Tổn thương thận cấp AKI (KDIGO)",
    diseaseTag: "Tổn thương thận cấp (AKI)",
    priorityRank: 27,
    type: "stage_classification",
    stageOptions: [
      {
        code: "AKI Độ 1",
        label: "KDIGO Giai đoạn 1 — Nhẹ",
        criteria: "Creatinin tăng 1.5–1.9 lần nền (trong 7 ngày) HOẶC tăng ≥ 26.5 µmol/L (≥ 0.3 mg/dL) trong 48h; HOẶC nước tiểu < 0.5 ml/kg/h trong 6–12 giờ.",
        management: "Ngưng thuốc độc thận (NSAID, aminoglycoside, cản quang), tối ưu huyết động/dịch, theo dõi Creatinin & nước tiểu mỗi ngày.",
        isAbnormal: true
      },
      {
        code: "AKI Độ 2",
        label: "KDIGO Giai đoạn 2 — Trung bình",
        criteria: "Creatinin tăng 2.0–2.9 lần so với nền; HOẶC nước tiểu < 0.5 ml/kg/h kéo dài ≥ 12 giờ.",
        management: "Chỉnh liều toàn bộ thuốc thải qua thận, tìm nguyên nhân trước/tại/sau thận (siêu âm hệ niệu), theo dõi K+/toan chuyển hóa.",
        isAbnormal: true
      },
      {
        code: "AKI Độ 3",
        label: "KDIGO Giai đoạn 3 — Nặng",
        criteria: "Creatinin tăng ≥ 3.0 lần nền HOẶC ≥ 353.6 µmol/L (≥ 4.0 mg/dL) HOẶC bắt đầu lọc máu; HOẶC nước tiểu < 0.3 ml/kg/h ≥ 24h hoặc vô niệu ≥ 12h.",
        management: "Hội chẩn Thận học, đánh giá chỉ định lọc máu cấp cứu (AEIOU: Toan nặng, Kali cao kháng trị, Quá tải dịch, Hội chứng ure huyết cao).",
        isAbnormal: true
      }
    ],
    thresholdHigh: 1,
    highText: "Có Tổn thương thận cấp (AKI) → Ngưng thuốc độc thận, chỉnh liều thuốc theo chức năng thận & theo dõi sát bilan dịch/điện giải.",
    lowText: "Chưa ghi nhận tiêu chuẩn AKI."
  },
  {
    id: "neph_ckd_kdigo",
    name: "Phân giai đoạn Bệnh thận mạn CKD (KDIGO G1–G5)",
    diseaseTag: "Bệnh thận mạn (CKD)",
    priorityRank: 28,
    type: "stage_classification",
    stageOptions: [
      {
        code: "CKD G1",
        label: "Giai đoạn G1 (eGFR ≥ 90 ml/ph/1.73m²)",
        criteria: "Chức năng lọc bình thường hoặc tăng kèm bằng chứng tổn thương thận (uACR ≥ 30 mg/g, bất thường hình ảnh/sinh thiết ≥ 3 tháng).",
        management: "Kiểm soát huyết áp, đường huyết, SGLT2i / ACEi-ARB nếu có đạm niệu.",
        isAbnormal: false
      },
      {
        code: "CKD G2",
        label: "Giai đoạn G2 (eGFR 60–89 ml/ph/1.73m²)",
        criteria: "Giảm nhẹ eGFR kèm bằng chứng tổn thương thận mạn ≥ 3 tháng.",
        management: "Kiểm soát YTNC tim mạch–thận, bảo tồn chức năng thận.",
        isAbnormal: false
      },
      {
        code: "CKD G3a",
        label: "Giai đoạn G3a (eGFR 45–59 ml/ph/1.73m²)",
        criteria: "Giảm nhẹ đến trung bình mức lọc cầu thận.",
        management: "Chỉnh liều thuốc thải qua thận (Metformin tối đa 2000mg/ngày, DOAC theo liều thận), SGLT2i + ACEi/ARB bảo vệ thận.",
        isAbnormal: true
      },
      {
        code: "CKD G3b",
        label: "Giai đoạn G3b (eGFR 30–44 ml/ph/1.73m²)",
        criteria: "Giảm trung bình đến nặng mức lọc cầu thận.",
        management: "Chỉnh liều Metformin (tối đa 1000mg/ngày, không khởi trị mới), tầm soát thiếu máu & rối loạn khoáng xương.",
        isAbnormal: true
      },
      {
        code: "CKD G4",
        label: "Giai đoạn G4 (eGFR 15–29 ml/ph/1.73m²)",
        criteria: "Giảm nặng mức lọc cầu thận.",
        management: "Ngưng Metformin, tránh NSAID, hội chẩn Thận học chuẩn bị điều trị thay thế thận.",
        isAbnormal: true
      },
      {
        code: "CKD G5",
        label: "Giai đoạn G5 (eGFR < 15 ml/ph/1.73m²)",
        criteria: "Suy thận giai đoạn cuối (ESKD).",
        management: "Điều trị thay thế thận (Thận nhân tạo / Lọc màng bụng / Ghép thận) hoặc điều trị bảo tồn tối ưu.",
        isAbnormal: true
      }
    ],
    thresholdHigh: 1,
    highText: "CKD giai đoạn G3a–G5 → Bắt buộc kiểm tra chỉnh liều thuốc theo eGFR và theo dõi biến chứng thận mạn.",
    lowText: "CKD G1–G2 (eGFR ≥ 60 ml/ph/1.73m²)."
  },
  {
    id: "gi_west_haven",
    name: "Phân độ Bệnh não gan West Haven (Độ 0–IV) (EASL / AASLD)",
    diseaseTag: "Xơ gan / Bệnh não gan",
    priorityRank: 29,
    type: "stage_classification",
    stageOptions: [
      {
        code: "Độ 0 / Tối thiểu",
        label: "Độ 0 / Bệnh não gan tối thiểu (MHE)",
        criteria: "Không có thay đổi rõ về ý thức, hành vi hoặc dấu thần kinh khi khám thường quy (chỉ phát hiện qua test tâm thần kinh).",
        management: "Giáo dục dinh dưỡng đủ đạm, phòng ngừa táo bón & theo dõi.",
        isAbnormal: false
      },
      {
        code: "Độ I",
        label: "Độ I — Thay đổi nhẹ nhận thức & giấc ngủ",
        criteria: "Thiếu nhận thức nhẹ, hưng phấn hoặc lo âu, giảm khả năng tập trung, đảo lộn nhịp thức ngủ, có thể có run vỗ cánh nhẹ.",
        management: "Tìm yếu tố thúc đẩy (nhiễm trùng, XHTH, rối loạn điện giải, táo bón), khởi trị Lactulose chỉnh 2–3 lần phân mềm/ngày.",
        isAbnormal: true
      },
      {
        code: "Độ II",
        label: "Độ II — Lơ mơ, mất định hướng thời gian",
        criteria: "Ngủ gà hoặc thờ ơ, mất định hướng thời gian, thay đổi nhân cách rõ, hành vi không phù hợp, dấu run vỗ cánh (asterixis) rõ.",
        management: "Lactulose đường uống/thụt giữ + Rifaximin 550mg × 2 lần/ngày; xử trí triệt để yếu tố thúc đẩy.",
        isAbnormal: true
      },
      {
        code: "Độ III",
        label: "Độ III — Ngủ gà nặng đến bán hôn mê",
        criteria: "Ngủ li bì nhưng vẫn đánh thức được bằng kích thích, lú lẫn nặng, mất định hướng không gian/bản thân, nói lắp hoặc kích động.",
        management: "Theo dõi sát đường thở (nguy cơ sặc), thụt giữ Lactulose, LOLA / Rifaximin qua sonde dạ dày nếu an toàn.",
        isAbnormal: true
      },
      {
        code: "Độ IV",
        label: "Độ IV — Hôn mê",
        criteria: "Hôn mê sâu, không đáp ứng với kích thích đau hoặc đáp ứng duỗi/gấp bất thường.",
        management: "Hồi sức tích cực (ICU), bảo vệ đường thở (đặt NKQ nếu GCS ≤ 8), điều trị tích cực yếu tố thúc đẩy.",
        isAbnormal: true
      }
    ],
    thresholdHigh: 1,
    highText: "Bệnh não gan rõ (Độ I–IV) → Tìm & xử trí yếu tố thúc đẩy (nhiễm trùng, XHTH, hạ K+, táo bón) + Lactulose (± Rifaximin).",
    lowText: "Chưa ghi nhận bệnh não gan rõ trên lâm sàng."
  },
  {
    id: "gi_forrest_class",
    name: "Phân loại Forrest — Loét dạ dày–tá tràng xuất huyết (ESGE)",
    diseaseTag: "Xuất huyết tiêu hóa trên",
    priorityRank: 30,
    type: "stage_classification",
    stageOptions: [
      {
        code: "Forrest Ia",
        label: "Forrest Ia — Chảy máu phun thành tia",
        criteria: "Đang chảy máu động mạch phun thành tia tại ổ loét (nguy cơ tái chảy máu ~55–90%).",
        management: "Cầm máu qua nội soi kép (tiêm Adrenalin + kẹp clip/đốt nhiệt) + PPI liều cao TM (Bolus 80mg → 8mg/h × 72h).",
        isAbnormal: true
      },
      {
        code: "Forrest Ib",
        label: "Forrest Ib — Chảy máu rỉ rả",
        criteria: "Đang chảy máu rỉ rả liên tục từ ổ loét (nguy cơ tái chảy máu ~20–50%).",
        management: "Cầm máu qua nội soi kép + PPI liều cao TM 72 giờ.",
        isAbnormal: true
      },
      {
        code: "Forrest IIa",
        label: "Forrest IIa — Mạch máu lộ không đang chảy",
        criteria: "Thấy mạch máu lộ rõ ở đáy ổ loét, không đang chảy máu (nguy cơ tái chảy máu ~40–50%).",
        management: "Cầm máu qua nội soi (kẹp clip/đốt nhiệt ± tiêm Adrenalin) + PPI liều cao TM 72 giờ.",
        isAbnormal: true
      },
      {
        code: "Forrest IIb",
        label: "Forrest IIb — Cục máu đông bám dính",
        criteria: "Cục máu đông bám chặt trên đáy ổ loét (nguy cơ tái chảy máu ~20–30%).",
        management: "Rửa nhẹ bóc cục máu đông đánh giá đáy loét (cầm máu nội soi nếu lộ mạch) + PPI liều cao TM.",
        isAbnormal: true
      },
      {
        code: "Forrest IIc",
        label: "Forrest IIc — Cặn sắc tố đen phẳng",
        criteria: "Đáy ổ loét có đốm sắc tố đen/nâu phẳng (nguy cơ tái chảy máu thấp ~5–10%).",
        management: "Không cần cầm máu nội soi; dùng PPI đường uống (hoặc TM ngắn ngày) & tiệt trừ H. pylori nếu dương tính.",
        isAbnormal: false
      },
      {
        code: "Forrest III",
        label: "Forrest III — Đáy ổ loét sạch",
        criteria: "Đáy ổ loét phủ giả mạc trắng sạch, không có dấu hiệu mới chảy máu (nguy cơ tái chảy máu < 5%).",
        management: "Không cần cầm máu nội soi; điều trị PPI đường uống & ăn uống sớm.",
        isAbnormal: false
      }
    ],
    thresholdHigh: 1,
    highText: "Forrest Ia–IIb (Nguy cơ tái chảy máu cao) → Cần can thiệp cầm máu qua nội soi & PPI liều cao tĩnh mạch 72h.",
    lowText: "Forrest IIc–III: Nguy cơ tái chảy máu thấp → Điều trị PPI đường uống."
  },
  {
    id: "neuro_gcs_score",
    name: "Thang điểm Hôn mê Glasgow (GCS: E4–V5–M6, 3–15đ)",
    diseaseTag: "Thần kinh / Tri giác / Hồi sức",
    priorityRank: 31,
    type: "domain_select",
    scoreMode: "lower_abnormal",
    maxScore: 15,
    thresholdLow: 15,
    domains: [
      {
        key: "eye",
        label: "E — Đáp ứng Mắt (Eye opening, 1–4đ)",
        options: [
          { points: 4, label: "Mở mắt tự nhiên" },
          { points: 3, label: "Mở mắt khi gọi" },
          { points: 2, label: "Mở mắt khi kích thích đau" },
          { points: 1, label: "Không mở mắt" }
        ]
      },
      {
        key: "verbal",
        label: "V — Đáp ứng Lời nói (Verbal response, 1–5đ)",
        options: [
          { points: 5, label: "Trả lời đúng, định hướng tốt" },
          { points: 4, label: "Lú lẫn, mất định hướng" },
          { points: 3, label: "Nói từ ngữ vô nghĩa / không phù hợp" },
          { points: 2, label: "Phát âm thanh vô nghĩa (rên rỉ)" },
          { points: 1, label: "Không đáp ứng lời nói (hoặc đặt NKQ: VT)" }
        ]
      },
      {
        key: "motor",
        label: "M — Đáp ứng Vận động (Motor response, 1–6đ)",
        options: [
          { points: 6, label: "Làm theo y lệnh chính xác" },
          { points: 5, label: "Định khu đúng khi kích thích đau" },
          { points: 4, label: "Co rút chi bình thường khi đau" },
          { points: 3, label: "Gấp bất thường (mất vỏ) khi đau" },
          { points: 2, label: "Duỗi bất thường (mất não) khi đau" },
          { points: 1, label: "Không đáp ứng vận động" }
        ]
      }
    ],
    checklistItems: [],
    highText: "Giảm tri giác (GCS < 15đ: 13–14đ nhẹ; 9–12đ trung bình; ≤ 8đ hôn mê nặng → cân nhắc bảo vệ đường thở / đặt NKQ).",
    lowText: "Tri giác tỉnh táo hoàn toàn (GCS 15/15 điểm)."
  },
  {
    id: "neuro_abcd2_score",
    name: "Thang điểm ABCD² — Nguy cơ Đột quỵ sớm sau TIA (0–7đ)",
    diseaseTag: "Cơn thiếu máu não thoáng qua (TIA)",
    priorityRank: 32,
    type: "domain_select",
    maxScore: 7,
    thresholdHigh: 4,
    domains: [
      {
        key: "age",
        label: "A — Tuổi (Age)",
        options: [
          { points: 0, label: "< 60 tuổi" },
          { points: 1, label: "≥ 60 tuổi" }
        ]
      },
      {
        key: "bp",
        label: "B — Huyết áp lúc khám (Blood pressure)",
        options: [
          { points: 0, label: "< 140/90 mmHg" },
          { points: 1, label: "HATT ≥ 140 hoặc HATTr ≥ 90 mmHg" }
        ]
      },
      {
        key: "clinical",
        label: "C — Biểu hiện lâm sàng (Clinical features)",
        options: [
          { points: 0, label: "Triệu chứng khác (chóng mặt, tê bì đơn thuần...)" },
          { points: 1, label: "Rối loạn ngôn ngữ không kèm yếu nửa người" },
          { points: 2, label: "Yếu nửa người" }
        ]
      },
      {
        key: "duration",
        label: "D₁ — Thời gian kéo dài triệu chứng (Duration)",
        options: [
          { points: 0, label: "< 10 phút" },
          { points: 1, label: "10–59 phút" },
          { points: 2, label: "≥ 60 phút" }
        ]
      },
      {
        key: "diabetes",
        label: "D₂ — Đái tháo đường (Diabetes)",
        options: [
          { points: 0, label: "Không" },
          { points: 1, label: "Có tiền sử Đái tháo đường" }
        ]
      }
    ],
    checklistItems: [],
    highText: "ABCD² ≥ 4 điểm (4–5đ: Trung bình ~4.1%; 6–7đ: Cao ~8.1% đột quỵ trong 2 ngày) → Nhập viện tầm soát mạch máu não cấp & cân nhắc kháng kết tập tiểu cầu kép (DAPT) ngắn ngày.",
    lowText: "ABCD² 0–3 điểm: Nguy cơ thấp (~1.0% trong 2 ngày) — vẫn cần tầm soát hình ảnh học não/mạch cảnh và rung nhĩ."
  },
  {
    id: "neuro_mrs_scale",
    name: "Thang điểm Modified Rankin Scale (mRS 0–6) — Kết cục Đột quỵ",
    diseaseTag: "Đột quỵ / Phục hồi chức năng",
    priorityRank: 33,
    type: "stage_classification",
    stageOptions: [
      { code: "mRS 0", label: "mRS 0 — Không có triệu chứng", criteria: "Hoàn toàn không có triệu chứng di chứng nào.", management: "Dự phòng thứ phát chuẩn.", isAbnormal: false },
      { code: "mRS 1", label: "mRS 1 — Không tàn tật rõ rệt", criteria: "Còn triệu chứng nhẹ nhưng thực hiện được mọi công việc và sinh hoạt thường ngày.", management: "Dự phòng thứ phát & tái khám định kỳ.", isAbnormal: false },
      { code: "mRS 2", label: "mRS 2 — Tàn tật nhẹ", criteria: "Không làm được một số việc trước đây nhưng tự chăm sóc bản thân hoàn toàn không cần giúp.", management: "Tập vật lý trị liệu duy trì & dự phòng thứ phát.", isAbnormal: false },
      { code: "mRS 3", label: "mRS 3 — Tàn tật mức độ vừa", criteria: "Cần hỗ trợ một phần trong sinh hoạt nhưng tự đi lại được không cần người đỡ.", management: "Chương trình phục hồi chức năng tích cực.", isAbnormal: true },
      { code: "mRS 4", label: "mRS 4 — Tàn tật mức độ nặng vừa", criteria: "Không thể tự đi lại và không thể tự chăm sóc vệ sinh cá nhân nếu không có người hỗ trợ.", management: "PHCN & hỗ trợ chăm sóc điều dưỡng hằng ngày.", isAbnormal: true },
      { code: "mRS 5", label: "mRS 5 — Tàn tật nặng", criteria: "Nằm liệt giường, tiểu tiện/đại tiện không tự chủ, cần chăm sóc điều dưỡng liên tục.", management: "Chăm sóc toàn diện, phòng ngừa loét tỳ đè, viêm phổi hít & DVT.", isAbnormal: true },
      { code: "mRS 6", label: "mRS 6 — Tử vong", criteria: "Bệnh nhân tử vong.", management: "Hoàn tất hồ sơ kết thúc điều trị.", isAbnormal: true }
    ],
    thresholdHigh: 1,
    highText: "mRS 3–5: Phụ thuộc sinh hoạt mức độ vừa đến nặng → Cần kế hoạch phục hồi chức năng & phòng ngừa biến chứng nằm lâu.",
    lowText: "mRS 0–2: Kết cục chức năng độc lập tốt."
  },
  {
    id: "ger_rockwood_cfs",
    name: "Thang Suy yếu Lâm sàng Rockwood CFS (1–9) (Lão khoa)",
    diseaseTag: "Lão khoa / Suy yếu (Frailty)",
    priorityRank: 34,
    type: "stage_classification",
    stageOptions: [
      { code: "CFS 1", label: "1 — Rất khỏe (Very Fit)", criteria: "Khỏe mạnh, năng động, nhiều năng lượng, tập thể dục thường xuyên.", management: "Duy trì lối sống năng động & tầm soát định kỳ.", isAbnormal: false },
      { code: "CFS 2", label: "2 — Khỏe (Well)", criteria: "Không có bệnh cấp tính, vận động khá tốt nhưng ít hơn mức 1.", management: "Khuyến khích vận động đều đặn.", isAbnormal: false },
      { code: "CFS 3", label: "3 — Kiểm soát tốt (Managing Well)", criteria: "Bệnh mạn tính được kiểm soát tốt, ít vận động ngoài đi bộ sinh hoạt thường ngày.", management: "Duy trì tuân thủ điều trị & vận động nhẹ.", isAbnormal: false },
      { code: "CFS 4", label: "4 — Dễ tổn thương / Tiền suy yếu (Vulnerable)", criteria: "Chưa phụ thuộc người khác nhưng triệu chứng bắt đầu giới hạn hoạt động, hay than 'chậm chạp/mệt'.", management: "Tối ưu dinh dưỡng, tập kháng lực & rà soát đa dược.", isAbnormal: false },
      { code: "CFS 5", label: "5 — Suy yếu nhẹ (Mildly Frail)", criteria: "Chậm chạp rõ, cần hỗ trợ IADL bậc cao (tài chính, đi lại, việc nhà nặng, quản lý thuốc).", management: "Hỗ trợ quản lý thuốc/sinh hoạt, phòng té ngã & bổ sung dinh dưỡng.", isAbnormal: true },
      { code: "CFS 6", label: "6 — Suy yếu trung bình (Moderately Frail)", criteria: "Cần hỗ trợ mọi hoạt động ngoài trời, việc nhà, lên cầu thang, tắm rửa & mặc đồ tối thiểu.", management: "Đánh giá CGA toàn diện, cá thể hóa mục tiêu HbA1c/HA tránh điều trị quá mức.", isAbnormal: true },
      { code: "CFS 7", label: "7 — Suy yếu nặng (Severely Frail)", criteria: "Phụ thuộc hoàn toàn chăm sóc cá nhân (thể chất hoặc nhận thức) nhưng tình trạng ổn định.", management: "Chăm sóc điều dưỡng toàn diện, rà soát giảm bớt thuốc không cần thiết (deprescribing).", isAbnormal: true },
      { code: "CFS 8", label: "8 — Suy yếu rất nặng (Very Severely Frail)", criteria: "Phụ thuộc hoàn toàn, gần cuối đời, thường không hồi phục ngay cả khi mắc bệnh nhẹ.", management: "Ưu tiên chất lượng sống, chăm sóc nâng đỡ & thảo luận mục tiêu điều trị với gia đình.", isAbnormal: true },
      { code: "CFS 9", label: "9 — Bệnh giai đoạn cuối (Terminally Ill)", criteria: "Tiên lượng sống < 6 tháng dù chưa biểu hiện suy yếu nặng rõ rệt.", management: "Chăm sóc giảm nhẹ (Palliative Care).", isAbnormal: true }
    ],
    thresholdHigh: 1,
    highText: "Rockwood CFS ≥ 5 (Suy yếu lâm sàng) → Cần đánh giá CGA, phòng té ngã, dinh dưỡng & cá thể hóa mục tiêu điều trị.",
    lowText: "Rockwood CFS 1–4 — Chưa suy yếu rõ rệt."
  },
  {
    id: "ger_mna_sf",
    name: "Thang điểm Dinh dưỡng MNA-SF (0–14đ) (Lão khoa / Nội trú)",
    diseaseTag: "Lão khoa / Dinh dưỡng",
    priorityRank: 35,
    type: "domain_select",
    scoreMode: "lower_abnormal",
    maxScore: 14,
    thresholdLow: 12,
    domains: [
      {
        key: "intake",
        label: "A. Giảm lượng ăn vào trong 3 tháng qua (chán ăn, tiêu hóa, nhai nuốt)",
        options: [
          { points: 0, label: "Giảm ăn nặng" },
          { points: 1, label: "Giảm ăn trung bình" },
          { points: 2, label: "Không giảm ăn" }
        ]
      },
      {
        key: "weight_loss",
        label: "B. Sụt cân trong 3 tháng qua",
        options: [
          { points: 0, label: "Sụt > 3 kg" },
          { points: 1, label: "Không rõ" },
          { points: 2, label: "Sụt 1–3 kg" },
          { points: 3, label: "Không sụt cân" }
        ]
      },
      {
        key: "mobility",
        label: "C. Khả năng vận động",
        options: [
          { points: 0, label: "Nằm giường hoặc ngồi ghế tại chỗ" },
          { points: 1, label: "Ra khỏi giường/ghế được nhưng không ra ngoài" },
          { points: 2, label: "Đi ra ngoài được" }
        ]
      },
      {
        key: "stress",
        label: "D. Stress tâm lý hoặc bệnh cấp tính trong 3 tháng qua",
        options: [
          { points: 0, label: "Có" },
          { points: 2, label: "Không" }
        ]
      },
      {
        key: "neuro",
        label: "E. Vấn đề tâm thần kinh (sa sút trí tuệ / trầm cảm)",
        options: [
          { points: 0, label: "Sa sút trí tuệ nặng hoặc trầm cảm nặng" },
          { points: 1, label: "Sa sút trí tuệ nhẹ" },
          { points: 2, label: "Không có vấn đề tâm thần kinh" }
        ]
      },
      {
        key: "bmi",
        label: "F. Chỉ số khối cơ thể (BMI)",
        options: [
          { points: 0, label: "BMI < 19 kg/m²" },
          { points: 1, label: "BMI 19 đến < 21 kg/m²" },
          { points: 2, label: "BMI 21 đến < 23 kg/m²" },
          { points: 3, label: "BMI ≥ 23 kg/m²" }
        ]
      }
    ],
    checklistItems: [],
    highText: "MNA-SF < 12 điểm (8–11đ: Nguy cơ suy dinh dưỡng; 0–7đ: Suy dinh dưỡng) → Cần hội chẩn dinh dưỡng, bổ sung đạm/năng lượng & theo dõi cân nặng.",
    lowText: "MNA-SF 12–14 điểm: Tình trạng dinh dưỡng bình thường."
  },
  {
    id: "onco_ecog_ps",
    name: "Thang điểm Thể trạng ECOG Performance Status (0–5)",
    diseaseTag: "Ung bướu / Nội khoa / Đánh giá thể trạng",
    priorityRank: 36,
    type: "stage_classification",
    stageOptions: [
      { code: "ECOG 0", label: "ECOG 0 — Hoạt động bình thường hoàn toàn", criteria: "Có khả năng thực hiện mọi hoạt động như trước khi mắc bệnh mà không có bất kỳ hạn chế nào.", management: "Đủ thể trạng cho mọi phác đồ điều trị chuẩn (phẫu thuật / hóa trị / miễn dịch).", isAbnormal: false },
      { code: "ECOG 1", label: "ECOG 1 — Hạn chế hoạt động nặng", criteria: "Không làm được việc thể lực nặng, nhưng đi lại được và làm được các công việc nhẹ nhàng hoặc ít vận động (việc nhà nhẹ, văn phòng).", management: "Đủ thể trạng cho đa số phác đồ điều trị tích cực.", isAbnormal: false },
      { code: "ECOG 2", label: "ECOG 2 — Đi lại & tự chăm sóc được (> 50% thời gian thức)", criteria: "Đi lại được và tự chăm sóc bản thân hoàn toàn, nhưng không thể làm việc; phải rời giường trên 50% thời gian thức.", management: "Cân nhắc giảm nhẹ cường độ điều trị / đánh giá lợi ích–nguy cơ kỹ trước hóa trị.", isAbnormal: true },
      { code: "ECOG 3", label: "ECOG 3 — Tự chăm sóc hạn chế (> 50% thời gian nằm/ngồi)", criteria: "Chỉ tự chăm sóc bản thân ở mức hạn chế; nằm giường hoặc ngồi ghế trên 50% thời gian thức.", management: "Thường không dung nạp hóa trị độc tế bào chuẩn; ưu tiên điều trị triệu chứng / chăm sóc giảm nhẹ.", isAbnormal: true },
      { code: "ECOG 4", label: "ECOG 4 — Mất khả năng hoàn toàn (100% nằm giường/ghế)", criteria: "Mất hoàn toàn khả năng tự chăm sóc bản thân; nằm liệt giường hoặc ngồi ghế 100% thời gian.", management: "Chăm sóc giảm nhẹ toàn diện (Best Supportive Care).", isAbnormal: true },
      { code: "ECOG 5", label: "ECOG 5 — Tử vong", criteria: "Bệnh nhân đã tử vong.", management: "Hoàn tất hồ sơ.", isAbnormal: true }
    ],
    thresholdHigh: 1,
    highText: "ECOG PS ≥ 2: Suy giảm thể trạng rõ → Cần cân nhắc kỹ khả năng dung nạp điều trị đặc hiệu & phối hợp chăm sóc nâng đỡ.",
    lowText: "ECOG PS 0–1: Thể trạng bảo tồn tốt."
  },
  {
    id: "resp_mmrc_dyspnea",
    name: "Thang điểm Khó thở mMRC (0–4) (GOLD COPD)",
    diseaseTag: "Hô hấp / COPD / Khó thở",
    priorityRank: 37,
    type: "stage_classification",
    stageOptions: [
      { code: "mMRC 0", label: "Độ 0 — Chỉ khó thở khi gắng sức mạnh", criteria: "Tôi chỉ bị khó thở khi hoạt động thể lực gắng sức mạnh.", management: "Ít triệu chứng (mMRC 0–1 → GOLD nhóm A nếu ít đợt cấp).", isAbnormal: false },
      { code: "mMRC 1", label: "Độ 1 — Khó thở khi đi nhanh hoặc lên dốc nhẹ", criteria: "Tôi bị khó thở khi đi nhanh trên đường bằng hoặc khi đi bộ lên dốc thoai thoải.", management: "Ít triệu chứng (mMRC 0–1 → GOLD nhóm A nếu ít đợt cấp).", isAbnormal: false },
      { code: "mMRC 2", label: "Độ 2 — Đi chậm hơn người cùng tuổi / phải dừng để thở", criteria: "Tôi đi bộ chậm hơn người cùng tuổi trên đường bằng vì khó thở, hoặc phải dừng lại để thở khi đi với tốc độ bình thường.", management: "Nhiều triệu chứng (mMRC ≥ 2 → GOLD nhóm B hoặc E); cần thuốc giãn phế quản tác dụng kéo dài (LABA + LAMA).", isAbnormal: true },
      { code: "mMRC 3", label: "Độ 3 — Dừng lại để thở sau ~100m hoặc vài phút", criteria: "Tôi phải dừng lại để thở sau khi đi bộ khoảng 100 mét hoặc sau vài phút đi trên đường bằng.", management: "Nhiều triệu chứng (mMRC ≥ 2); tối ưu LABA + LAMA & phục hồi chức năng hô hấp.", isAbnormal: true },
      { code: "mMRC 4", label: "Độ 4 — Khó thở không ra khỏi nhà / khi mặc quần áo", criteria: "Tôi quá khó thở không thể ra khỏi nhà, hoặc bị khó thở ngay cả khi mặc hay cởi quần áo.", management: "Khó thở rất nặng; đánh giá oxy liệu pháp dài hạn (LTOT), NIV & chăm sóc toàn diện.", isAbnormal: true }
    ],
    thresholdHigh: 1,
    highText: "mMRC ≥ 2: Khó thở nhiều ảnh hưởng sinh hoạt → Xếp nhóm nhiều triệu chứng theo GOLD COPD.",
    lowText: "mMRC 0–1: Mức độ khó thở nhẹ."
  },
  {
    id: "resp_cat_score",
    name: "Bộ câu hỏi CAT — Đánh giá Triệu chứng COPD (0–40đ)",
    diseaseTag: "Hô hấp / COPD",
    priorityRank: 38,
    type: "domain_select",
    maxScore: 40,
    thresholdHigh: 10,
    domains: [
      { key: "cough", label: "1. Ho", options: [{ points: 0, label: "Không bao giờ ho" }, { points: 1, label: "Hiếm khi ho" }, { points: 2, label: "Thỉnh thoảng ho" }, { points: 3, label: "Ho khá thường xuyên" }, { points: 4, label: "Ho nhiều" }, { points: 5, label: "Ho suốt ngày" }] },
      { key: "phlegm", label: "2. Khạc đàm / Đờm", options: [{ points: 0, label: "Không có chút đàm nào" }, { points: 1, label: "Rất ít đàm" }, { points: 2, label: "Ít đàm" }, { points: 3, label: "Khá nhiều đàm" }, { points: 4, label: "Nhiều đàm" }, { points: 5, label: "Lồng ngực đầy đàm" }] },
      { key: "tightness", label: "3. Cảm giác nặng ngực", options: [{ points: 0, label: "Không nặng ngực" }, { points: 1, label: "Rất nhẹ" }, { points: 2, label: "Nhẹ" }, { points: 3, label: "Trung bình" }, { points: 4, label: "Nặng" }, { points: 5, label: "Rất nặng ngực" }] },
      { key: "hill", label: "4. Khó thở khi đi lên dốc hoặc 1 tầng cầu thang", options: [{ points: 0, label: "Không khó thở" }, { points: 1, label: "Rất nhẹ" }, { points: 2, label: "Nhẹ" }, { points: 3, label: "Trung bình" }, { points: 4, label: "Nặng" }, { points: 5, label: "Rất khó thở" }] },
      { key: "activity", label: "5. Hạn chế sinh hoạt ở nhà", options: [{ points: 0, label: "Không hạn chế" }, { points: 1, label: "Hạn chế rất ít" }, { points: 2, label: "Hạn chế nhẹ" }, { points: 3, label: "Hạn chế vừa" }, { points: 4, label: "Hạn chế nhiều" }, { points: 5, label: "Rất hạn chế" }] },
      { key: "confidence", label: "6. Tự tin khi rời khỏi nhà dù có bệnh phổi", options: [{ points: 0, label: "Hoàn toàn tự tin" }, { points: 1, label: "Khá tự tin" }, { points: 2, label: "Tự tin vừa" }, { points: 3, label: "Ít tự tin" }, { points: 4, label: "Rất thiếu tự tin" }, { points: 5, label: "Hoàn toàn không tự tin" }] },
      { key: "sleep", label: "7. Giấc ngủ", options: [{ points: 0, label: "Ngủ ngon" }, { points: 1, label: "Ít ảnh hưởng" }, { points: 2, label: "Ngủ hơi chập chờn" }, { points: 3, label: "Khó ngủ vừa" }, { points: 4, label: "Mất ngủ nhiều" }, { points: 5, label: "Không ngủ ngon được vì bệnh phổi" }] },
      { key: "energy", label: "8. Năng lượng / Sức lực", options: [{ points: 0, label: "Tràn đầy năng lượng" }, { points: 1, label: "Khá khỏe" }, { points: 2, label: "Hơi mệt" }, { points: 3, label: "Mệt vừa" }, { points: 4, label: "Rất mệt" }, { points: 5, label: "Không còn chút năng lượng nào" }] }
    ],
    checklistItems: [],
    highText: "CAT ≥ 10 điểm (10–20đ: ảnh hưởng TB; 21–30đ: nặng; > 30đ: rất nặng) → Đạt ngưỡng nhiều triệu chứng theo GOLD (nhóm B hoặc E); thay đổi ≥ 2đ có ý nghĩa lâm sàng.",
    lowText: "CAT < 10 điểm: Ảnh hưởng triệu chứng COPD mức độ nhẹ."
  },
  {
    id: "cv_ccs_angina",
    name: "Phân độ Cơn đau thắt ngực CCS (I–IV)",
    diseaseTag: "Tim mạch / Bệnh mạch vành",
    priorityRank: 39,
    type: "stage_classification",
    stageOptions: [
      { code: "CCS I", label: "CCS Độ I — Chỉ đau khi gắng sức mạnh", criteria: "Hoạt động thể lực thông thường (đi bộ, leo cầu thang) không gây đau thắt ngực; chỉ đau khi gắng sức mạnh, nhanh hoặc kéo dài.", management: "Điều trị nội khoa tối ưu (OMT) & kiểm soát yếu tố nguy cơ.", isAbnormal: false },
      { code: "CCS II", label: "CCS Độ II — Hạn chế nhẹ hoạt động thông thường", criteria: "Đau thắt ngực khi đi bộ/leo cầu thang nhanh, đi lên dốc, đi bộ sau bữa ăn, trời lạnh/gió, căng thẳng cảm xúc hoặc vài giờ đầu sau thức dậy.", management: "Điều trị nội khoa tối ưu chống đau thắt ngực (chẹn beta / CCB / nitrate tác dụng dài).", isAbnormal: true },
      { code: "CCS III", label: "CCS Độ III — Hạn chế nhiều hoạt động thông thường", criteria: "Đau thắt ngực khi đi bộ 1–2 dãy nhà trên đường bằng (~100–200m) hoặc leo 1 tầng cầu thang ở tốc độ bình thường.", management: "Tối ưu thuốc chống thiếu máu cơ tim & đánh giá chỉ định chụp mạch vành / tái tưới máu.", isAbnormal: true },
      { code: "CCS IV", label: "CCS Độ IV — Đau khi gắng sức rất nhẹ hoặc khi nghỉ", criteria: "Không thể thực hiện bất kỳ hoạt động thể lực nào mà không gây khó chịu; cơn đau thắt ngực có thể xảy ra ngay cả khi nghỉ ngơi.", management: "Cảnh giác Đau thắt ngực không ổn định / Hội chứng vành cấp → Làm ECG, Troponin & xử trí cấp cứu tim mạch.", isAbnormal: true }
    ],
    thresholdHigh: 1,
    highText: "CCS II–IV: Đau thắt ngực ảnh hưởng sinh hoạt (CCS IV cần loại trừ Hội chứng vành cấp ngay).",
    lowText: "CCS I — Không hạn chế hoạt động thể lực thông thường."
  },
  {
    id: "onco_pps_scale",
    name: "Thang điểm Chức năng Giảm nhẹ PPSv2 (0–100%) — Tiên lượng sống Ung thư",
    diseaseTag: "Ung bướu / Chăm sóc giảm nhẹ / Tiên lượng sống",
    priorityRank: 40,
    type: "stage_classification",
    stageOptions: [
      { code: "PPS 100%", label: "PPS 100% — Đi lại & sinh hoạt bình thường, không dấu bệnh", criteria: "Đi lại hoàn toàn; hoạt động/làm việc bình thường, không bằng chứng bệnh; tự chăm sóc & ăn uống bình thường; tri giác tỉnh táo.", management: "Tiên lượng sống thường nhiều tháng đến > 1 năm.", isAbnormal: false },
      { code: "PPS 90%", label: "PPS 90% — Đi lại bình thường, có bằng chứng bệnh", criteria: "Đi lại hoàn toàn; làm việc bình thường, có một ít bằng chứng bệnh; tự chăm sóc & ăn uống bình thường; tri giác tỉnh táo.", management: "Trung vị sống còn ~ > 7–9 tháng (theo cohort ngoại trú ung bướu).", isAbnormal: false },
      { code: "PPS 80%", label: "PPS 80% — Đi lại bình thường, hoạt động cần gắng sức", criteria: "Đi lại hoàn toàn; hoạt động bình thường nhưng cần cố gắng; có bằng chứng bệnh; tự chăm sóc & ăn uống bình thường/giảm nhẹ; tỉnh táo.", management: "Trung vị sống còn ~ 6–9+ tháng.", isAbnormal: false },
      { code: "PPS 70%", label: "PPS 70% — Giảm đi lại, không làm được việc thường ngày", criteria: "Giảm khả năng đi lại; không làm được công việc thường ngày; bệnh tiến triển đáng kể; tự chăm sóc hoàn toàn; ăn bình thường/giảm; tỉnh táo.", management: "Trung vị sống còn ~ 3–9 tháng (95–441 ngày tùy quần thể).", isAbnormal: true },
      { code: "PPS 60%", label: "PPS 60% — Cần trợ giúp thỉnh thoảng, không làm việc nhà", criteria: "Giảm đi lại; không làm được việc nhà/sở thích; tự chăm sóc cần giúp thỉnh thoảng; ăn bình thường/giảm; tỉnh táo hoặc lú lẫn nhẹ.", management: "Trung vị sống còn ~ 2–6 tháng (~104–139 ngày).", isAbnormal: true },
      { code: "PPS 50%", label: "PPS 50% — Chủ yếu ngồi/nằm, cần trợ giúp đáng kể", criteria: "Chủ yếu ngồi hoặc nằm; không làm được bất kỳ công việc nào; bệnh lan rộng; cần trợ giúp đáng kể khi tự chăm sóc; tỉnh táo hoặc lú lẫn.", management: "Trung vị sống còn ~ 40–90 ngày (1.5–3 tháng) — Ngưỡng chuẩn cân nhắc Chăm sóc giảm nhẹ chuyên biệt / Hospice.", isAbnormal: true },
      { code: "PPS 40%", label: "PPS 40% — Chủ yếu nằm giường, cần trợ giúp phần lớn", criteria: "Chủ yếu nằm giường; không làm được hầu hết hoạt động; cần trợ giúp phần lớn sinh hoạt cá nhân; ăn bình thường/giảm; tỉnh táo hoặc ngủ gà/lú lẫn.", management: "Trung vị sống còn ~ 21–50 ngày (~3–7 tuần).", isAbnormal: true },
      { code: "PPS 30%", label: "PPS 30% — Nằm liệt giường hoàn toàn, chăm sóc toàn phần", criteria: "Nằm liệt giường hoàn toàn; không thực hiện được hoạt động nào; chăm sóc toàn phần; ăn bình thường/giảm; tỉnh táo hoặc ngủ gà/lú lẫn.", management: "Trung vị sống còn ~ 10–28 ngày (~2–4 tuần); kết hợp thêm PPI để tiên lượng chính xác hơn.", isAbnormal: true },
      { code: "PPS 20%", label: "PPS 20% — Nằm liệt giường, chỉ uống từng ngụm nhỏ", criteria: "Nằm liệt giường hoàn toàn; chăm sóc toàn phần; ăn uống tối thiểu (chỉ nhấp từng ngụm); tỉnh táo hoặc ngủ gà/lú lẫn.", management: "Trung vị sống còn ~ 3–14 ngày (1–2 tuần) → Kích hoạt chăm sóc giai đoạn cuối đời & trao đổi gia đình.", isAbnormal: true },
      { code: "PPS 10%", label: "PPS 10% — Nằm liệt giường, chỉ chăm sóc răng miệng", criteria: "Nằm liệt giường hoàn toàn; chăm sóc toàn phần; chỉ làm ẩm/chăm sóc răng miệng; ngủ gà hoặc hôn mê ± lú lẫn.", management: "Trung vị sống còn ~ 1–5 ngày → Ngưng thuốc không thiết yếu, kiểm soát triệu chứng tối đa (đau, khó thở, khò khè).", isAbnormal: true },
      { code: "PPS 0%", label: "PPS 0% — Tử vong", criteria: "Bệnh nhân đã tử vong.", management: "Hoàn tất hồ sơ.", isAbnormal: true }
    ],
    thresholdHigh: 1,
    highText: "PPS ≤ 70% (đặc biệt PPS ≤ 50%): Suy giảm chức năng đáng kể → Tham khảo trung vị sống còn theo từng mức PPS & lập kế hoạch chăm sóc giảm nhẹ.",
    lowText: "PPS 80–100%: Thể trạng chức năng bảo tồn tốt."
  },
  {
    id: "onco_ppi_score",
    name: "Chỉ số Tiên lượng Sống PPI (Palliative Prognostic Index, Morita 0–15đ)",
    diseaseTag: "Ung bướu / Chăm sóc giảm nhẹ / Tiên lượng sống",
    priorityRank: 41,
    type: "domain_select",
    maxScore: 15,
    thresholdHigh: 4.5,
    domains: [
      {
        key: "pps",
        label: "1. Thang điểm Chức năng Giảm nhẹ (PPS)",
        options: [
          { points: 0, label: "PPS 60–100% (còn đi lại/ngồi được, trợ giúp ít)" },
          { points: 2.5, label: "PPS 30–50% (chủ yếu ngồi/nằm giường)" },
          { points: 4, label: "PPS 10–20% (nằm liệt giường hoàn toàn, ăn tối thiểu)" }
        ]
      },
      {
        key: "intake",
        label: "2. Lượng ăn uống qua đường miệng",
        options: [
          { points: 0, label: "Bình thường" },
          { points: 1, label: "Giảm vừa (ăn được nhiều hơn vài miếng)" },
          { points: 2.5, label: "Giảm nặng (chỉ ăn vài miếng hoặc ít hơn)" }
        ]
      },
      {
        key: "edema",
        label: "3. Phù (Phù ngoại biên / phù toàn thân)",
        options: [
          { points: 0, label: "Không có" },
          { points: 1, label: "Có phù" }
        ]
      },
      {
        key: "dyspnea",
        label: "4. Khó thở khi nghỉ ngơi",
        options: [
          { points: 0, label: "Không có" },
          { points: 3.5, label: "Có khó thở khi nghỉ ngơi" }
        ]
      },
      {
        key: "delirium",
        label: "5. Sảng / Delirium (loại trừ nguyên nhân đơn thuần do 1 thuốc)",
        options: [
          { points: 0, label: "Không có" },
          { points: 4, label: "Có sảng" }
        ]
      }
    ],
    checklistItems: [],
    highText: "PPI > 4 điểm (4.5–6đ: Tiên lượng sống ~3–6 tuần, trung vị ~38 ngày; PPI > 6đ: Tiên lượng sống < 3 tuần với độ nhạy 80% & đặc hiệu 85%, trung vị ~16 ngày) → Họp gia đình, lập kế hoạch chăm sóc cuối đời & kiểm soát triệu chứng.",
    lowText: "PPI ≤ 4 điểm: Tiên lượng sống > 6 tuần (trung vị ~79 ngày) → Tiếp tục chăm sóc giảm nhẹ & theo dõi định kỳ."
  },
  {
    id: "resp_cap_byt_2026",
    name: "Phân độ Viêm phổi cộng đồng — Bộ Y tế (QĐ 2147/QĐ-BYT 2026)",
    diseaseTag: "Viêm phổi cộng đồng (VN)",
    priorityRank: 42,
    type: "stage_classification",
    stageOptions: [
      {
        code: "CAP Nhẹ",
        label: "Mức độ Nhẹ — Điều trị ngoại trú",
        criteria: "CURB-65: 0–1 điểm (hoặc CRB-65: 0 điểm) / PSI Class I–II; huyết động ổn định, không suy hô hấp, ăn uống được, đủ điều kiện theo dõi tại nhà. [BYT QĐ 2147/2026]",
        management: "Kháng sinh đường uống theo hướng dẫn BYT 2026 (tùy tuổi & bệnh đồng mắc); tái khám đánh giá lại sau 48–72 giờ hoặc sớm hơn nếu nặng lên.",
        isAbnormal: false
      },
      {
        code: "CAP Trung bình",
        label: "Mức độ Trung bình — Nhập viện nội trú",
        criteria: "CURB-65: 2 điểm (hoặc CRB-65: 1–2 điểm) / PSI Class III (cân nhắc theo dõi ngắn hạn); hoặc có bệnh đồng mắc mất bù / không uống được thuốc / tổn thương X-quang > 1 thùy. [BYT QĐ 2147/2026]",
        management: "Điều trị nội trú tại khoa Nội / Hô hấp / Truyền nhiễm; kháng sinh đường tĩnh mạch (Beta-lactam ± Macrolid hoặc Fluoroquinolon hô hấp), bù dịch, theo dõi SpO₂.",
        isAbnormal: true
      },
      {
        code: "CAP Nặng",
        label: "Mức độ Nặng — Nội trú / Hồi sức tích cực (ICU)",
        criteria: "CURB-65: 3–5 điểm / PSI Class IV–V; HOẶC có ≥ 1 tiêu chuẩn chính (sốc nhiễm khuẩn cần vận mạch, suy hô hấp cần thở máy) / ≥ 3 tiêu chuẩn phụ ATS/IDSA. [BYT QĐ 2147/2026; ATS/IDSA 2019]",
        management: "Nhập ICU / theo dõi sát; kháng sinh tĩnh mạch sớm phổ rộng phối hợp (cân nhắc phủ P. aeruginosa / MRSA nếu có nguy cơ MDR), hỗ trợ hô hấp & hồi sức huyết động, cấy máu/đàm.",
        isAbnormal: true
      }
    ],
    thresholdHigh: 1,
    highText: "Viêm phổi cộng đồng mức độ Trung bình–Nặng → Chỉ định nhập viện nội trú / đánh giá ICU, khởi trị kháng sinh sớm & theo dõi sát. [BYT QĐ 2147/2026]",
    lowText: "Viêm phổi cộng đồng mức độ Nhẹ → Cân nhắc điều trị ngoại trú nếu đủ an toàn & tái khám sau 48–72 giờ. [BYT QĐ 2147/2026]"
  },
  {
    id: "resp_crb65_score",
    name: "Thang điểm CRB-65 — Viêm phổi cộng đồng (Không cần XN máu, BTS / BYT)",
    diseaseTag: "Viêm phổi cộng đồng",
    priorityRank: 43,
    type: "checklist_panel",
    checklistItems: [
      {
        label: "C — Lú lẫn / rối loạn tri giác mới khởi phát (AMTS ≤ 8 hoặc mất định hướng) (+1 điểm)",
        points: 1
      },
      {
        label: "R — Nhịp thở ≥ 30 lần/phút (+1 điểm)",
        points: 1
      },
      {
        label: "B — Huyết áp tâm thu < 90 mmHg HOẶC tâm trương ≤ 60 mmHg (+1 điểm)",
        points: 1
      },
      {
        label: "65 — Tuổi ≥ 65 tuổi (+1 điểm)",
        points: 1
      }
    ],
    thresholdHigh: 1,
    highText: "CRB-65 ≥ 1 điểm (1–2đ: nguy cơ trung bình ~8%, cân nhắc nhập viện đánh giá; 3–4đ: nguy cơ cao ~31%, nhập viện khẩn & đánh giá ICU). [BTS / BYT]",
    lowText: "CRB-65 = 0 điểm: Nguy cơ tử vong 30 ngày rất thấp (~1.2%) → Có thể xem xét điều trị ngoại trú nếu SpO₂ & hoàn cảnh xã hội an toàn. [BTS / BYT]"
  },
  {
    id: "resp_psi_port_class",
    name: "Phân tầng Viêm phổi cộng đồng PSI / PORT (Class I–V, Fine 1997 / ATS-IDSA)",
    diseaseTag: "Viêm phổi cộng đồng",
    priorityRank: 44,
    type: "stage_classification",
    stageOptions: [
      {
        code: "PSI Class I",
        label: "Class I — Nguy cơ rất thấp (tử vong 30 ngày: 0.1–0.4%)",
        criteria: "Tuổi ≤ 50, KHÔNG có 5 bệnh đồng mắc (ung thư, bệnh gan, suy tim, bệnh mạch máu não, bệnh thận) VÀ KHÔNG có dấu hiệu khám nặng (lú lẫn, mạch ≥ 125, thở ≥ 30, HATT < 90, T < 35°C hoặc ≥ 40°C).",
        management: "Phù hợp điều trị ngoại trú (kháng sinh uống) nếu SpO₂ ổn, ăn uống được & có người chăm sóc. [ATS/IDSA 2019; Fine 1997]",
        isAbnormal: false
      },
      {
        code: "PSI Class II",
        label: "Class II — Nguy cơ thấp (≤ 70 điểm; tử vong: 0.6–0.7%)",
        criteria: "Tổng điểm PSI ≤ 70 điểm.",
        management: "Phù hợp điều trị ngoại trú nếu lâm sàng & xã hội cho phép; đánh giá lại sau 48–72 giờ. [ATS/IDSA 2019]",
        isAbnormal: false
      },
      {
        code: "PSI Class III",
        label: "Class III — Nguy cơ trung bình thấp (71–90 điểm; tử vong: 0.9–2.8%)",
        criteria: "Tổng điểm PSI từ 71 đến 90 điểm.",
        management: "Cân nhắc theo dõi ngắn hạn tại viện hoặc điều trị ngoại trú giám sát chặt tùy lâm sàng & SpO₂. [ATS/IDSA 2019]",
        isAbnormal: true
      },
      {
        code: "PSI Class IV",
        label: "Class IV — Nguy cơ trung bình cao (91–130 điểm; tử vong: 8.2–9.3%)",
        criteria: "Tổng điểm PSI từ 91 đến 130 điểm.",
        management: "Khuyến cáo nhập viện điều trị nội trú bằng kháng sinh tĩnh mạch & theo dõi sát. [ATS/IDSA 2019; BYT 2026]",
        isAbnormal: true
      },
      {
        code: "PSI Class V",
        label: "Class V — Nguy cơ cao (> 130 điểm; tử vong: 27–31%)",
        criteria: "Tổng điểm PSI > 130 điểm.",
        management: "Nhập viện điều trị nội trú tích cực; đánh giá tiêu chuẩn nhập ICU (ATS/IDSA / SMART-COP). [ATS/IDSA 2019; BYT 2026]",
        isAbnormal: true
      }
    ],
    thresholdHigh: 1,
    highText: "PSI Class III–V → Cân nhắc theo dõi ngắn hạn (III) hoặc nhập viện nội trú / đánh giá ICU (IV–V). [ATS/IDSA 2019; Fine 1997]",
    lowText: "PSI Class I–II → Nguy cơ thấp, có thể điều trị ngoại trú nếu không có chỉ định nhập viện khác. [ATS/IDSA 2019]"
  },
  {
    id: "resp_psi_port_calc",
    name: "Bảng cộng điểm PSI / PORT (Chưa gồm tuổi: Nam +tuổi, Nữ +tuổi−10)",
    diseaseTag: "Viêm phổi cộng đồng",
    priorityRank: 45,
    type: "checklist_panel",
    checklistItems: [
      {
        label: "Sống tại viện dưỡng lão / nhà chăm sóc dài hạn (+10 điểm)",
        points: 10
      },
      {
        label: "Bệnh đồng mắc: Ung thư đang hoạt động / trong 1 năm (+30 điểm)",
        points: 30
      },
      {
        label: "Bệnh đồng mắc: Bệnh gan (+20 điểm)",
        points: 20
      },
      {
        label: "Bệnh đồng mắc: Suy tim sung huyết (+10 điểm)",
        points: 10
      },
      {
        label: "Bệnh đồng mắc: Bệnh mạch máu não (+10 điểm)",
        points: 10
      },
      {
        label: "Bệnh đồng mắc: Bệnh thận (+10 điểm)",
        points: 10
      },
      {
        label: "Khám: Rối loạn tri giác / lú lẫn (+20 điểm)",
        points: 20
      },
      {
        label: "Khám: Nhịp thở ≥ 30 lần/phút (+20 điểm)",
        points: 20
      },
      {
        label: "Khám: Huyết áp tâm thu < 90 mmHg (+20 điểm)",
        points: 20
      },
      {
        label: "Khám: Thân nhiệt < 35°C hoặc ≥ 40°C (+15 điểm)",
        points: 15
      },
      {
        label: "Khám: Mạch ≥ 125 lần/phút (+10 điểm)",
        points: 10
      },
      {
        label: "CLS: pH máu động mạch < 7.35 (+30 điểm)",
        points: 30
      },
      {
        label: "CLS: BUN ≥ 30 mg/dL (hoặc Ure ≥ 11 mmol/L) (+20 điểm)",
        points: 20
      },
      {
        label: "CLS: Natri máu < 130 mmol/L (+20 điểm)",
        points: 20
      },
      {
        label: "CLS: Glucose máu ≥ 250 mg/dL (≥ 14 mmol/L) (+10 điểm)",
        points: 10
      },
      {
        label: "CLS: Hematocrit (Hct) < 30% (+10 điểm)",
        points: 10
      },
      {
        label: "CLS: PaO₂ < 60 mmHg hoặc SpO₂ < 90% (+10 điểm)",
        points: 10
      },
      {
        label: "Hình ảnh: Tràn dịch màng phổi trên X-quang ngực (+10 điểm)",
        points: 10
      }
    ],
    thresholdHigh: 40,
    highText: "Điểm yếu tố ≥ 40 (chưa cộng tuổi) — Lưu ý cộng thêm Tuổi (Nam: +tuổi; Nữ: +tuổi − 10) rồi đối chiếu PSI: ≤ 70 (II), 71–90 (III), 91–130 (IV), > 130 (V). [Fine 1997; ATS/IDSA 2019]",
    lowText: "Cộng thêm Tuổi (Nam: +tuổi; Nữ: +tuổi − 10) rồi đối chiếu PSI: ≤ 70 (Class II), 71–90 (Class III), 91–130 (Class IV), > 130 (Class V). [Fine 1997]"
  },
  {
    id: "resp_ats_idsa_scap",
    name: "Tiêu chuẩn Viêm phổi cộng đồng nặng (ATS/IDSA 2007–2019 / BYT 2026)",
    diseaseTag: "Viêm phổi nặng / ICU",
    priorityRank: 46,
    type: "checklist_panel",
    checklistItems: [
      {
        label: "[TIÊU CHUẨN CHÍNH] Sốc nhiễm khuẩn cần dùng thuốc vận mạch (+3 điểm)",
        points: 3
      },
      {
        label: "[TIÊU CHUẨN CHÍNH] Suy hô hấp cần thở máy xâm lấn (+3 điểm)",
        points: 3
      },
      {
        label: "[Phụ] Nhịp thở ≥ 30 lần/phút (+1 điểm)",
        points: 1
      },
      {
        label: "[Phụ] PaO₂/FiO₂ ≤ 250 mmHg (+1 điểm)",
        points: 1
      },
      {
        label: "[Phụ] Thâm nhiễm nhiều thùy phổi trên X-quang (+1 điểm)",
        points: 1
      },
      {
        label: "[Phụ] Lú lẫn / mất định hướng mới khởi phát (+1 điểm)",
        points: 1
      },
      {
        label: "[Phụ] Tăng urê máu: BUN ≥ 20 mg/dL (hoặc Ure ≥ 7.1 mmol/L) (+1 điểm)",
        points: 1
      },
      {
        label: "[Phụ] Giảm bạch cầu: WBC < 4.0 G/L do nhiễm trùng (+1 điểm)",
        points: 1
      },
      {
        label: "[Phụ] Giảm tiểu cầu: PLT < 100 G/L (+1 điểm)",
        points: 1
      },
      {
        label: "[Phụ] Hạ thân nhiệt: < 36°C (+1 điểm)",
        points: 1
      },
      {
        label: "[Phụ] Tụt huyết áp cần bù dịch tích cực (+1 điểm)",
        points: 1
      }
    ],
    thresholdHigh: 3,
    highText: "ĐỦ TIÊU CHUẨN VIÊM PHỔI NẶNG (≥ 1 tiêu chuẩn chính HOẶC ≥ 3 tiêu chuẩn phụ) → Chỉ định nhập ICU / hồi sức tích cực & kháng sinh phổ rộng sớm. [ATS/IDSA 2007–2019; BYT 2026]",
    lowText: "Chưa đủ tiêu chuẩn viêm phổi nặng theo ATS/IDSA (< 1 TC chính và < 3 TC phụ) — Tiếp tục đánh giá lâm sàng & SpO₂. [ATS/IDSA 2019]"
  },
  {
    id: "resp_smart_cop",
    name: "Thang điểm SMART-COP — Nguy cơ cần hỗ trợ hô hấp / vận mạch (0–11đ)",
    diseaseTag: "Viêm phổi nặng / ICU",
    priorityRank: 47,
    type: "checklist_panel",
    checklistItems: [
      {
        label: "S — Huyết áp tâm thu < 90 mmHg (+2 điểm)",
        points: 2
      },
      {
        label: "M — Thâm nhiễm nhiều thùy phổi trên X-quang (+1 điểm)",
        points: 1
      },
      {
        label: "A — Albumin máu < 35 g/L (+1 điểm)",
        points: 1
      },
      {
        label: "R — Nhịp thở ≥ 25/ph (≤ 50T) HOẶC ≥ 30/ph (> 50T) (+1 điểm)",
        points: 1
      },
      {
        label: "T — Mạch nhanh ≥ 125 lần/phút (+1 điểm)",
        points: 1
      },
      {
        label: "C — Lú lẫn mới khởi phát (+1 điểm)",
        points: 1
      },
      {
        label: "O — Oxy máu thấp: ≤ 50T (PaO₂ < 70 / SpO₂ ≤ 93% / P/F < 333) HOẶC > 50T (PaO₂ < 60 / SpO₂ ≤ 90% / P/F < 250) (+2 điểm)",
        points: 2
      },
      {
        label: "P — pH máu động mạch < 7.35 (+2 điểm)",
        points: 2
      }
    ],
    thresholdHigh: 5,
    highText: "SMART-COP ≥ 5 điểm: Nguy cơ CAO (5–6đ: ~1/3) đến RẤT CAO (≥ 7đ: ~2/3) cần hỗ trợ hô hấp/vận mạch tích cực (IRVS) → Cân nhắc nhập ICU sớm. [Charles 2008]",
    lowText: "SMART-COP 0–4 điểm (0–2đ: nguy cơ thấp; 3–4đ: nguy cơ trung bình ~1/8 cần hỗ trợ hô hấp/vận mạch) → Theo dõi sát lâm sàng & SpO₂. [Charles 2008]"
  },
  {
    id: "resp_hap_vap_classification",
    name: "Phân loại Viêm phổi bệnh viện (HAP) & Liên quan thở máy (VAP)",
    diseaseTag: "Viêm phổi bệnh viện / VAP",
    priorityRank: 48,
    type: "stage_classification",
    stageOptions: [
      {
        code: "CAP",
        label: "Viêm phổi cộng đồng (CAP)",
        criteria: "Khởi phát ngoài bệnh viện hoặc < 48 giờ sau nhập viện, không liên quan thủ thuật xâm lấn đường thở.",
        management: "Áp dụng thang điểm CURB-65 / CRB-65 / PSI & phác đồ CAP (BYT QĐ 2147/2026).",
        isAbnormal: false
      },
      {
        code: "HAP sớm",
        label: "HAP khởi phát sớm — Nguy cơ vi khuẩn đa kháng (MDR) thấp",
        criteria: "Xuất hiện ≥ 48 giờ sau nhập viện, < 5 ngày nằm viện, KHÔNG dùng KS tĩnh mạch trong 90 ngày qua, không sốc nhiễm khuẩn / ARDS.",
        management: "Cấy đàm/dịch hút khí quản & cấy máu; kháng sinh theo kháng sinh đồ địa phương (đơn trị phủ vi khuẩn nhạy cảm theo phác đồ BV/ATS-IDSA).",
        isAbnormal: true
      },
      {
        code: "HAP muộn / MDR",
        label: "HAP khởi phát muộn / Có yếu tố nguy cơ đa kháng (MDR)",
        criteria: "Khởi phát ≥ 5 ngày nằm viện HOẶC dùng KS tĩnh mạch trong 90 ngày qua HOẶC sốc nhiễm khuẩn / ARDS / lọc máu cấp.",
        management: "Kháng sinh phổ rộng kinh nghiệm phối hợp phủ Pseudomonas aeruginosa & MRSA (nếu nguy cơ cao) theo kháng sinh đồ tại khoa; xuống thang sau 48–72 giờ.",
        isAbnormal: true
      },
      {
        code: "VAP",
        label: "Viêm phổi liên quan thở máy (VAP)",
        criteria: "Xuất hiện ≥ 48 giờ sau đặt nội khí quản & thở máy xâm lấn.",
        management: "Lấy bệnh phẩm hô hấp dưới (ETA/BAL) trước khi đổi KS; phác đồ kinh nghiệm phủ P. aeruginosa + MRSA theo vi sinh tại ICU; đánh giá xuống thang & cai máy thở hằng ngày.",
        isAbnormal: true
      }
    ],
    thresholdHigh: 1,
    highText: "Viêm phổi bệnh viện (HAP) / Liên quan thở máy (VAP) → Cần cấy vi sinh trước KS, đánh giá nguy cơ MDR & xuống thang sau 48–72 giờ. [ATS/IDSA; BYT]",
    lowText: "Viêm phổi cộng đồng (CAP) → Phân tầng mức độ nặng theo QĐ 2147/QĐ-BYT 2026 / CURB-65 / PSI."
  }
];

const DEFAULT_RULE_PACK = {
  version: "2026.12.19_pneumonia_tools",
  labCatalog: DEFAULT_LAB_CATALOG,
  chiefComplaints: [
    { code: "chest_pain", label: "Đau ngực" },
    { code: "dyspnea", label: "Khó thở" },
    { code: "abdominal_pain", label: "Đau bụng" },
    { code: "fever", label: "Sốt" },
    { code: "palpitations", label: "Nhịp tim nhanh / Hồi hộp" },
    { code: "edema", label: "Phù 2 chân / Phù toàn thân" },
    { code: "gi_bleed", label: "Nôn ra máu / Đi cầu phân đen" },
    { code: "dizziness", label: "Chóng mặt / Mệt lả" }
  ],
  historyTagSchemas: [
    {
      tagId: "CKD",
      label: "Bệnh thận mạn (CKD)",
      suggestedFields: [
        { key: "duration", label: "Thời gian mắc", placeholder: "VD: 5 năm" },
        { key: "baseline_cr", label: "Creatinin nền", placeholder: "VD: 145 µmol/L" },
        { key: "stage", label: "Giai đoạn", placeholder: "VD: G3b / G4 / G5" },
        { key: "uacr", label: "uACR", placeholder: "VD: 350 mg/g" }
      ]
    },
    {
      tagId: "HTN",
      label: "Tăng huyết áp",
      suggestedFields: [
        { key: "duration", label: "Thời gian phát hiện", placeholder: "VD: 10 năm" },
        { key: "max_bp", label: "HA tâm thu cao nhất", placeholder: "VD: 180 mmHg" },
        { key: "target_organ", label: "Biến chứng cơ quan đích", placeholder: "VD: Dày thất trái, bệnh thận..." },
        { key: "meds", label: "Thuốc đang duy trì", placeholder: "VD: Losartan 50mg, Amlodipine 5mg" }
      ]
    },
    {
      tagId: "DM2",
      label: "Đái tháo đường típ 2",
      suggestedFields: [
        { key: "duration", label: "Thời gian mắc", placeholder: "VD: 8 năm" },
        { key: "hba1c", label: "HbA1c gần nhất", placeholder: "VD: 7.6%" },
        { key: "complications", label: "Biến chứng mạn", placeholder: "VD: Thần kinh ngoại biên, võng mạc..." },
        { key: "regimen", label: "Phác đồ đang dùng", placeholder: "VD: Metformin, Insulin Glargine..." }
      ]
    },
    {
      tagId: "HF",
      label: "Suy tim mạn",
      suggestedFields: [
        { key: "lvef", label: "Phân suất tống máu (LVEF)", placeholder: "VD: 35% (HFrEF)" },
        { key: "nyha", label: "Phân độ NYHA", placeholder: "VD: NYHA III" },
        { key: "etiology", label: "Nguyên nhân", placeholder: "VD: Bệnh tim thiếu máu cục bộ" },
        { key: "gdmt", label: "Thuốc nền tảng đang dùng", placeholder: "VD: Sacubitril/Valsartan, Bisoprolol..." }
      ]
    },
    {
      tagId: "AF",
      label: "Rung nhĩ",
      suggestedFields: [
        { key: "type", label: "Thể rung nhĩ", placeholder: "VD: Kịch phát / Dai dẳng / Mạn" },
        { key: "cha2ds2", label: "Điểm CHA2DS2-VA", placeholder: "VD: 4 điểm" },
        { key: "anticoag", label: "Thuốc chống đông", placeholder: "VD: Apixaban 5mg x 2 / Chưa dùng" }
      ]
    },
    {
      tagId: "CAD",
      label: "Bệnh mạch vành / Đặt stent",
      suggestedFields: [
        { key: "event_year", label: "Thời điểm biến cố / can thiệp", placeholder: "VD: Đặt stent LAD 2023" },
        { key: "antiplatelet", label: "Kháng kết tập tiểu cầu", placeholder: "VD: Aspirin 81mg / Clopidogrel 75mg" }
      ]
    },
    {
      tagId: "COPD",
      label: "COPD / Hen phế quản",
      suggestedFields: [
        { key: "gold_group", label: "Phân nhóm GOLD / Bậc hen", placeholder: "VD: GOLD E" },
        { key: "exacerbations", label: "Số đợt cấp năm qua", placeholder: "VD: 2 đợt phải nhập viện" },
        { key: "inhaler", label: "Thuốc hít duy trì", placeholder: "VD: LABA/LAMA/ICS" }
      ]
    },
    {
      tagId: "CIRRHOSIS",
      label: "Xơ gan / Viêm gan mạn",
      suggestedFields: [
        { key: "etiology", label: "Nguyên nhân", placeholder: "VD: Viêm gan B / Rượu / Viêm gan C" },
        { key: "child_pugh", label: "Child-Pugh / MELD", placeholder: "VD: Child-Pugh B (8 điểm)" },
        { key: "complications", label: "Tiền sử biến chứng", placeholder: "VD: Cổ trướng, giãn TMTQ độ II" }
      ]
    },
    {
      tagId: "STROKE",
      label: "Tiền sử đột quỵ não",
      suggestedFields: [
        { key: "type_year", label: "Thể & Thời điểm", placeholder: "VD: Nhồi máu não 2022" },
        { key: "sequelae", label: "Di chứng hiện tại", placeholder: "VD: Yếu nhẹ nửa người trái (mRS 2)" }
      ]
    }
  ],
  organSystems: [
    {
      system: "general",
      label: "Toàn trạng",
      findings: [
        { code: "good_general", label: "Bệnh tỉnh, tiếp xúc tốt, da niêm hồng, không phù, không xuất huyết dưới da, hạch ngoại vi không sờ chạm" },
        { code: "pale", label: "Da niêm nhợt (thiếu máu)" },
        { code: "jaundice", label: "Vàng da, vàng mắt" },
        { code: "general_edema", label: "Phù toàn thân / phù 2 chi dưới ấn lõm" },
        { code: "purpura", label: "Xuất huyết dưới da (chấm / mảng bầm)" },
        { code: "dehydration", label: "Dấu mất nước (môi khô, lưỡi dơ, véo da mất chậm)" },
        { code: "fever_sweat", label: "Sốt / vã mồ hôi / rét run" },
        { code: "cachexia", label: "Thể trạng gầy / suy kiệt" }
      ]
    },
    {
      system: "cardio",
      label: "Tim mạch",
      findings: [
        { code: "regular", label: "Tim đều, T1 T2 rõ, không âm thổi" },
        { code: "irregular", label: "Nhịp tim không đều / có ngoại tâm thu" },
        { code: "af_rhythm", label: "Loạn nhịp hoàn toàn" },
        { code: "murmur", label: "Có âm thổi ở tim" },
        { code: "edema", label: "Phù mềm ấn lõm 2 chi dưới, tĩnh mạch cổ nổi" }
      ]
    },
    {
      system: "resp",
      label: "Hô hấp",
      findings: [
        { code: "clear", label: "Phổi trong, rì rào phế nang êm dịu 2 phế trường" },
        { code: "crackles", label: "Ran ẩm / ran nổ đáy phổi" },
        { code: "wheeze", label: "Ran rít / ran ngáy lan tỏa" },
        { code: "reduced_breath", label: "Giảm thông khí / hội chứng 3 giảm đáy phổi" }
      ]
    },
    {
      system: "gi",
      label: "Tiêu hóa",
      findings: [
        { code: "soft", label: "Bụng mềm, không điểm đau khu trú, gan lách không sờ chạm" },
        { code: "tenderness", label: "Ấn đau khu trú vùng thượng vị / hạ sườn phải" },
        { code: "distension", label: "Bụng chướng, gõ đục vùng thấp (dịch báng)" },
        { code: "melena_exam", label: "Thăm trực tràng có phân đen" }
      ]
    },
    {
      system: "neuro",
      label: "Thần kinh",
      findings: [
        { code: "alert", label: "Tỉnh táo, tiếp xúc tốt (GCS 15đ), không dấu thần kinh khu trú" },
        { code: "delirium", label: "Lơ mơ / lú lẫn / kích thích" },
        { code: "focal_deficit", label: "Yếu liệt nửa người / nói khó" }
      ]
    },
    {
      system: "msk",
      label: "Cơ xương khớp",
      findings: [
        { code: "normal_msk", label: "Các khớp không sưng nóng đỏ đau, vận động trong giới hạn bình thường, sức cơ 5/5" },
        { code: "joint_pain", label: "Đau / hạn chế vận động khớp gối / khớp háng / cột sống thắt lưng" },
        { code: "joint_swelling", label: "Sưng nóng đỏ đau khớp (gợi ý viêm khớp cấp / Gout)" },
        { code: "muscle_weakness", label: "Giảm sức cơ / teo cơ người cao tuổi (Sarcopenia)" }
      ]
    }
  ],
  diagnosisRules: [
    {
      dxCode: "CKD_DX",
      label: "Bệnh thận mạn (CKD)",
      suggestedFields: [
        { key: "duration", label: "Thời gian", placeholder: "VD: 5 năm" },
        { key: "baseline_cr", label: "Creatinin nền", placeholder: "VD: 145 µmol/L" },
        { key: "stage", label: "Giai đoạn", placeholder: "VD: G3b / G4 / G5" },
        { key: "uacr", label: "uACR", placeholder: "VD: 350 mg/g" }
      ]
    },
    {
      dxCode: "HF_DECOMP",
      label: "Suy tim cấp mất bù",
      suggestedFields: [
        { key: "phenotype", label: "Thể lâm sàng / LVEF", placeholder: "VD: Ấm - Ướt, LVEF 38%" },
        { key: "nyha", label: "Phân độ NYHA", placeholder: "VD: NYHA III" },
        { key: "trigger", label: "Yếu tố thúc đẩy", placeholder: "VD: Rung nhĩ nhanh / Nhiễm trùng" }
      ]
    },
    {
      dxCode: "AF_RVR",
      label: "Rung nhĩ",
      suggestedFields: [
        { key: "type", label: "Thể & Đáp ứng thất", placeholder: "VD: Rung nhĩ mạn đáp ứng thất nhanh" },
        { key: "cha2ds2", label: "CHA2DS2-VA / HAS-BLED", placeholder: "VD: CHA2DS2-VA 4đ, HAS-BLED 2đ" }
      ]
    },
    {
      dxCode: "HTN_DX",
      label: "Tăng huyết áp",
      suggestedFields: [
        { key: "grade", label: "Độ / Phân tầng nguy cơ", placeholder: "VD: Độ 2 (ESC), nguy cơ rất cao" },
        { key: "duration", label: "Thời gian mắc", placeholder: "VD: 10 năm" }
      ]
    },
    {
      dxCode: "DM2_INPATIENT",
      label: "Đái tháo đường típ 2",
      suggestedFields: [
        { key: "duration", label: "Thời gian mắc", placeholder: "VD: 8 năm" },
        { key: "hba1c", label: "HbA1c", placeholder: "VD: 7.6%" },
        { key: "complications", label: "Biến chứng", placeholder: "VD: Bệnh thận ĐTĐ, thần kinh ngoại biên" }
      ]
    },
    {
      dxCode: "CAP_DX",
      label: "Viêm phổi cộng đồng",
      suggestedFields: [
        { key: "curb65", label: "Mức độ / CURB-65", placeholder: "VD: Mức độ trung bình (CURB-65: 2đ)" },
        { key: "location", label: "Vị trí tổn thương", placeholder: "VD: Thùy dưới phổi phải" }
      ]
    },
    {
      dxCode: "COPD_EXAC",
      label: "Đợt cấp COPD",
      suggestedFields: [
        { key: "severity", label: "Mức độ đợt cấp / GOLD", placeholder: "VD: Đợt cấp trung bình - GOLD E" },
        { key: "trigger", label: "Yếu tố khởi phát", placeholder: "VD: Bội nhiễm phế quản" }
      ]
    },
    {
      dxCode: "CIRRHOSIS_DX",
      label: "Xơ gan mất bù",
      suggestedFields: [
        { key: "etiology", label: "Nguyên nhân", placeholder: "VD: Viêm gan B / Rượu" },
        { key: "child_pugh", label: "Child-Pugh / MELD-Na", placeholder: "VD: Child-Pugh B (9đ), MELD-Na 16" },
        { key: "decompensation", label: "Biến chứng mất bù", placeholder: "VD: Cổ trướng mức độ vừa" }
      ]
    },
    {
      dxCode: "PANCREATITIS_DX",
      label: "Viêm tụy cấp",
      suggestedFields: [
        { key: "severity", label: "Mức độ nặng / BISAP", placeholder: "VD: Mức độ nhẹ–trung bình (BISAP 1đ)" },
        { key: "etiology", label: "Nguyên nhân", placeholder: "VD: Sỏi mật / Tăng Triglyceride / Rượu" }
      ]
    },
    {
      dxCode: "GIBLEED_DX",
      label: "Xuất huyết tiêu hóa",
      suggestedFields: [
        { key: "site_forrest", label: "Vị trí / Phân độ Forrest", placeholder: "VD: XHTH trên nghi loét dạ dày tá tràng" },
        { key: "gbs", label: "Điểm GBS / Mức độ", placeholder: "VD: GBS 8 điểm, mất máu mức độ vừa" }
      ]
    },
    {
      dxCode: "AKI_DX",
      label: "Tổn thương thận cấp (AKI)",
      suggestedFields: [
        { key: "kdigo_stage", label: "Giai đoạn KDIGO", placeholder: "VD: KDIGO Giai đoạn 2" },
        { key: "baseline_cr", label: "Creatinin nền", placeholder: "VD: 95 µmol/L" },
        { key: "cause", label: "Nguyên nhân gợi ý", placeholder: "VD: Trước thận do mất dịch / Lợi tiểu" }
      ]
    },
    {
      dxCode: "UTI_DX",
      label: "Nhiễm trùng đường tiết niệu",
      suggestedFields: [
        { key: "type", label: "Vị trí / Phân loại", placeholder: "VD: Viêm đài bể thận cấp / NTĐTN phức tạp" }
      ]
    }
  ],
  customSuggestions: {},
  clinicalTools: DEFAULT_CLINICAL_TOOLS,
  vasopressorPresets: [
    {
      id: "norepinephrine",
      name: "Noradrenalin (Norepinephrine)",
      unitType: "mcg_kg_min",
      defaultDrugMg: 4,
      defaultVolMl: 50,
      startDose: "0.05 – 0.1 mcg/kg/phút (hoặc 1–2 mcg/phút)",
      titrationStep: "Tăng 0.05–0.1 mcg/kg/phút mỗi 5–15 phút theo đích HATB ≥ 65 mmHg",
      maxDose: "Thường 0.5 – 1.0+ mcg/kg/phút"
    },
    {
      id: "adrenaline",
      name: "Adrenalin (Epinephrine)",
      unitType: "mcg_kg_min",
      defaultDrugMg: 4,
      defaultVolMl: 50,
      startDose: "0.02 – 0.1 mcg/kg/phút",
      titrationStep: "Tăng 0.02–0.05 mcg/kg/phút mỗi 5–10 phút theo huyết áp & tưới máu",
      maxDose: "Thường 0.5 – 1.0 mcg/kg/phút"
    },
    {
      id: "dopamine",
      name: "Dopamin",
      unitType: "mcg_kg_min",
      defaultDrugMg: 200,
      defaultVolMl: 50,
      startDose: "5 mcg/kg/phút",
      titrationStep: "Tăng 2–5 mcg/kg/phút mỗi 5–15 phút",
      maxDose: "20 mcg/kg/phút"
    },
    {
      id: "dobutamine",
      name: "Dobutamin",
      unitType: "mcg_kg_min",
      defaultDrugMg: 250,
      defaultVolMl: 50,
      startDose: "2 – 2.5 mcg/kg/phút",
      titrationStep: "Tăng 2–2.5 mcg/kg/phút mỗi 10–15 phút",
      maxDose: "20 mcg/kg/phút"
    },
    {
      id: "vasopressin",
      name: "Vasopressin",
      unitType: "units_min",
      defaultDrugMg: 20,
      defaultVolMl: 50,
      startDose: "0.01 – 0.03 đơn vị/phút",
      titrationStep: "Tăng tối đa 0.01 đơn vị/phút mỗi 10–15 phút",
      maxDose: "0.03 – 0.04 đơn vị/phút"
    },
    {
      id: "nitroglycerin",
      name: "Nitroglycerin (Glyceryl trinitrate)",
      unitType: "mcg_min",
      defaultDrugMg: 10,
      defaultVolMl: 50,
      startDose: "10 – 20 mcg/phút",
      titrationStep: "Tăng 5–10 mcg/phút mỗi 5–10 phút theo HATT",
      maxDose: "200 mcg/phút"
    },
    {
      id: "nicardipine",
      name: "Nicardipine",
      unitType: "mg_hr",
      defaultDrugMg: 25,
      defaultVolMl: 50,
      startDose: "3 – 5 mg/giờ",
      titrationStep: "Tăng 2.5 mg/giờ mỗi 5–15 phút",
      maxDose: "15 mg/giờ"
    }
  ]
};

const BASE_DRUG_SUGGESTIONS = [
  "Furosemide 40mg",
  "Furosemide 20mg/2ml",
  "Spironolactone 25mg",
  "Losartan 50mg",
  "Perindopril 5mg",
  "Bisoprolol 2.5mg",
  "Metformin 850mg",
  "Insulin Glargine",
  "Enoxaparin 40mg/0.4ml",
  "Apixaban 5mg",
  "Rivaroxaban 15mg",
  "Ceftriaxone 1g",
  "Levofloxacin 500mg",
  "Methylprednisolone 40mg",
  "Prednisolone 5mg",
  "Salbutamol / Ipratropium khí dung",
  "Omeprazole 40mg",
  "Octreotide 0.1mg",
  "Kali Clorid 10% (KCl)",
  "Paracetamol 500mg"
];

const DRUG_CLASS_RULES = [
  {
    rank: 10,
    group: "Kháng sinh",
    keywords: [
      "ceftriaxone", "cefotaxim", "ceftazidime", "cefepime", "cefuroxime", "cefixime", "cefazolin",
      "meropenem", "imipenem", "ertapenem", "piperacillin", "tazobactam", "amoxicillin", "augmentin",
      "ampicillin", "sulbactam", "levofloxacin", "ciprofloxacin", "moxifloxacin", "ofloxacin",
      "azithromycin", "clarithromycin", "erythromycin", "vancomycin", "linezolid", "teicoplanin",
      "metronidazole", "gentamicin", "amikacin", "doxycycline", "clindamycin", "colistin", "cotrimoxazol"
    ]
  },
  {
    rank: 20,
    group: "Kháng viêm",
    keywords: [
      "methylprednisolone", "prednisolone", "prednisone", "dexamethasone", "hydrocortisone",
      "solumedrol", "medrol", "meloxicam", "celecoxib", "etoricoxib", "diclofenac", "ibuprofen",
      "ketorolac", "piroxicam", "indomethacin", "naproxen"
    ]
  },
  {
    rank: 30,
    group: "Hướng thần",
    keywords: [
      "diazepam", "seduxen", "midazolam", "lorazepam", "alprazolam", "clonazepam", "bromazepam",
      "haloperidol", "risperidone", "olanzapine", "quetiapine", "sulpiride", "amitriptyline",
      "sertraline", "escitalopram", "fluoxetine", "paroxetine", "mirtazapine", "zolpidem"
    ]
  },
  {
    rank: 40,
    group: "Tim mạch",
    keywords: [
      "furosemide", "lasix", "spironolactone", "hydrochlorothiazide", "indapamide", "torsemide",
      "losartan", "valsartan", "telmisartan", "irbesartan", "candesartan", "perindopril", "enalapril",
      "ramipril", "lisinopril", "captopril", "sacubitril", "entresto", "amlodipine", "nifedipine",
      "nicardipine", "felodipine", "bisoprolol", "metoprolol", "carvedilol", "nebivolol", "propranolol",
      "digoxin", "amiodarone", "cordarone", "ivabradine", "enoxaparin", "lovenox", "heparin",
      "apixaban", "rivaroxaban", "dabigatran", "warfarin", "acenocoumarol", "aspirin", "clopidogrel",
      "ticagrelor", "atorvastatin", "rosuvastatin", "simvastatin", "nitroglycerin", "isosorbide",
      "trimetazidine", "noradrenalin", "adrenalin", "dopamin", "dobutamin", "vasopressin"
    ]
  },
  {
    rank: 50,
    group: "Nội tiết",
    keywords: [
      "insulin", "glargine", "lantus", "aspart", "novorapid", "lispro", "mixtard", "actrapid",
      "metformin", "glucophage", "gliclazide", "diamicron", "glimepiride", "sitagliptin",
      "vildagliptin", "linagliptin", "empagliflozin", "dapagliflozin", "levothyroxine",
      "thiamazole", "propylthiouracil", "ptu"
    ]
  },
  {
    rank: 60,
    group: "Thận - Điện giải",
    keywords: [
      "kali clorid", "kcl", "kaldyum", "panangin", "natri bicarbonat", "nahco3", "ketosteril",
      "sevelamer", "erythropoietin", "epoetin", "darbepoetin", "allopurinol", "febuxostat",
      "tamsulosin", "alfuzosin", "canxi", "calcitriol"
    ]
  },
  {
    rank: 70,
    group: "Thần kinh",
    keywords: [
      "piracetam", "citicoline", "cerebrolysin", "gabapentin", "pregabalin", "lyrica",
      "levetiracetam", "valproate", "depakine", "phenytoin", "carbamazepine", "betahistine",
      "cinnarizine", "flunarizine", "tanganil", "acetylleucin", "mecobalamin", "methylcobalamin"
    ]
  },
  {
    rank: 80,
    group: "Tiêu hóa",
    keywords: [
      "omeprazole", "esomeprazole", "nexium", "pantoprazole", "rabeprazole", "lansoprazole",
      "famotidine", "octreotide", "terlipressin", "domperidone", "metoclopramide", "ondansetron",
      "lactulose", "duphalac", "macrogol", "forlax", "smecta", "loperamide", "ursodeoxycholic",
      "ornithine", "hepa-merz", "phosphalugel", "gaviscon", "rebamipide", "drotaverine", "spasmaverine"
    ]
  }
];


/* ==========================================================================
   2. STATE, UNDO / REDO HISTORY STACK & CONFIRMATION MODAL ENGINE
   ========================================================================== */
