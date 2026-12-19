const STORAGE_KEY = "wardmate_db_v3";
const RULES_KEY = "wardmate_rules_v3";
const DOSE_HISTORY_KEY = "wardmate_dose_history_v1";
const FB_CONFIG_KEY = "wardmate_firebase_cfg_v1";
const firebaseConfig = {
  apiKey: "AIzaSyDB1YP-2SCfqrECZ7nMftzD45OETwIKCzE",
  authDomain: "kham-lam-sang.firebaseapp.com",
  projectId: "kham-lam-sang",
  storageBucket: "kham-lam-sang.firebasestorage.app",
  messagingSenderId: "852354210645",
  appId: "1:852354210645:web:c166cbebaac857434daddc"
};

const DEFAULT_FIREBASE_CONFIG = {
  ...firebaseConfig,
  projectNumber: firebaseConfig.messagingSenderId,
  wardId: "khoa-noi-1"
};

function sanitizeFirebaseApiKey(rawKey) {
  const k = String(rawKey || "").trim();
  if (!k || !k.startsWith("AIza")) return DEFAULT_FIREBASE_CONFIG.apiKey;
  return k;
}

function getFirebaseConfig() {
  const stored = JSON.parse(localStorage.getItem(FB_CONFIG_KEY) || "null");
  const cleanApiKey = sanitizeFirebaseApiKey(stored && stored.apiKey);
  const resolved = {
    ...DEFAULT_FIREBASE_CONFIG,
    ...(stored || {}),
    apiKey: cleanApiKey,
    authDomain: (stored && stored.authDomain) ? stored.authDomain : DEFAULT_FIREBASE_CONFIG.authDomain,
    projectId: (stored && stored.projectId) ? stored.projectId : DEFAULT_FIREBASE_CONFIG.projectId,
    storageBucket: (stored && stored.storageBucket) ? stored.storageBucket : DEFAULT_FIREBASE_CONFIG.storageBucket,
    messagingSenderId: (stored && stored.messagingSenderId) ? stored.messagingSenderId : DEFAULT_FIREBASE_CONFIG.messagingSenderId,
    projectNumber: (stored && stored.projectNumber) ? stored.projectNumber : DEFAULT_FIREBASE_CONFIG.projectNumber,
    appId: (stored && stored.appId) ? stored.appId : DEFAULT_FIREBASE_CONFIG.appId,
    wardId: (stored && stored.wardId) ? stored.wardId : DEFAULT_FIREBASE_CONFIG.wardId
  };
  if (stored && stored.apiKey !== cleanApiKey) {
    localStorage.setItem(FB_CONFIG_KEY, JSON.stringify(resolved));
  }
  return resolved;
}

let rulePack = JSON.parse(localStorage.getItem(RULES_KEY) || "null") || JSON.parse(JSON.stringify(DEFAULT_RULE_PACK));
if (!Array.isArray(rulePack.labCatalog) || !rulePack.labCatalog.length) {
  rulePack.labCatalog = JSON.parse(JSON.stringify(DEFAULT_LAB_CATALOG));
}
function normalizeLabGroupName(rawGroup, code = "", name = "") {
  const rawGrp = String(rawGroup || "").trim();
  const grpLower = rawGrp.toLowerCase();
  const codeUp = String(code || "").trim().toUpperCase();
  const nameLower = String(name || "").trim().toLowerCase();

  // 0. Siêu âm & Chẩn đoán hình ảnh ưu tiên trước để không bị từ khóa cơ quan (niệu, gan, màng phổi...) bắt nhầm
  if (
    grpLower.includes("siêu âm") || nameLower.includes("siêu âm") ||
    codeUp.startsWith("US_") || codeUp === "ECHO"
  ) {
    return "Siêu âm";
  }
  if (
    grpLower.includes("hình ảnh") || grpLower.includes("thăm dò") || grpLower.includes("cđha") ||
    ["ECG", "CXR", "CT_CHEST", "CT_ABD", "CT_BRAIN", "ENDO_GI"].includes(codeUp) ||
    codeUp.startsWith("CT_") || codeUp.startsWith("MRI_") || codeUp.startsWith("ENDO_") ||
    nameLower.includes("x-quang") || nameLower.includes("điện tâm đồ") || nameLower.includes("ct ") || nameLower.includes("ct-scan") || nameLower.includes("mri ") || nameLower.includes("nội soi")
  ) {
    return "Chẩn đoán hình ảnh & TDCN";
  }

  // 1. Dịch & Nước tiểu luôn ưu tiên trước để không bị lẫn vào Công thức máu
  if (grpLower.includes("dịch màng bụng") || grpLower.includes("dịch báng") || nameLower.includes("dịch màng bụng") || nameLower.includes("dịch báng") || nameLower.includes("ascit") || codeUp.startsWith("ASC_") || codeUp.startsWith("DMB_")) {
    return "Dịch màng bụng";
  }
  if (grpLower.includes("dịch màng phổi") || nameLower.includes("dịch màng phổi") || nameLower.includes("pleural") || codeUp.startsWith("DMP_") || codeUp.startsWith("PLEUR_")) {
    return "Dịch màng phổi";
  }
  if (grpLower.includes("dịch não tủy") || nameLower.includes("dịch não tủy") || nameLower.includes("csf") || codeUp.startsWith("DNT_") || codeUp.startsWith("CSF_")) {
    return "Dịch não tủy";
  }
  if (grpLower.includes("nước tiểu") || codeUp.startsWith("URINE_") || nameLower.includes("niệu") || nameLower.includes("nước tiểu")) {
    return "Nước tiểu";
  }
  if (grpLower.includes("dịch ") || grpLower.startsWith("dịch") || nameLower.includes("dịch khớp") || nameLower.includes("dịch dẫn lưu") || nameLower.includes("dịch chọc dò") || codeUp.startsWith("DICH_")) {
    return rawGrp || "Dịch sinh học";
  }

  if (
    grpLower === "huyết học" || grpLower === "công thức máu" ||
    /^(WBC|NEU|NEU_PCT|LYM|LYM_PCT|MONO|EOS|BASO|IG|NRBC|RBC|HGB|HCT|MCV|MCH|MCHC|RDW|PLT|MPV|PDW)\b/.test(codeUp) ||
    nameLower.includes("bạch cầu") || nameLower.includes("hemoglobin") || nameLower.includes("hematocrit") || nameLower.includes("tiểu cầu") || nameLower.includes("hồng cầu")
  ) {
    return "Công thức máu";
  }
  if (
    grpLower.includes("gan") || grpLower.includes("mật") || grpLower.includes("tụy") || grpLower.includes("tiêu hóa") ||
    ["AST", "ALT", "GGT", "BIL_T", "BIL_D", "BIL_I", "TBIL", "DBIL", "IBIL", "ALB", "NH3", "ALP", "TP_PROT", "TP", "AMYLASE", "LIPASE"].includes(codeUp) ||
    nameLower.includes("bilirubin") || nameLower.includes("albumin") || nameLower.includes("amoniac") || nameLower.includes("amylase") || nameLower.includes("lipase") || nameLower.includes("protein toàn phần")
  ) {
    return "Gan - Mật - Tụy";
  }
  if (
    grpLower.includes("hồi sức") || grpLower.includes("khí máu") ||
    ["PH", "PCO2", "PO2", "HCO3", "LACTATE", "BE", "SO2"].includes(codeUp)
  ) {
    return "Khí máu - Hồi sức";
  }
  if (grpLower.includes("tim mạch") || ["TROP_I", "TROP_T", "BNP", "PRO_BNP", "CK_MB", "NTPROBNP", "TROPONIN"].includes(codeUp)) {
    return "Tim mạch";
  }
  if (
    grpLower === "chuyển hóa" || grpLower.includes("sinh hóa") || grpLower.includes("điện giải")
  ) {
    return "Sinh hóa - Điện giải";
  }
  return rawGrp || "CLS khác";
}


const LAB_CODE_ALIASES = {
  GOT: "AST", GPT: "ALT",
  TBIL: "BIL_T", BIL_TP: "BIL_T",
  DBIL: "BIL_D", BIL_TT: "BIL_D",
  IBIL: "BIL_I", BIL_GT: "BIL_I",
  CREA: "CR", CREATININE: "CR",
  UREA: "URE",
  HB: "HGB",
  TP: "TP_PROT", PROTEIN_T: "TP_PROT", PROTEIN_TP: "TP_PROT",
  TROP_I: "TROPONIN", TROP_T: "TROPONIN",
  PRO_BNP: "NTPROBNP", BNP: "NTPROBNP",
  GLU_U: "URINE_GLU", PRO_U: "URINE_PRO", KET_U: "URINE_KET",
  NIT_U: "URINE_NIT", LEU_U: "URINE_LEU", BLD_U: "URINE_BLD", ERY_U: "URINE_BLD",
  URINE_ERY: "URINE_BLD", URINE_WBC: "URINE_LEU", URINE_RBC: "URINE_BLD"
};

function canonicalizeLabCode(code) {
  const up = String(code || "").trim().toUpperCase();
  return LAB_CODE_ALIASES[up] || up;
}

function normalizeLabDedupName(name) {
  return String(name || "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(mau|huyet thanh|dong mach|tinh mach|dinh luong|tong quat)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function deduplicateLabCatalog(preferredAvailSet = null) {
  rulePack.labCatalog = Array.isArray(rulePack.labCatalog) ? rulePack.labCatalog : [];
  const defaultCodes = new Set((typeof DEFAULT_LAB_CATALOG !== "undefined" ? DEFAULT_LAB_CATALOG : []).map(d => String(d.code || "").toUpperCase()));
  const byKey = new Map();
  const scoreItem = (c) => {
    const codeUp = String(c.code || "").toUpperCase();
    let sc = 0;
    if (preferredAvailSet && preferredAvailSet.has(c.code)) sc += 100;
    if (defaultCodes.has(codeUp)) sc += 20;
    if (c.low !== undefined || c.high !== undefined || c.ref) sc += 5;
    if (c.unit && c.unit !== "mô tả") sc += 2;
    return sc;
  };
  for (const raw of rulePack.labCatalog) {
    if (!raw || !raw.code) continue;
    const item = { ...raw };
    item.group = normalizeLabGroupName(item.group, item.code, item.name);
    const canonCode = canonicalizeLabCode(item.code);
    const baseName = normalizeLabDedupName(item.name || item.code);
    const nameKey = baseName ? `${item.group}::${baseName}` : `${item.group}::${canonCode}`;
    const codeKey = `CODE::${canonCode}`;

    const existing = byKey.get(codeKey) || byKey.get(nameKey);
    if (!existing) {
      byKey.set(codeKey, item);
      byKey.set(nameKey, item);
    } else if (scoreItem(item) > scoreItem(existing)) {
      const oldNameKey = `${existing.group}::${normalizeLabDedupName(existing.name || existing.code)}`;
      const oldCodeKey = `CODE::${canonicalizeLabCode(existing.code)}`;
      byKey.set(oldCodeKey, item);
      byKey.set(oldNameKey, item);
      byKey.set(codeKey, item);
      byKey.set(nameKey, item);
    }
  }
  const unique = [];
  const seenRefs = new Set();
  for (const v of byKey.values()) {
    if (!seenRefs.has(v)) {
      seenRefs.add(v);
      unique.push(v);
    }
  }
  rulePack.labCatalog = unique;
}

function ensureAllLabsInCatalog() {
  rulePack.labCatalog = Array.isArray(rulePack.labCatalog) ? rulePack.labCatalog : [];
  rulePack.labCatalog.forEach(c => {
    if (c) c.group = normalizeLabGroupName(c.group, c.code, c.name);
  });
  const existingCodes = new Set(rulePack.labCatalog.map(c => String(c.code || "").toUpperCase()));
  DEFAULT_LAB_CATALOG.forEach(def => {
    const codeUp = String(def.code || "").toUpperCase();
    if (codeUp && !existingCodes.has(codeUp)) {
      const copy = JSON.parse(JSON.stringify(def));
      copy.group = normalizeLabGroupName(copy.group, copy.code, copy.name);
      rulePack.labCatalog.push(copy);
      existingCodes.add(codeUp);
    }
  });
  deduplicateLabCatalog();
}
ensureAllLabsInCatalog();
if (!rulePack.vasopressorPresets || !rulePack.vasopressorPresets.length) {
  rulePack.vasopressorPresets = JSON.parse(JSON.stringify(DEFAULT_RULE_PACK.vasopressorPresets));
}
if (!Array.isArray(rulePack.chiefComplaints)) {
  rulePack.chiefComplaints = JSON.parse(JSON.stringify(DEFAULT_RULE_PACK.chiefComplaints));
}
if (!Array.isArray(rulePack.historyTagSchemas)) {
  rulePack.historyTagSchemas = JSON.parse(JSON.stringify(DEFAULT_RULE_PACK.historyTagSchemas));
}
if (!Array.isArray(rulePack.diagnosisRules)) {
  rulePack.diagnosisRules = JSON.parse(JSON.stringify(DEFAULT_RULE_PACK.diagnosisRules));
}
if (!Array.isArray(rulePack.organSystems)) {
  rulePack.organSystems = JSON.parse(JSON.stringify(DEFAULT_RULE_PACK.organSystems));
}
if (!rulePack.customSuggestions || typeof rulePack.customSuggestions !== "object") {
  rulePack.customSuggestions = {};
}
const DEFAULT_FUNCTIONAL_SUGGESTIONS = {
  func_appetite: [
    "Ăn uống được, không sặc, không buồn nôn",
    "Ăn giảm (~50% suất)",
    "Ăn kém, chán ăn",
    "Bị sặc / nghẹn khi ăn uống",
    "Buồn nôn / nôn ói"
  ],
  func_stool: [
    "Phân vàng đóng khuôn, có trung tiện",
    "Phân sệt",
    "Phân lỏng nhiều lần/ngày",
    "Đi cầu phân đen",
    "Táo bón",
    "Bí trung đại tiện"
  ],
  func_urine: [
    "Tiểu bình thường, nước tiểu vàng trong",
    "Tiểu ít (< 500 ml/24h)",
    "Tiểu gắt / buốt",
    "Tiểu đêm nhiều lần",
    "Đặt sonde tiểu"
  ],
  func_sleep: [
    "Ngủ được, tự đi lại sinh hoạt",
    "Khó ngủ / mất ngủ",
    "Phải kê cao đầu / ngồi ngủ",
    "Hạn chế vận động, cần hỗ trợ"
  ]
};
function ensureFunctionalSuggestionsInit() {
  rulePack.customSuggestions = rulePack.customSuggestions || {};
  Object.entries(DEFAULT_FUNCTIONAL_SUGGESTIONS).forEach(([k, defaults]) => {
    if (!Array.isArray(rulePack.customSuggestions[k]) || rulePack.customSuggestions[k].length === 0) {
      rulePack.customSuggestions[k] = [...defaults];
    }
  });
}
ensureFunctionalSuggestionsInit();

const DEFAULT_NEXT_LABS_SUGGESTIONS = [
  "Ion đồ (Na+, K+, Cl-)",
  "Ure, Creatinin, eGFR",
  "Công thức máu",
  "CRP / Procalcitonin",
  "NT-proBNP",
  "ECG 12 chuyển đạo",
  "X-quang ngực thẳng",
  "Siêu âm tim / Siêu âm bụng"
];
function ensureNextLabsSuggestionsInit() {
  rulePack.customSuggestions = rulePack.customSuggestions || {};
  if (!Array.isArray(rulePack.customSuggestions.rnd_next_labs) || rulePack.customSuggestions.rnd_next_labs.length === 0) {
    rulePack.customSuggestions.rnd_next_labs = [...DEFAULT_NEXT_LABS_SUGGESTIONS];
  }
}
ensureNextLabsSuggestionsInit();

// Merge default schemas & Musculoskeletal (msk) organ system if user had an older rulePack stored in localStorage
(function mergeDefaultSchemasIntoRulePack() {
  const defDxMap = new Map(DEFAULT_RULE_PACK.diagnosisRules.map(d => [d.label.toLowerCase(), d]));
  rulePack.diagnosisRules.forEach(d => {
    const def = defDxMap.get((d.label || "").toLowerCase());
    if (def && (!Array.isArray(d.suggestedFields) || d.suggestedFields.length === 0)) {
      d.suggestedFields = JSON.parse(JSON.stringify(def.suggestedFields || []));
    }
  });
  DEFAULT_RULE_PACK.diagnosisRules.forEach(def => {
    if (!rulePack.diagnosisRules.some(d => (d.label || "").toLowerCase() === def.label.toLowerCase())) {
      rulePack.diagnosisRules.push(JSON.parse(JSON.stringify(def)));
    }
  });

  const defHistMap = new Map(DEFAULT_RULE_PACK.historyTagSchemas.map(h => [h.label.toLowerCase(), h]));
  rulePack.historyTagSchemas.forEach(h => {
    const def = defHistMap.get((h.label || "").toLowerCase());
    if (def && (!Array.isArray(h.suggestedFields) || h.suggestedFields.length === 0)) {
      h.suggestedFields = JSON.parse(JSON.stringify(def.suggestedFields || []));
    }
  });
  DEFAULT_RULE_PACK.historyTagSchemas.forEach(def => {
    if (!rulePack.historyTagSchemas.some(h => (h.label || "").toLowerCase() === def.label.toLowerCase())) {
      rulePack.historyTagSchemas.push(JSON.parse(JSON.stringify(def)));
    }
  });

  // Ensure Toàn trạng (general) is first & Musculoskeletal (Cơ xương khớp) exists in organSystems
  DEFAULT_RULE_PACK.organSystems.forEach(defOrg => {
    if (!rulePack.organSystems.some(o => o.system === defOrg.system)) {
      if (defOrg.system === "general") {
        rulePack.organSystems.unshift(JSON.parse(JSON.stringify(defOrg)));
      } else {
        rulePack.organSystems.push(JSON.parse(JSON.stringify(defOrg)));
      }
    }
  });
})();

let doseHistoryMap = JSON.parse(localStorage.getItem(DOSE_HISTORY_KEY) || "null") || {
  "__all__": [
    "1 viên x 2 lần/ngày (sáng - chiều)",
    "1 viên/ngày (sáng)",
    "1 viên/ngày (tối)",
    "1 ống x 2 lần/ngày (TMC)",
    "1 lọ pha NaCl 0.9% 100ml TTM XXX giọt/phút",
    "1 tép khí dung x 3 lần/ngày"
  ],
  "furosemide 40mg": ["1 viên x 2 lần/ngày (8h - 14h)", "1 viên/ngày (8h sáng)", "1/2 viên/ngày (sáng)"],
  "furosemide 20mg/2ml": ["1 ống x 2 lần/ngày (TMC)", "2 ống TMC", "1 ống TMC"],
  "bisoprolol 2.5mg": ["1 viên/ngày (sáng)", "1/2 viên/ngày (sáng)"],
  "ceftriaxone 1g": ["1 lọ x 2 lần/ngày pha NaCl 0.9% 100ml TTM", "2 lọ/ngày pha NaCl 0.9% 100ml TTM"],
  "methylprednisolone 40mg": ["1 lọ x 2 lần/ngày (TMC)", "1 lọ/ngày (8h sáng TMC)"]
};

function recordDoseHistory(drugName, route, dose) {
  const cleanDose = (dose || "").trim();
  if (!cleanDose) return;
  const fullEntry = route ? `${cleanDose} (${route})` : cleanDose;
  const key = (drugName || "").trim().toLowerCase();

  doseHistoryMap["__all__"] = doseHistoryMap["__all__"] || [];
  doseHistoryMap["__all__"] = [cleanDose, ...doseHistoryMap["__all__"].filter(x => x !== cleanDose)].slice(0, 20);

  if (key) {
    doseHistoryMap[key] = doseHistoryMap[key] || [];
    doseHistoryMap[key] = [fullEntry, cleanDose, ...doseHistoryMap[key].filter(x => x !== fullEntry && x !== cleanDose)].slice(0, 12);
  }
  localStorage.setItem(DOSE_HISTORY_KEY, JSON.stringify(doseHistoryMap));
}

function normalizeChecklistItems(rawItems, fallbackFields = []) {
  const arr = (Array.isArray(rawItems) && rawItems.length) ? rawItems : (fallbackFields || []);
  return arr.map(it => {
    if (typeof it === "string") return { label: it, points: 1 };
    return { label: String(it.label || "").trim(), points: Number(it.points ?? 1) };
  }).filter(it => it.label);
}

function normalizeToolsPack() {
  const deletedSet = new Set([...(Array.isArray(rulePack.deletedToolIds) ? rulePack.deletedToolIds : []), "resp_psi_port_class", "resp_psi_port_calc"]);
  const map = new Map();
  DEFAULT_CLINICAL_TOOLS.forEach(t => {
    if (deletedSet.has(t.id)) return;
    const clone = JSON.parse(JSON.stringify(t));
    clone.checklistItems = normalizeChecklistItems(clone.checklistItems, clone.fields);
    map.set(clone.id, clone);
  });
  (rulePack.clinicalTools || []).forEach(t => {
    if (!t || !t.id || deletedSet.has(t.id)) return;
    const base = map.get(t.id) || {};
    const merged = {
      ...base,
      ...t,
      checklistItems: normalizeChecklistItems(t.checklistItems, base.checklistItems || t.fields || [])
    };
    if (t.id === "gi_child_pugh_score" && Array.isArray(base.childPughDomains)) {
      merged.childPughDomains = (Array.isArray(t.childPughDomains) && t.childPughDomains.length)
        ? t.childPughDomains
        : JSON.parse(JSON.stringify(base.childPughDomains));
      merged.maxScore = t.maxScore || base.maxScore || 15;
      merged.thresholdHigh = t.thresholdHigh ?? base.thresholdHigh ?? 7;
      merged.highText = t.highText || base.highText || merged.highText;
      merged.lowText = t.lowText || base.lowText || merged.lowText;
    }
    if (Array.isArray(base.domains) && !(Array.isArray(t.domains) && t.domains.length)) {
      merged.domains = JSON.parse(JSON.stringify(base.domains));
    }
    if (t.id === "resp_psi_port_score") {
      merged.type = "psi_port";
    }
    if (t.id === "vte_improve_bleed_score" && Array.isArray(base.domains)) {
      merged.type = "domain_select";
      merged.domains = JSON.parse(JSON.stringify(base.domains));
      merged.maxScore = base.maxScore || 28;
      merged.thresholdHigh = base.thresholdHigh ?? 7;
    }
    if (Array.isArray(base.stageOptions) && !(Array.isArray(t.stageOptions) && t.stageOptions.length)) {
      merged.stageOptions = JSON.parse(JSON.stringify(base.stageOptions));
    }
    map.set(t.id, merged);
  });
  rulePack.clinicalTools = Array.from(map.values()).sort((a, b) => {
    const ra = Number(a.priorityRank ?? 9999);
    const rb = Number(b.priorityRank ?? 9999);
    return ra - rb;
  });
}
normalizeToolsPack();

let db = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || createSeedDatabase();
const EXTRA_LAB_RANGES = {
  BIL_D: [0, 5],
  GGT: [0, 40],
  NH3: [16, 60],
  NEU_PCT: [45, 75],
  NEU_ABS: [1.8, 7.5],
  LYM_PCT: [20, 35],
  LYM_ABS: [0.8, 3.5],
  MONO_PCT: [4, 10],
  MONO_ABS: [0.16, 1.0],
  EOS_PCT: [1, 8],
  EOS_ABS: [0.01, 0.8],
  BASO_PCT: [0, 2],
  BASO_ABS: [0, 0.2],
  IG_PCT: [0.16, 0.61],
  NRBC_PCT: [0, 2.0],
  NRBC_ABS: [0, 2.0],
  HCT: [35, 50],
  MCV: [78, 100],
  MCH: [26.7, 30.7],
  MCHC: [320, 350],
  RDW: [12, 20],
  RBC: [3.8, 5.5],
  MPV: [7, 12],
  NA_URINE: [160, 250],
  K_URINE: [26, 123],
  CL_URINE: [200, 270],
  CA_URINE: [2.5, 7.5],
  URINE_SG: [1.01, 1.025],
  URINE_PH: [4.8, 7.5],
  URINE_PRO: [0, 0.1],
  URINE_LEU: [0, 10],
  URINE_URO: [0, 17]
};

function syncPatientLabsIntoCatalog(targetPatient = null) {
  rulePack.labCatalog = Array.isArray(rulePack.labCatalog) ? rulePack.labCatalog : [];
  const byCode = new Map(rulePack.labCatalog.map(c => [String(c.code || "").toUpperCase(), c]));
  const list = targetPatient ? [targetPatient] : (db.patients || []);
  let changed = false;
  list.forEach(p => {
    (p?.lab_results || []).forEach(r => {
      const codeUp = String(r.code || "").trim().toUpperCase();
      if (!codeUp) return;
      const normGroup = normalizeLabGroupName(r.group || "CLS khác", codeUp, r.name);
      if (byCode.has(codeUp)) {
        const cur = byCode.get(codeUp);
        if (cur && ((!cur.group || cur.group === "Tùy chỉnh" || cur.group === "Khác" || cur.group === "CLS khác") || (normGroup.startsWith("Dịch") || normGroup === "Nước tiểu")) && normGroup !== "CLS khác" && cur.group !== normGroup) {
          cur.group = normGroup;
          changed = true;
        }
        return;
      }
      const num = parseFloat(String(r.value || "").replace(",", "."));
      const isNum = r.unit !== "mô tả" && !isNaN(num);
      const extra = (typeof EXTRA_LAB_RANGES !== "undefined" && isNum) ? EXTRA_LAB_RANGES[codeUp] : null;
      const entry = {
        code: codeUp,
        name: r.name || codeUp,
        unit: r.unit || "",
        group: normGroup,
        isNumeric: isNum
      };
      if (r.low !== undefined && r.low !== null && r.low !== "") entry.low = Number(r.low);
      else if (extra) entry.low = extra[0];
      if (r.high !== undefined && r.high !== null && r.high !== "") entry.high = Number(r.high);
      else if (extra) entry.high = extra[1];
      if (r.ref) entry.ref = r.ref;
      rulePack.labCatalog.push(entry);
      byCode.set(codeUp, entry);
      changed = true;
    });
  });
  deduplicateLabCatalog();
  return changed;
}
try { syncPatientLabsIntoCatalog(); } catch (e) { console.warn('syncPatientLabsIntoCatalog init:', e); }

const CLS_CHART_PREF_KEY = "khamls_cls_chart_codes_v1";
const OVERVIEW_LAB_PREF_KEY = "khamls_overview_lab_codes_v1";

function getLocalDateStr(d = new Date()) {
  const dt = d instanceof Date ? d : new Date(d);
  const pad = n => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

function getLocalTimeStr(d = new Date()) {
  const dt = d instanceof Date ? d : new Date(d);
  const pad = n => String(n).padStart(2, "0");
  return `${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

function getLocalDateTimeStr(d = new Date()) {
  return `${getLocalDateStr(d)} ${getLocalTimeStr(d)}`;
}

function formatDateDDMM(isoDateStr, includeYear = true) {
  const s = String(isoDateStr || "").trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return s || "-";
  return includeYear ? `${m[3]}/${m[2]}/${m[1]}` : `${m[3]}/${m[2]}`;
}

function formatDateTimeDDMMYYYY(tsStr) {
  const s = String(tsStr || "").trim();
  if (!s) return "-";
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s]+(\d{2}:\d{2}(?::\d{2})?))?/);
  if (!m) return s;
  const d = `${m[3]}/${m[2]}/${m[1]}`;
  return m[4] ? `${d} ${m[4]}` : d;
}

function loadClsChartCodes() {
  try {
    const raw = localStorage.getItem(CLS_CHART_PREF_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return new Set(arr.filter(Boolean));
    }
  } catch {}
  return new Set(["CR", "EGFR", "K", "NA", "WBC", "HGB", "CRP"]);
}

function saveClsChartCodes(setOrArr) {
  try {
    const arr = Array.from(setOrArr || []);
    localStorage.setItem(CLS_CHART_PREF_KEY, JSON.stringify(arr));
  } catch {}
}

function loadOverviewLabCodes() {
  try {
    const raw = localStorage.getItem(OVERVIEW_LAB_PREF_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return new Set(arr.filter(Boolean));
    }
  } catch {}
  return new Set();
}

function saveOverviewLabCodes(setOrArr) {
  try {
    const arr = Array.from(setOrArr || []);
    localStorage.setItem(OVERVIEW_LAB_PREF_KEY, JSON.stringify(arr));
  } catch {}
}

var uiState = window.uiState = {
  wardTab: "active",
  wardFilter: "all",
  selectedPatientId: db.patients[0]?.id || null,
  activeSection: "overview",
  selectedBatchLabCodes: loadClsChartCodes(),
  selectedOverviewLabCodes: loadOverviewLabCodes(),
  medicalRecordMode: "view",
  activeToolSubTab: "checklist",
  toolSearchQuery: "",
  activePumpPresetId: "norepinephrine",
  lastPumpCalcText: "",
  repoSubTab: "diagnoses",
  repoSearchQuery: "",
  medicalRecordEditSection: null,
  activeIntakeDxSchema: null,
  activeRoundDxSchema: null,
  activeHistorySchema: null
};

const DEFAULT_HISTORY_FIELDS = [
  { key: "duration", label: "Thời gian", placeholder: "VD: 5 năm / Phát hiện năm 2020" },
  { key: "prior_treatment", label: "Điều trị đã làm", placeholder: "VD: Thuốc duy trì, phẫu thuật, can thiệp..." }
];

const MAX_HISTORY = 35;
let undoStack = [];
let redoStack = [];

function getAppSnapshot() {
  return JSON.stringify({ db, rulePack });
}

function pushUndoSnapshot() {
  undoStack.push(getAppSnapshot());
  if (undoStack.length > MAX_HISTORY) undoStack.shift();
  redoStack = [];
  updateUndoRedoButtons();
}

function updateUndoRedoButtons() {
  const btnU = document.getElementById("btnUndo");
  const btnR = document.getElementById("btnRedo");
  if (btnU) {
    btnU.disabled = undoStack.length === 0;
    btnU.textContent = undoStack.length ? `↶ Undo (${undoStack.length})` : "↶ Undo";
  }
  if (btnR) {
    btnR.disabled = redoStack.length === 0;
    btnR.textContent = redoStack.length ? `↷ Redo (${redoStack.length})` : "↷ Redo";
  }
}

function performUndo() {
  if (undoStack.length === 0) return;
  redoStack.push(getAppSnapshot());
  const prev = JSON.parse(undoStack.pop());
  db = prev.db;
  rulePack = prev.rulePack;
  normalizeToolsPack();
  ensureFunctionalSuggestionsInit();
  ensureNextLabsSuggestionsInit();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  localStorage.setItem(RULES_KEY, JSON.stringify(rulePack));
  if (!db.patients.some(p => p.id === uiState.selectedPatientId)) {
    uiState.selectedPatientId = db.patients[0]?.id || null;
  }
  updateUndoRedoButtons();
  updateSyncIndicator();
  renderWardList();
  renderPatientWorkspace();
  enhanceAllInputsWithClearAndSuggest();
}

function performRedo() {
  if (redoStack.length === 0) return;
  undoStack.push(getAppSnapshot());
  const next = JSON.parse(redoStack.pop());
  db = next.db;
  rulePack = next.rulePack;
  normalizeToolsPack();
  ensureFunctionalSuggestionsInit();
  ensureNextLabsSuggestionsInit();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  localStorage.setItem(RULES_KEY, JSON.stringify(rulePack));
  if (!db.patients.some(p => p.id === uiState.selectedPatientId)) {
    uiState.selectedPatientId = db.patients[0]?.id || null;
  }
  updateUndoRedoButtons();
  updateSyncIndicator();
  renderWardList();
  renderPatientWorkspace();
  enhanceAllInputsWithClearAndSuggest();
}

function askConfirm(title, message, onConfirm, isDanger = false) {
  const backdrop = document.getElementById("confirmBackdrop");
  document.getElementById("confirmTitle").textContent = title;
  document.getElementById("confirmMessage").textContent = message;

  const btnOk = document.getElementById("btnConfirmOk");
  const btnCancel = document.getElementById("btnConfirmCancel");
  btnOk.className = isDanger ? "btn-sm btn-danger" : "btn-sm btn-primary";
  btnOk.textContent = isDanger ? "Xác nhận xóa / thay đổi" : "Xác nhận lưu";

  const cleanup = () => {
    backdrop.classList.remove("open");
    btnOk.onclick = null;
    btnCancel.onclick = null;
  };

  btnCancel.onclick = cleanup;
  btnOk.onclick = () => {
    cleanup();
    onConfirm();
  };

  backdrop.classList.add("open");
}

function createSeedDatabase() {
  const now = new Date().toISOString();
  return {
    meta: { schema_version: "4.2.0", last_synced_at: null },
    patients: [
      {
        id: "PT-001",
        code: "BN-01",
        display_name: "N.V.A",
        age: 72,
        sex: "Nam",
        room_bed: "P.402 - G.03",
        admission_date: "2026-11-28",
        status: "active",
        acuity_level: "high",
        allergies: ["Penicillin"],
        chief_complaints: [],
        custom_chief_complaint: "Khó thở tăng dần, phù 2 chân kèm tiểu ít",
        cc_7_attributes: {
          location: "Ngực / toàn thân",
          radiation: "Không lan",
          character: "Khó thở tăng dần, phải kê 2 gối khi nằm",
          onset: "Khởi phát từ từ 4 ngày trước nhập viện",
          duration: "Liên tục, nặng hơn về đêm trong 2 ngày gần đây",
          aggravatingRelieving: "Tăng khi nằm đầu thấp hoặc đi lại; đỡ khi ngồi dậy",
          associated: "Phù 2 cẳng chân, tiểu ít"
        },
        detailed_hpi: "Cách nhập viện 4 ngày, bệnh nhân bắt đầu thấy khó thở khi đi lại trong nhà, sau đó khó thở tăng dần, 2 đêm trước vào viện phải ngồi ngủ, kèm phù mềm 2 chi dưới và tiểu ít hơn bình thường (~600ml/ngày), không đau ngực, không sốt.",
        functional_baseline: {
          appetiteText: "Ăn giảm (~50% suất), không sặc, không buồn nôn/nôn",
          stoolText: "Phân đóng khuôn, lượng ít, có trung tiện",
          urineText: "Tiểu ít (~600ml/24h), vàng sậm",
          sleepText: "Khó ngủ, phải kê 2 gối cao đầu"
        },
        symptoms_7: [],
        history_tags: [],
        other_history_text: "- Tăng huyết áp phát hiện 10 năm\n- Đái tháo đường típ 2 (8 năm, HbA1c 7.6%, đang dùng Metformin 850mg x 2)\n- Bệnh thận mạn (Thời gian: 4 năm, Creatinin nền: 140 µmol/L, Giai đoạn: G3b, uACR: 280 mg/g)",
        prior_treatments_text: "Đã tiêm Furosemide 20mg x 1 ống TMC tại khoa Cấp cứu trước chuyển khoa.",
        organ_exams: {},
        organ_notes: {
          cardio: "Mỏm tim khoang liên sườn V đường trung đòn trái, loạn nhịp hoàn toàn ~88 ck/ph, phù mềm ấn lõm 2 cẳng chân.",
          resp: "Ran ẩm nhỏ hạt rải rác 2 đáy phổi, không co kéo cơ hô hấp phụ.",
          gi: "Bụng mềm, gan mấp mé bờ sườn 1cm, phản hồi gan - tĩnh mạch cổ (+).",
          neuro: "Tỉnh táo, GCS 15 điểm, không dấu thần kinh khu trú.",
          msk: "Các khớp không sưng nóng đỏ đau, vận động trong giới hạn bình thường."
        },
        diagnoses: [
          {
            dxCode: "HF_DECOMP",
            label: "Suy tim cấp mất bù — Thể sung huyết, yếu tố thúc đẩy rung nhĩ đáp ứng thất nhanh",
            description: ""
          },
          {
            dxCode: "CKD_DX",
            label: "Bệnh thận mạn (CKD) — Thời gian: 4 năm, Creatinin nền: 140 µmol/L, Giai đoạn: G3b, uACR: 280 mg/g",
            description: ""
          }
        ],
        vitals_history: [
          {
            timestamp: "2026-12-01 07:30",
            hr: 88, sbp: 124, dbp: 76, rr: 20, spo2: 96, temp: 36.7,
            weight: 61.5, fluidIn: 1100, fluidOut: 1850
          },
          {
            timestamp: "2026-11-30 07:30",
            hr: 96, sbp: 132, dbp: 80, rr: 22, spo2: 94, temp: 36.9,
            weight: 62.3, fluidIn: 1200, fluidOut: 1400
          }
        ],
        lab_results: [
          { id: "LAB-101", code: "K", name: "Kali máu (K+)", value: "5.1", unit: "mmol/L", date: "2026-12-01", time: "06:45" },
          { id: "LAB-102", code: "CR", name: "Creatinin máu", value: "148", unit: "µmol/L", date: "2026-12-01", time: "06:45" },
          { id: "LAB-103", code: "EGFR", name: "eGFR (CKD-EPI)", value: "39", unit: "ml/ph/1.73m²", date: "2026-12-01", time: "06:45" },
          { id: "LAB-104", code: "K", name: "Kali máu (K+)", value: "4.7", unit: "mmol/L", date: "2026-11-30", time: "" },
          { id: "LAB-109", code: "NTPROBNP", name: "NT-proBNP", value: "3200", unit: "pg/mL", date: "2026-11-29", time: "08:15" }
        ],
        problems: [
          {
            id: "PRB-1",
            title: "Suy tim cấp mất bù / Sung huyết phổi",
            status: "Đang xử trí",
            trend: "Đỡ",
            target: "Âm cân bằng dịch 500–800 ml/24h, giảm ran ẩm đáy phổi",
            note: "Đáp ứng lợi tiểu khá, tiểu 1850ml/24h"
          },
          {
            id: "PRB-3",
            title: "Tăng Kali máu nhẹ (K+ 5.1) / CKD G3b",
            status: "Theo dõi sát",
            trend: "Nặng hơn",
            target: "Đưa K+ về < 5.0 mmol/L, tránh thuốc giữ Kali",
            note: "Kali sáng nay nhích lên 5.1 mmol/L"
          }
        ],
        orders: [
          {
            id: "ORD-1",
            drugName: "Furosemide 40mg",
            route: "PO",
            regimen: "1 viên x 2 lần/ngày (8h - 14h)",
            note: "",
            status: "active"
          }
        ],
        assessments: [],
        round_state: {
          admissionSymptoms: ["Khó thở tăng dần", "Phù 2 chân", "Tiểu ít"],
          newSymptoms: [],
          functional: {
            appetiteText: "Ăn giảm (~50% suất), không sặc, không buồn nôn/nôn",
            stoolText: "Phân đóng khuôn, lượng ít, có trung tiện",
            urineText: "Tiểu khá hơn (~1850ml/24h), vàng trong",
            sleepText: "Ngủ được hơn, kê 1–2 gối"
          }
        },
        rounds: [
          {
            id: "RND-1",
            timestamp: "2026-12-01 08:00",
            problemUpdates: [
              { title: "Suy tim cấp mất bù / Sung huyết phổi", trend: "Đỡ", note: "Đỡ khó thở khi nằm, phổi còn ít ran ẩm 2 đáy" }
            ],
            admissionSymptomsSnapshot: ["Khó thở tăng dần", "Phù 2 chân", "Tiểu ít"],
            newSymptomsSnapshot: [],
            functionalSnapshot: {
              appetiteText: "Ăn giảm (~50% suất), không sặc, không buồn nôn/nôn",
              stoolText: "Phân đóng khuôn, lượng ít, có trung tiện",
              urineText: "Tiểu khá hơn (~1850ml/24h), vàng trong",
              sleepText: "Ngủ được hơn, kê 1–2 gối"
            },
            nextLabs: ["Ion đồ (Na+, K+)", "Creatinin / eGFR"],
            handover: "Theo dõi sát Kali máu chiều nay; đánh giá đáp ứng lợi tiểu."
          }
        ],
        handover_note: "Theo dõi sát K+ (5.1 mmol/L), cân bằng dịch âm 500-800ml/ngày.",
        archive_summary: null,
        sync_meta: { updated_at: now, version: 1, sync_status: "pending" }
      }
    ]
  };
}

const RT_SYNC_POLL_MS = 15000;
const DELETED_PATIENTS_KEY = "wardmate_deleted_patients_v1";
let autoSyncTimer = null;
let rtSyncIntervalId = null;
let rtSyncInFlight = false;
var rtLastStreamStatus = window.rtLastStreamStatus || "idle"; // "live" | "polling" | "offline" | "auth_needed" | "error"
let rtLastErrorMsg = "";
let rtEventSource = null;
let rtEventSourceUrl = "";

function getDeletedPatientsMap() {
  try {
    return JSON.parse(localStorage.getItem(DELETED_PATIENTS_KEY) || "{}") || {};
  } catch (e) {
    return {};
  }
}

function recordDeletedPatientTombstone(patientId) {
  if (!patientId) return;
  const map = getDeletedPatientsMap();
  map[patientId] = { deletedAt: new Date().toISOString(), ts: Date.now() };
  localStorage.setItem(DELETED_PATIENTS_KEY, JSON.stringify(map));
}

function clearDeletedPatientTombstone(patientId) {
  if (!patientId) return;
  const map = getDeletedPatientsMap();
  if (map[patientId]) {
    delete map[patientId];
    localStorage.setItem(DELETED_PATIENTS_KEY, JSON.stringify(map));
  }
}

async function deletePatientDocumentFromFirestore(patientId) {
  if (!patientId || !navigator.onLine) return false;
  try {
    const cfg = getFirebaseConfig();
    const headers = await getFirestoreAuthHeaders();
    const docPath = `wards/${encodeURIComponent(cfg.wardId)}/patients/${encodeURIComponent(patientId)}`;
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/${docPath}`;
    const res = await fetch(url, { method: "DELETE", headers });
    return res.ok || res.status === 404;
  } catch (e) {
    return false;
  }
}

function scheduleAutoSyncToFirebase(delayMs = 550) {
  if (!navigator.onLine) {
    window.rtLastStreamStatus = "offline";
    updateSyncIndicator();
    return;
  }
  clearTimeout(autoSyncTimer);
  autoSyncTimer = setTimeout(() => {
    syncAllPatientsToFirestore(true);
  }, delayMs);
}

function saveDb(markPatientId = null, options = {}) {
  const { syncSharedMeta = false, immediateSync = false } = options || {};
  if (markPatientId) {
    const pt = db.patients.find(p => p.id === markPatientId);
    if (pt) {
      pt.sync_meta = pt.sync_meta || {};
      pt.sync_meta.updated_at = new Date().toISOString();
      pt.sync_meta.version = (pt.sync_meta.version || 1) + 1;
      pt.sync_meta.sync_status = "pending";
      pt.updatedAt = Date.now();
      clearDeletedPatientTombstone(pt.id);
    }
    scheduleAutoSyncToFirebase(immediateSync ? 120 : 550);
  } else if (syncSharedMeta) {
    db.meta = db.meta || {};
    db.meta.shared_updated_at = new Date().toISOString();
    scheduleAutoSyncToFirebase(immediateSync ? 120 : 750);
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    localStorage.setItem(RULES_KEY, JSON.stringify(rulePack));
    localStorage.setItem(DOSE_HISTORY_KEY, JSON.stringify(doseHistoryMap));
  } catch (e) {
    showToast("Bộ nhớ trình duyệt đầy! Hãy tải bản sao lưu JSON.", "error");
  }
  updateSyncIndicator();
  updateUndoRedoButtons();
}

function isUserCurrentlyTypingInForm() {
  const active = document.activeElement;
  if (!active) return false;
  if (activeAcMenuEl && activeAcMenuEl.classList.contains("open")) return true;
  const tag = active.tagName ? active.tagName.toLowerCase() : "";
  if (tag === "input" || tag === "textarea" || tag === "select") {
    return true;
  }
  return false;
}

function updateSyncIndicator() {
  try {
  const patientsList = (typeof db !== "undefined" && db && Array.isArray(db.patients)) ? db.patients : [];
  const pendingCount = patientsList.filter(p => p && p.sync_meta?.sync_status !== "synced").length;
  const dot = document.getElementById("syncDot");
  const label = document.getElementById("syncLabel");
  if (!dot || !label) return;
  const cfg = getFirebaseConfig();
  const sess = getFirebaseAuthSession();
  const isLoggedIn = Boolean(sess && sess.idToken);
  if (!navigator.onLine) {
    dot.classList.remove("synced");
    label.textContent = `Offline${pendingCount ? ` (${pendingCount})` : ""}`;
    label.title = "Mất kết nối mạng — dữ liệu đang lưu cục bộ";
  } else if (!isLoggedIn) {
    dot.classList.remove("synced");
    label.textContent = "Chưa đăng nhập";
    label.title = "Chưa đăng nhập Cloud — dữ liệu đang lưu cục bộ trên máy";
  } else if (window.rtLastStreamStatus === "error") {
    dot.classList.remove("synced");
    label.textContent = "Lỗi sync";
    label.title = "Đồng bộ Cloud gặp lỗi — bấm để kiểm tra hoặc đồng bộ lại";
  } else if (pendingCount === 0 && (window.rtLastStreamStatus === "live" || window.rtLastStreamStatus === "polling")) {
    dot.classList.add("synced");
    label.textContent = `2 chiều ✓`;
    label.title = `Đồng bộ 2 chiều thời gian thực đang hoạt động (${cfg.projectId} / ${cfg.wardId})`;
  } else if (pendingCount === 0) {
    dot.classList.add("synced");
    label.textContent = `Firebase ✓`;
    label.title = `Đã đồng bộ (${cfg.projectId})`;
  } else {
    dot.classList.remove("synced");
    label.textContent = `Đang sync (${pendingCount})`;
    label.title = `Còn ${pendingCount} hồ sơ chờ đẩy lên Firestore`;
  }
  } catch (e) { console.warn("[updateSyncIndicator]", e); }
}
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("DOMContentLoaded", () => { try { updateSyncIndicator(); } catch (_) {} });
}

/* ==========================================================================
   3. UNIVERSAL CLEAR (X) BUTTON & INLINE "+ LƯU GỢI Ý" BUTTON ON INPUTS
   ========================================================================== */
function enhanceAllInputsWithClearAndSuggest(root = document) {
  const fields = root.querySelectorAll('input[type="text"], input[type="number"], textarea');
  fields.forEach(el => {
    if (el.dataset.clearEnhanced === "1") return;
    if (el.closest(".clearable-field-wrap")) return;
    if (el.classList.contains("ti-pts")) return;

    const sugCtx = el.dataset.sugCtx || "";
    const isTextarea = el.tagName.toLowerCase() === "textarea";
    const inIntakeSec = !!el.closest("#sec-intake");
    const inRoundSec = !!el.closest("#sec-round");
    const showInlineSaveBtn = false;
    if (!isTextarea && !el.hasAttribute("enterkeyhint")) {
      el.setAttribute("enterkeyhint", "done");
    }

    if (isTextarea && el.dataset.doubleSpaceNewlineBound !== "1") {
      el.dataset.doubleSpaceNewlineBound = "1";
      let lastKeySpaceAt = 0;
      let lastInputSpaceAt = 0;
      let lastInputSpacePos = -1;

      el.addEventListener("keydown", (ev) => {
        if ((ev.key === " " || ev.code === "Space") && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
          const now = Date.now();
          const pos = el.selectionStart;
          if (
            now - lastKeySpaceAt <= 450 &&
            typeof pos === "number" &&
            pos === el.selectionEnd &&
            pos > 0 &&
            el.value[pos - 1] === " "
          ) {
            ev.preventDefault();
            const v = el.value;
            el.value = v.slice(0, pos - 1) + "\n" + v.slice(pos);
            el.setSelectionRange(pos, pos);
            lastKeySpaceAt = 0;
            lastInputSpaceAt = 0;
            el.dispatchEvent(new Event("input", { bubbles: true }));
            return;
          }
          lastKeySpaceAt = now;
        } else if (ev.key !== "Unidentified" && ev.key !== "Process") {
          lastKeySpaceAt = 0;
        }
      });

      el.addEventListener("input", (ev) => {
        if (ev.inputType && ev.inputType !== "insertText") {
          lastInputSpaceAt = 0;
          return;
        }
        const now = Date.now();
        const pos = el.selectionStart;
        const data = ev.data;
        if (data === " ") {
          if (
            lastInputSpaceAt > 0 &&
            now - lastInputSpaceAt <= 450 &&
            typeof pos === "number" &&
            pos >= 2 &&
            el.value.slice(pos - 2, pos) === "  "
          ) {
            const v = el.value;
            el.value = v.slice(0, pos - 2) + "\n" + v.slice(pos);
            el.setSelectionRange(pos - 1, pos - 1);
            lastInputSpaceAt = 0;
            lastInputSpacePos = -1;
            return;
          }
          lastInputSpaceAt = now;
          lastInputSpacePos = typeof pos === "number" ? pos : -1;
        } else if (data === ". ") {
          if (
            lastInputSpaceAt > 0 &&
            now - lastInputSpaceAt <= 450 &&
            typeof pos === "number" &&
            pos >= 2 &&
            lastInputSpacePos === pos - 1
          ) {
            const v = el.value;
            el.value = v.slice(0, pos - 2) + "\n" + v.slice(pos);
            el.setSelectionRange(pos - 1, pos - 1);
            lastInputSpaceAt = 0;
            lastInputSpacePos = -1;
          }
        } else {
          lastInputSpaceAt = 0;
          lastInputSpacePos = -1;
        }
      });
    }

    const wrap = document.createElement("div");
    wrap.className = "clearable-field-wrap" + (isTextarea ? " is-textarea" : "") + (showInlineSaveBtn ? " has-inline-save" : "");
    if (el.style.flex) {
      wrap.style.flex = el.style.flex;
      el.style.flex = "";
    }
    if (el.style.marginTop) {
      wrap.style.marginTop = el.style.marginTop;
      el.style.marginTop = "";
    }
    if (el.style.marginBottom) {
      wrap.style.marginBottom = el.style.marginBottom;
      el.style.marginBottom = "";
    }

    el.parentNode.insertBefore(wrap, el);
    wrap.appendChild(el);

    if (inIntakeSec && el.dataset.enterSaveBound !== "1") {
      el.dataset.enterSaveBound = "1";
      el.addEventListener("keydown", (ev) => {
        if ((ev.key === "Enter" || ev.keyCode === 13) && !ev.shiftKey) {
          if (el.id === "historyQuickDxInput" || el.id === "intakeSingleDxInput") return;
          if (el.id === "txtPriorTreatments") {
            setTimeout(() => {
              saveAllIntakeExamSilently(null, "");
              const pt = getCurrentPatient();
              if (pt && typeof renderMedicalRecordViewMode === "function") renderMedicalRecordViewMode(pt);
              showToast("Đã lưu điều trị");
            }, 0);
            return;
          }
          ev.preventDefault();
          ev.stopPropagation();
          if (el.id && el.id.startsWith("histSchemaField_")) {
            confirmHistorySchemaEntry();
            return;
          }
          if (el.id && el.id.startsWith("intakeDxField_")) {
            hideMobileKeyboard(el);
            return;
          }
          if (el.id === "txtQuickPriorTxPick") {
            commitIntakePriorTxQuickEntry();
          } else if (el.id && el.id.startsWith("organQuick_")) {
            commitIntakeOrganQuickEntry(el.id.replace("organQuick_", ""));
          } else if (el.id && el.id.startsWith("organNote_")) {
            saveSingleIntakeOrganNote(el.id.replace("organNote_", ""));
            hideMobileKeyboard(el);
          } else if (el.id && el.id.startsWith("func")) {
            const inferredCtx = sugCtx || ({
              funcAppetiteInput: "func_appetite",
              funcStoolInput: "func_stool",
              funcUrineInput: "func_urine",
              funcSleepInput: "func_sleep"
            }[el.id] || "");
            saveSingleIntakeFunctionalField(el, inferredCtx);
          } else {
            saveAllIntakeExamSilently(el, sugCtx);
          }
        }
      });
    }

    if (inRoundSec && el.dataset.enterSaveBound !== "1") {
      el.dataset.enterSaveBound = "1";
      el.addEventListener("keydown", (ev) => {
        if ((ev.key === "Enter" || ev.keyCode === 13) && !ev.shiftKey) {
          if (el.id === "rndAdmSymInput" || el.id === "rndAdmSymDetailInput" || el.id === "roundSingleDxInput") return;
          ev.preventDefault();
          ev.stopPropagation();
          if (el.id && el.id.startsWith("roundDxField_")) {
            hideMobileKeyboard(el);
            return;
          }
          saveRoundInlineFieldOnEnter(el, sugCtx);
        }
      });
    }

    if (!inIntakeSec && !inRoundSec && !isTextarea && el.dataset.enterBlurBound !== "1") {
      const hasInlineKeydown = el.hasAttribute("onkeydown");
      if (!hasInlineKeydown) {
        el.dataset.enterBlurBound = "1";
        el.addEventListener("keydown", (ev) => {
          if ((ev.key === "Enter" || ev.keyCode === 13) && !ev.shiftKey) {
            ev.preventDefault();
            ev.stopPropagation();
            hideMobileKeyboard(el);
          }
        });
      }
    }

    const ctrls = document.createElement("div");
    ctrls.className = "field-inline-controls";

    if (showInlineSaveBtn) {
      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "field-save-sug-btn";
      saveBtn.textContent = "Lưu";
      saveBtn.title = "Lưu vào bệnh án hiện tại và làm gợi ý cho các lần sau";
      saveBtn.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        saveFreeInputToRecordAndSuggestions(el, sugCtx);
      });
      ctrls.appendChild(saveBtn);
    }

    const clrBtn = document.createElement("button");
    clrBtn.type = "button";
    clrBtn.className = "field-clear-btn";
    clrBtn.textContent = "✕";
    clrBtn.title = "Xóa nhanh nội dung ô này";
    clrBtn.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      el.value = "";
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.focus();
    });
    ctrls.appendChild(clrBtn);

    wrap.appendChild(ctrls);
    el.dataset.clearEnhanced = "1";
  });
}

function addCustomSuggestionToRulePack(sugCtx, rawVal) {
  const val = (rawVal || "").trim();
  if (!val) return;
  rulePack.customSuggestions = rulePack.customSuggestions || {};

  if (sugCtx === "cc") {
    rulePack.chiefComplaints = rulePack.chiefComplaints || [];
    if (!rulePack.chiefComplaints.some(c => (c.label || "").toLowerCase() === val.toLowerCase())) {
      rulePack.chiefComplaints.unshift({ code: "CC_" + Date.now(), label: val });
    }
  } else if (sugCtx === "history_schema") {
    rulePack.historyTagSchemas = rulePack.historyTagSchemas || [];
    if (!rulePack.historyTagSchemas.some(h => (h.label || "").toLowerCase() === val.toLowerCase())) {
      rulePack.historyTagSchemas.unshift({ tagId: "HIST_" + Date.now(), label: val, suggestedFields: JSON.parse(JSON.stringify(DEFAULT_HISTORY_FIELDS)) });
    }
  } else if (sugCtx === "dx_intake" || sugCtx === "dx_round") {
    rulePack.diagnosisRules = rulePack.diagnosisRules || [];
    if (!rulePack.diagnosisRules.some(d => (d.label || "").toLowerCase() === val.toLowerCase())) {
      rulePack.diagnosisRules.unshift({ dxCode: "DX_" + Date.now(), label: val, suggestedFields: [] });
    }
  } else if (sugCtx.startsWith("organ_intake_") || sugCtx.startsWith("organ_round_")) {
    const sysCode = sugCtx.replace("organ_intake_", "").replace("organ_round_", "");
    const org = (rulePack.organSystems || []).find(o => o.system === sysCode);
    if (org) {
      org.findings = org.findings || [];
      if (!org.findings.some(f => (f.label || "").toLowerCase() === val.toLowerCase())) {
        org.findings.unshift({ code: "F_" + Date.now(), label: val });
      }
    }
  } else if (sugCtx === "rx_drug") {
    rulePack.customDrugCatalog = rulePack.customDrugCatalog || [];
    if (!rulePack.customDrugCatalog.some(d => String(d.name || d).toLowerCase() === val.toLowerCase())) {
      rulePack.customDrugCatalog.unshift(val);
    }
  } else if (sugCtx === "rx_dose") {
    const drugName = (document.getElementById("rxDrugName")?.value || "").trim();
    const route = (document.getElementById("rxRoute")?.value || "").trim();
    recordDoseHistory(drugName, route, val);
  } else {
    const arr = rulePack.customSuggestions[sugCtx] || [];
    rulePack.customSuggestions[sugCtx] = [val, ...arr.filter(x => x.toLowerCase() !== val.toLowerCase())].slice(0, 30);
  }
  try {
    localStorage.setItem(RULES_KEY, JSON.stringify(rulePack));
  } catch (e) {}
}

function saveFreeInputToRecordAndSuggestions(el, sugCtx) {
  const val = (el?.value || "").trim();
  if (!val) {
    el?.focus();
    return;
  }

  const pt = getCurrentPatient();
  pushUndoSnapshot();
  addCustomSuggestionToRulePack(sugCtx, val);

  // Also apply & save immediately to the current patient's medical record
  if (pt) {
    if (sugCtx === "cc" && el.id === "txtCustomChiefComplaint") {
      pt.custom_chief_complaint = val;
    } else if (sugCtx.startsWith("attr_")) {
      pt.cc_7_attributes = pt.cc_7_attributes || {};
      const mapAttr = {
        attr_loc: "location", attr_rad: "radiation", attr_char: "character",
        attr_onset: "onset", attr_dur: "duration", attr_agg: "aggravatingRelieving", attr_assoc: "associated"
      };
      if (mapAttr[sugCtx]) pt.cc_7_attributes[mapAttr[sugCtx]] = val;
    } else if (sugCtx.startsWith("func_")) {
      const rs = ensureRoundState(pt);
      rs.functional = rs.functional || {};
      if (el.closest("#sec-round")) {
        if (sugCtx === "func_appetite") rs.functional.appetiteText = val;
        if (sugCtx === "func_stool") rs.functional.stoolText = val;
        if (sugCtx === "func_urine") rs.functional.urineText = val;
        if (sugCtx === "func_sleep") rs.functional.sleepText = val;
      } else {
        const fb = ensureFunctionalFields(pt);
        if (sugCtx === "func_appetite") fb.appetiteText = val;
        if (sugCtx === "func_stool") fb.stoolText = val;
        if (sugCtx === "func_urine") fb.urineText = val;
        if (sugCtx === "func_sleep") fb.sleepText = val;
      }
    } else if (sugCtx === "history_schema") {
      const ta = document.getElementById("txtOtherHistory");
      const line = `- ${val}`;
      if (ta) {
        const cur = (ta.value || "").trim();
        ta.value = cur ? `${cur}\n${line}` : line;
        pt.other_history_text = ta.value.trim();
      }
      el.value = "";
    } else if (sugCtx === "prior_tx") {
      const ta = document.getElementById("txtPriorTreatments");
      if (ta) {
        const cur = (ta.value || "").trim();
        ta.value = cur ? `${cur}; ${val}` : val;
        pt.prior_treatments_text = ta.value.trim();
      }
      el.value = "";
    } else if (sugCtx.startsWith("organ_intake_")) {
      const sysCode = sugCtx.replace("organ_intake_", "");
      const ta = document.getElementById(`organNote_${sysCode}`);
      if (ta) {
        const cur = (ta.value || "").trim();
        ta.value = cur ? `${cur}\n${val}` : val;
        pt.organ_notes = pt.organ_notes || {};
        pt.organ_notes[sysCode] = ta.value.trim();
      }
      el.value = "";
    } else if (sugCtx.startsWith("organ_round_")) {
      const sysCode = sugCtx.replace("organ_round_", "");
      const ta = document.getElementById(`rndOrganNote_${sysCode}`);
      const rs = ensureRoundState(pt);
      rs.organDetails = rs.organDetails || {};
      if (ta) {
        const cur = (ta.value || "").trim();
        ta.value = cur ? `${cur}\n${val}` : val;
        rs.organDetails[sysCode] = ta.value.trim();
      }
      el.value = "";
    } else if (sugCtx === "dx_intake") {
      saveDb(pt.id);
      closeAllFocusAc();
      addIntakeSingleDiagnosis();
      return;
    } else if (sugCtx === "dx_round") {
      saveDb(pt.id);
      closeAllFocusAc();
      addRoundSingleDiagnosis();
      return;
    } else if (sugCtx === "rnd_symptom") {
      const targetType = el.id === "rndNewSymInput" ? "new" : "admission";
      saveDb(pt.id);
      closeAllFocusAc();
      addRoundSymptomItem(targetType);
      return;
    } else if (sugCtx === "rx_drug" || sugCtx === "rx_route" || sugCtx === "rx_dose") {
      saveDb(pt.id);
      closeAllFocusAc();
      return;
    }
    saveDb(pt.id);
  } else {
    saveDb();
  }

  closeAllFocusAc();
  if (uiState.activeSection === "intake" && pt) renderMedicalRecordViewMode(pt);
}

/* ==========================================================================
   4. FOCUS-TRIGGERED SUGGESTION POPOVER ENGINE
   ========================================================================== */
let activeAcMenuEl = null;
let activeAcInputId = null;

function closeAllFocusAc() {
  if (activeAcMenuEl) {
    activeAcMenuEl.classList.remove("open");
    activeAcMenuEl = null;
    activeAcInputId = null;
  }
}

function hideMobileKeyboard(el) {
  closeAllFocusAc();
  const blurActive = () => {
    if (el && typeof el.blur === "function") {
      try { el.blur(); } catch (e) {}
    }
    if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === "function") {
      try { document.activeElement.blur(); } catch (e) {}
    }
  };
  blurActive();
  setTimeout(blurActive, 20);
}

document.addEventListener("pointerdown", (e) => {
  if (!activeAcMenuEl) return;
  if (activeAcMenuEl.contains(e.target)) return;
  const wrap = activeAcMenuEl.closest(".ac-wrap");
  if (wrap && !wrap.contains(e.target)) {
    closeAllFocusAc();
  }
});

function mergeCustomSuggestions(contextType, baseList, mode = "append_comma", targetTa = "") {
  const customArr = (rulePack.customSuggestions && Array.isArray(rulePack.customSuggestions[contextType]))
    ? rulePack.customSuggestions[contextType]
    : [];
  if (!customArr.length) return baseList;
  const existingSet = new Set(baseList.map(x => (x.label || "").toLowerCase()));
  const extras = customArr
    .filter(lbl => !existingSet.has(lbl.toLowerCase()))
    .map(lbl => ({ label: lbl, badge: "Đã lưu", mode, targetTa }));
  return [...extras, ...baseList];
}

function getSuggestionItemsForContext(contextType, filterText) {
  const q = (filterText || "").toLowerCase().trim();
  let list = [];

  if (contextType === "cc") {
    list = (rulePack.chiefComplaints || []).map(c => ({
      label: c.label,
      mode: "append_comma"
    }));
  } else if (["attr_loc", "attr_rad", "attr_char", "attr_onset", "attr_dur", "attr_agg", "attr_assoc"].includes(contextType)) {
    ensureAttrSuggestionsInit();
    const arr = (rulePack.customSuggestions && Array.isArray(rulePack.customSuggestions[contextType]))
      ? rulePack.customSuggestions[contextType]
      : (DEFAULT_ATTR_SUGGESTIONS[contextType] || []);
    list = arr.map(s => ({ label: s, mode: "append_comma" }));
  } else if (["func_appetite", "func_stool", "func_urine", "func_sleep"].includes(contextType)) {
    const arr = (rulePack.customSuggestions && Array.isArray(rulePack.customSuggestions[contextType]))
      ? rulePack.customSuggestions[contextType]
      : (DEFAULT_FUNCTIONAL_SUGGESTIONS[contextType] || []);
    list = arr.map(s => ({ label: s, mode: "replace" }));
  } else if (contextType === "prior_tx") {
    list = ["Đã xử trí tại khoa Cấp cứu trước chuyển khoa", "Đang dùng thuốc hạ áp / ĐTĐ ngoại trú hằng ngày", "Đã dùng lợi tiểu tĩnh mạch trước nhập khoa", "Đã truyền dịch / kháng sinh liều đầu", "Chưa điều trị gì trước nhập viện"].map(s => ({ label: s, mode: "append_textarea_dot", targetTa: "txtPriorTreatments" }));
  } else if (contextType === "history_schema") {
    list = (rulePack.historyTagSchemas || []).map(h => ({
      label: h.label,
      badge: (h.suggestedFields && h.suggestedFields.length) ? `${h.suggestedFields.length} trường nhập` : "",
      mode: "select_history_schema",
      schemaItem: h
    }));
  } else if (contextType === "dx_intake" || contextType === "dx_round") {
    list = (rulePack.diagnosisRules || []).map(d => ({
      label: d.label,
      badge: (d.suggestedFields && d.suggestedFields.length) ? `${d.suggestedFields.length} trường nhập` : "",
      mode: contextType === "dx_intake" ? "select_dx_intake" : "select_dx_round",
      schemaItem: d
    }));
  } else if (contextType.startsWith("organ_intake_")) {
    const sysCode = contextType.replace("organ_intake_", "");
    const org = (rulePack.organSystems || []).find(o => o.system === sysCode);
    list = ((org && org.findings) || []).map(f => ({
      label: f.label,
      mode: "append_textarea_dot",
      targetTa: `organNote_${sysCode}`
    }));
  } else if (contextType.startsWith("organ_round_")) {
    const sysCode = contextType.replace("organ_round_", "");
    const org = (rulePack.organSystems || []).find(o => o.system === sysCode);
    list = ((org && org.findings) || []).map(f => ({
      label: f.label,
      mode: "append_textarea_dot",
      targetTa: `rndOrganNote_${sysCode}`
    }));
  } else if (contextType === "rnd_symptom") {
    const ccBase = (rulePack.chiefComplaints || []).map(c => ({ label: c.label, mode: "replace" }));
    const progressBase = [
      "Giảm khó thở, nằm đầu bằng dễ chịu hơn",
      "Hết đau ngực, không hồi hộp",
      "Giảm đau bụng, bụng mềm",
      "Hết sốt, tỉnh táo tiếp xúc tốt",
      "Còn mệt nhẹ, ngủ được",
      "Khó thở tăng hơn / còn phù chân",
      "Sốt mới xuất hiện",
      "Ho đàm tăng / khó thở mới xuất hiện"
    ].map(s => ({ label: s, mode: "replace" }));
    list = [...progressBase, ...ccBase];
  } else if (contextType === "rnd_next_labs") {
    ensureNextLabsSuggestionsInit();
    const arr = (rulePack.customSuggestions && Array.isArray(rulePack.customSuggestions.rnd_next_labs))
      ? rulePack.customSuggestions.rnd_next_labs
      : DEFAULT_NEXT_LABS_SUGGESTIONS;
    list = arr.map(s => ({ label: s, mode: "append_comma" }));
  } else if (contextType === "rx_drug") {
    const extraDrugs = (rulePack.customDrugCatalog || [])
      .map(d => typeof d === "string" ? d : (d.name || d.drugName || ""))
      .filter(Boolean);
    const hiddenSet = new Set((rulePack.hiddenBaseDrugs || []).map(x => String(x).toLowerCase()));
    const visibleBase = BASE_DRUG_SUGGESTIONS.filter(d => !hiddenSet.has(String(d).toLowerCase()));
    const historyDrugs = Object.keys(doseHistoryMap || {})
      .filter(k => k !== "__all__" && !hiddenSet.has(String(k).toLowerCase()))
      .map(k => k.charAt(0).toUpperCase() + k.slice(1));
    const allDrugs = Array.from(new Set([...extraDrugs, ...visibleBase, ...historyDrugs]));
    list = allDrugs.map(d => ({ label: d, mode: "replace_drug" }));
  } else if (contextType === "rx_route") {
    list = [
      { label: "PO", badge: "Uống", mode: "replace" },
      { label: "IV", badge: "Tĩnh mạch", mode: "replace" },
      { label: "IV chậm", badge: "TMC", mode: "replace" },
      { label: "TTM", badge: "Truyền TM", mode: "replace" },
      { label: "SC", badge: "Tiêm dưới da", mode: "replace" },
      { label: "IM", badge: "Tiêm bắp", mode: "replace" },
      { label: "Khí dung", badge: "KD", mode: "replace" },
      { label: "Đặt / Bôi", badge: "Tại chỗ", mode: "replace" }
    ];
  } else if (contextType === "rx_dose") {
    const drugName = (document.getElementById("rxDrugName")?.value || "").trim().toLowerCase();
    const drugSpecific = drugName && doseHistoryMap[drugName] ? doseHistoryMap[drugName] : [];
    const partialMatches = drugName
      ? Object.entries(doseHistoryMap)
          .filter(([k]) => k !== "__all__" && k !== drugName && (k.includes(drugName) || drugName.includes(k)))
          .flatMap(([, arr]) => arr)
      : [];
    const general = doseHistoryMap["__all__"] || [];
    const merged = Array.from(new Set([...drugSpecific, ...partialMatches, ...general]));
    list = merged.map((d, i) => ({
      label: d,
      badge: i < drugSpecific.length ? "Lần trước" : "",
      mode: "replace"
    }));
  }

  if (!["cc", "history_schema", "dx_intake", "dx_round", "rx_drug", "rx_dose", "rnd_next_labs", "func_appetite", "func_stool", "func_urine", "func_sleep",
        "attr_loc", "attr_rad", "attr_char", "attr_onset", "attr_dur", "attr_agg", "attr_assoc"].includes(contextType)
      && !contextType.startsWith("organ_")) {
    const defaultMode = contextType === "prior_tx" ? "append_textarea_dot" : (contextType === "rnd_symptom" ? "replace" : "append_comma");
    const targetTa = contextType === "prior_tx" ? "txtPriorTreatments" : "";
    list = mergeCustomSuggestions(contextType, list, defaultMode, targetTa);
  }

  if (!q) return list;
  const searchToken = q.includes(",") ? q.split(",").pop().trim() : q;
  if (!searchToken) return list;
  const filtered = list.filter(it => (it.label || "").toLowerCase().includes(searchToken));
  return filtered.length ? filtered : list;
}
function openFocusAc(inputId, contextType) {
  const inp = document.getElementById(inputId);
  if (!inp) return;
  const wrap = inp.closest(".ac-wrap");
  if (!wrap) return;

  if (activeAcMenuEl && activeAcInputId !== inputId) {
    closeAllFocusAc();
  }

  let menu = wrap.querySelector(".ac-menu");
  if (!menu) {
    menu = document.createElement("div");
    menu.className = "ac-menu";
    wrap.appendChild(menu);
  }

  const items = getSuggestionItemsForContext(contextType, inp.value);
  if (!items.length) {
    closeAllFocusAc();
    return;
  }

  menu.innerHTML = `
    <div class="ac-header">
      <span>Gợi ý nhanh</span>
      <span style="cursor:pointer; padding:0 4px;" onpointerdown="event.preventDefault(); closeAllFocusAc();">✕</span>
    </div>
    <div class="ac-scroll-list">
      ${items.map((it, idx) => `
        <div class="ac-item" data-ac-idx="${idx}">
          <span style="flex:1;">${it.label}</span>
          ${it.badge ? `<span class="ac-badge">${it.badge}</span>` : ""}
        </div>
      `).join("")}
    </div>
  `;
  menu.onwheel = (ev) => {
    const sc = menu.querySelector(".ac-scroll-list") || menu;
    if (sc.scrollHeight > sc.clientHeight) {
      ev.stopPropagation();
    }
  };
  menu.ontouchmove = (ev) => {
    const sc = menu.querySelector(".ac-scroll-list") || menu;
    if (sc.scrollHeight > sc.clientHeight) {
      ev.stopPropagation();
    }
  };

  const scrollBox = menu.querySelector(".ac-scroll-list");
  let isMenuScrolling = false;
  let scrollResetTimer = null;
  if (scrollBox) {
    scrollBox.addEventListener("scroll", () => {
      isMenuScrolling = true;
      clearTimeout(scrollResetTimer);
      scrollResetTimer = setTimeout(() => { isMenuScrolling = false; }, 140);
    }, { passive: true });
  }

  menu.querySelectorAll(".ac-item").forEach(rowEl => {
    let startY = 0;
    let startX = 0;
    let movedFar = false;

    rowEl.addEventListener("pointerdown", (ev) => {
      ev.stopPropagation();
      startY = ev.clientY;
      startX = ev.clientX;
      movedFar = false;
    });

    rowEl.addEventListener("pointermove", (ev) => {
      if (Math.abs(ev.clientY - startY) > 7 || Math.abs(ev.clientX - startX) > 7) {
        movedFar = true;
      }
    }, { passive: true });

    rowEl.addEventListener("pointerup", (ev) => {
      ev.stopPropagation();
      if (movedFar || isMenuScrolling) return;
      ev.preventDefault();
      const idx = Number(rowEl.dataset.acIdx);
      const chosen = items[idx];
      if (!chosen) return;
      applyFocusAcChoice(inp, chosen);
    });
  });

  menu.classList.add("open");
  activeAcMenuEl = menu;
  activeAcInputId = inputId;
  positionActiveAcMenu();
  setTimeout(positionActiveAcMenu, 180);
  setTimeout(positionActiveAcMenu, 380);
}

function positionActiveAcMenu() {
  if (!activeAcMenuEl || !activeAcInputId) return;
  const inp = document.getElementById(activeAcInputId);
  if (!inp || !activeAcMenuEl.classList.contains("open")) return;

  const vv = window.visualViewport;
  const vpTop = vv ? vv.offsetTop : 0;
  const vpHeight = vv ? vv.height : (window.innerHeight || document.documentElement.clientHeight);
  const vpBottom = vpTop + vpHeight;

  const rect = inp.getBoundingClientRect();
  const topBarrier = Math.max(vpTop + 54, 54);
  const spaceBelow = vpBottom - rect.bottom - 10;
  const spaceAbove = rect.top - topBarrier - 10;

  const flipUp = spaceBelow < 185 && spaceAbove > spaceBelow;
  activeAcMenuEl.classList.toggle("ac-flip-up", flipUp);

  const availSpace = flipUp ? spaceAbove : spaceBelow;
  const listMaxH = Math.max(115, Math.min(220, Math.floor(availSpace - 36)));
  const scrollList = activeAcMenuEl.querySelector(".ac-scroll-list");
  if (scrollList) {
    scrollList.style.maxHeight = `${listMaxH}px`;
  }
}

let baseViewportWidth = typeof window !== "undefined" ? (window.innerWidth || 0) : 0;
let baseViewportHeight = typeof window !== "undefined" ? Math.max(window.innerHeight || 0, window.visualViewport?.height || 0) : 0;

function syncVisualViewportVars() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const vv = window.visualViewport;
  const w = window.innerWidth || 0;
  const h = vv ? vv.height : (window.innerHeight || document.documentElement?.clientHeight || 0);
  const top = vv ? vv.offsetTop : 0;
  if (Math.abs(w - baseViewportWidth) > 80) {
    baseViewportWidth = w;
    baseViewportHeight = Math.max(window.innerHeight || 0, h);
  } else if (h > baseViewportHeight) {
    baseViewportHeight = h;
  }
  if (h > 0 && document.documentElement?.style?.setProperty) {
    document.documentElement.style.setProperty("--vv-height", `${Math.round(h)}px`);
    document.documentElement.style.setProperty("--vv-offset-top", `${Math.round(top)}px`);
  }
  if (document.body?.classList) {
    const ae = document.activeElement;
    const isTextFocused = !!(ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.tagName === "SELECT"));
    const kbOpen = (baseViewportHeight - h > 120) || (isTextFocused && w < 900 && h < baseViewportHeight - 60);
    document.body.classList.toggle("kb-open", kbOpen);
  }
}

function ensureFocusedInputVisible(el) {
  if (!el || typeof window === "undefined" || (window.innerWidth || 1024) >= 900) return;
  if (el.closest && el.closest(".modal")) return;
  const topbar = document.querySelector ? document.querySelector(".topbar") : null;
  const topH = topbar ? (topbar.getBoundingClientRect().height || 64) : 64;
  const vv = window.visualViewport;
  const vpH = vv ? vv.height : (window.innerHeight || 700);
  const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
  if (!rect) return;
  if (rect.top < topH + 8 || rect.bottom > vpH - 16) {
    if (typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }
}

if (typeof window !== "undefined") {
  syncVisualViewportVars();
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", () => { syncVisualViewportVars(); positionActiveAcMenu(); }, { passive: true });
    window.visualViewport.addEventListener("scroll", () => { syncVisualViewportVars(); positionActiveAcMenu(); }, { passive: true });
  }
  window.addEventListener("resize", () => { syncVisualViewportVars(); positionActiveAcMenu(); }, { passive: true });
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("focusin", (e) => {
      const t = e.target;
      if (!t || (t.tagName !== "INPUT" && t.tagName !== "TEXTAREA")) return;
      syncVisualViewportVars();
      setTimeout(() => { syncVisualViewportVars(); ensureFocusedInputVisible(t); }, 220);
      setTimeout(() => { syncVisualViewportVars(); ensureFocusedInputVisible(t); }, 450);
    }, { passive: true });
    document.addEventListener("focusout", () => {
      setTimeout(syncVisualViewportVars, 120);
    }, { passive: true });
  }
}

function triggerAutoSaveAfterSuggestionPick(inp) {
  if (!inp) return;
  const inIntake = !!inp.closest("#sec-intake");
  const inRound = !!inp.closest("#sec-round");
  if (!inIntake && !inRound) return;

  const sugCtx = inp.dataset.sugCtx || "";
  if (inIntake) {
    if (inp.id && inp.id.startsWith("organQuick_")) {
      const sysCode = inp.id.replace("organQuick_", "");
      inp.value = ""; // already appended into organNote_${sysCode} by append_textarea_dot
      saveSingleIntakeOrganNote(sysCode);
    } else if (inp.id && inp.id.startsWith("func")) {
      saveSingleIntakeFunctionalField(inp, sugCtx);
    } else if (inp.id === "txtQuickPriorTxPick") {
      inp.value = "";
      saveAllIntakeExamSilently(null, "");
      const pt = getCurrentPatient();
      if (pt && typeof renderMedicalRecordViewMode === "function") renderMedicalRecordViewMode(pt);
      showToast("Đã thêm & lưu điều trị");
    } else {
      saveAllIntakeExamSilently(inp, sugCtx);
    }
  } else if (inRound) {
    if (inp.id && inp.id.startsWith("rndOrganQuick_")) {
      const sysCode = inp.id.replace("rndOrganQuick_", "");
      const pt = getCurrentPatient();
      const noteTa = document.getElementById(`rndOrganNote_${sysCode}`);
      if (pt && noteTa) {
        pushUndoSnapshot();
        const rs = ensureRoundState(pt);
        rs.organDetails = rs.organDetails || {};
        rs.organDetails[sysCode] = noteTa.value.trim();
        inp.value = "";
        saveDb(pt.id);
        const org = (rulePack.organSystems || []).find(o => o.system === sysCode);
        showToast(`Đã lưu khám ${org ? org.label : sysCode}`);
      }
    } else if (inp.id === "rndAdmSymInput" || inp.id === "rndNewSymInput") {
      addRoundSymptomItem(inp.id === "rndNewSymInput" ? "new" : "admission");
      showToast("Đã lưu triệu chứng đi buồng");
    } else {
      saveRoundInlineFieldOnEnter(inp, sugCtx);
    }
  }
}

function applyFocusAcChoice(inp, chosen) {
  if (chosen.mode === "replace" || chosen.mode === "replace_drug") {
    inp.value = chosen.label;
    closeAllFocusAc();
    triggerAutoSaveAfterSuggestionPick(inp);
  } else if (chosen.mode === "append_comma") {
    const raw = inp.value || "";
    const lastCommaIdx = raw.lastIndexOf(",");
    if (lastCommaIdx === -1) {
      // Đang gõ dở cụm từ đầu tiên -> thay thế hoàn toàn bằng gợi ý đã chọn
      inp.value = chosen.label;
    } else {
      // Đã có các ý trước dấu phẩy -> giữ các ý cũ, chỉ thay phần đang gõ sau dấu phẩy cuối bằng gợi ý mới
      const prefix = raw.slice(0, lastCommaIdx).trim();
      inp.value = prefix ? `${prefix}, ${chosen.label}` : chosen.label;
    }
    closeAllFocusAc();
    triggerAutoSaveAfterSuggestionPick(inp);
  } else if (chosen.mode === "append_textarea") {
    inp.value = chosen.label;
    const ta = document.getElementById(chosen.targetTa);
    if (ta) {
      const cur = (ta.value || "").trim();
      ta.value = cur ? `${cur}; ${chosen.label}` : chosen.label;
    }
    closeAllFocusAc();
    triggerAutoSaveAfterSuggestionPick(inp);
  } else if (chosen.mode === "append_textarea_dot") {
    inp.value = chosen.label;
    const ta = document.getElementById(chosen.targetTa);
    if (ta) {
      const cur = (ta.value || "").trim();
      ta.value = cur ? `${cur}\n${chosen.label}` : chosen.label;
    }
    closeAllFocusAc();
    triggerAutoSaveAfterSuggestionPick(inp);
  } else if (chosen.mode === "select_dx_intake") {
    inp.value = chosen.label;
    uiState.activeIntakeDxSchema = chosen.schemaItem;
    closeAllFocusAc();
    renderDynamicSchemaFields("intakeDxDynamicFieldsBox", chosen.schemaItem, "intakeDxField");
    const fields = (chosen.schemaItem && Array.isArray(chosen.schemaItem.suggestedFields)) ? chosen.schemaItem.suggestedFields : [];
    if (!fields.length) {
      addIntakeSingleDiagnosis();
      showToast("Đã thêm chẩn đoán vào bệnh án");
    }
  } else if (chosen.mode === "select_dx_round") {
    inp.value = chosen.label;
    uiState.activeRoundDxSchema = chosen.schemaItem;
    closeAllFocusAc();
    renderDynamicSchemaFields("roundDxDynamicFieldsBox", chosen.schemaItem, "roundDxField");
    const fields = (chosen.schemaItem && Array.isArray(chosen.schemaItem.suggestedFields)) ? chosen.schemaItem.suggestedFields : [];
    if (!fields.length) {
      addRoundSingleDiagnosis();
      showToast("Đã thêm chẩn đoán hiện tại");
    }
  } else if (chosen.mode === "select_history_schema") {
    inp.value = chosen.label;
    uiState.activeHistorySchema = chosen.schemaItem;
    closeAllFocusAc();
    renderHistoryDynamicFieldsBox(chosen.schemaItem);
    const fields = (chosen.schemaItem && Array.isArray(chosen.schemaItem.suggestedFields)) ? chosen.schemaItem.suggestedFields : [];
    if (!fields.length) {
      confirmHistorySchemaEntry();
      saveOtherHistoryAndTreatments();
      showToast("Đã lưu tiền sử vào bệnh án");
    }
  }
}
/* ==========================================================================
   5. STRUCTURED DIAGNOSIS & HISTORY DYNAMIC FIELDS ENGINE
   ========================================================================== */
function findMatchingSchemaByLabel(list, text) {
  const clean = (text || "").trim().toLowerCase();
  if (!clean || !Array.isArray(list)) return null;
  return list.find(it => (it.label || "").trim().toLowerCase() === clean)
      || list.find(it => clean.includes((it.label || "").trim().toLowerCase()) && (it.label || "").length >= 3)
      || null;
}

function onDxInputTextChanged(scope) {
  const inputId = scope === "intake" ? "intakeSingleDxInput" : "roundSingleDxInput";
  const boxId = scope === "intake" ? "intakeDxDynamicFieldsBox" : "roundDxDynamicFieldsBox";
  const prefix = scope === "intake" ? "intakeDxField" : "roundDxField";
  const contextType = scope === "intake" ? "dx_intake" : "dx_round";

  const inp = document.getElementById(inputId);
  if (!inp) return;
  openFocusAc(inputId, contextType);

  const matched = findMatchingSchemaByLabel(rulePack.diagnosisRules, inp.value);
  if (scope === "intake") uiState.activeIntakeDxSchema = matched;
  else uiState.activeRoundDxSchema = matched;
  renderDynamicSchemaFields(boxId, matched, prefix);
}

function renderDynamicSchemaFields(containerId, schemaItem, fieldPrefix) {
  const box = document.getElementById(containerId);
  if (!box) return;
  const fields = (schemaItem && Array.isArray(schemaItem.suggestedFields)) ? schemaItem.suggestedFields : [];
  if (!fields.length) {
    box.innerHTML = "";
    return;
  }

  box.innerHTML = `
    <div class="dx-schema-box">
      <div class="dx-schema-title">
        <span>Thông số gợi ý cho: ${schemaItem.label}</span>
        <button type="button" class="btn-xs" onclick="document.getElementById('${containerId}').innerHTML=''">Ẩn</button>
      </div>
      <div class="dx-schema-grid">
        ${fields.map((f, idx) => `
          <div>
            <label>${f.label}</label>
            <input type="text" id="${fieldPrefix}_${idx}" data-field-label="${f.label.replace(/"/g, "&quot;")}" placeholder="${(f.placeholder || "").replace(/"/g, "&quot;")}" />
          </div>
        `).join("")}
      </div>
    </div>
  `;
  enhanceAllInputsWithClearAndSuggest(box);
}

function collectDynamicSchemaSummary(schemaItem, fieldPrefix) {
  const fields = (schemaItem && Array.isArray(schemaItem.suggestedFields)) ? schemaItem.suggestedFields : [];
  if (!fields.length) return "";
  const parts = [];
  fields.forEach((f, idx) => {
    const el = document.getElementById(`${fieldPrefix}_${idx}`);
    const val = (el?.value || "").trim();
    if (val) parts.push(`${f.label}: ${val}`);
  });
  return parts.join(", ");
}

function commitIntakePriorTxQuickEntry() {
  const inp = document.getElementById("txtQuickPriorTxPick");
  const ta = document.getElementById("txtPriorTreatments");
  const pt = getCurrentPatient();
  if (!inp || !ta || !pt) return;
  const val = (inp.value || "").trim();
  if (val) {
    const cur = (ta.value || "").trim();
    ta.value = cur ? `${cur}\n${val}` : val;
    inp.value = "";
  }
  closeAllFocusAc();
  pushUndoSnapshot();
  pt.prior_treatments_text = ta.value.trim();
  saveDb(pt.id);
  if (typeof renderMedicalRecordViewMode === "function") renderMedicalRecordViewMode(pt);
  hideMobileKeyboard(inp);
  if (val) showToast("Đã thêm & lưu điều trị");
}

function onHistoryQuickInputChanged() {
  const inp = document.getElementById("historyQuickDxInput");
  if (!inp) return;
  openFocusAc("historyQuickDxInput", "history_schema");
  const raw = inp.value.trim();
  const matched = findMatchingSchemaByLabel(rulePack.historyTagSchemas, raw);
  uiState.activeHistorySchema = matched;
  renderHistoryDynamicFieldsBox(matched, matched ? "" : raw);
}

function renderHistoryDynamicFieldsBox(schemaItem, customLabel = "") {
  const box = document.getElementById("historyDynamicFieldsBox");
  if (!box) return;
  const titleLabel = schemaItem ? schemaItem.label : (customLabel || "").trim();
  if (!titleLabel) {
    box.innerHTML = "";
    return;
  }
  const fields = (schemaItem && Array.isArray(schemaItem.suggestedFields) && schemaItem.suggestedFields.length)
    ? schemaItem.suggestedFields
    : DEFAULT_HISTORY_FIELDS;

  const prevValues = {};
  fields.forEach((f, idx) => {
    const oldEl = document.getElementById(`histSchemaField_${idx}`);
    if (oldEl && (oldEl.dataset.fieldLabel || "") === (f.label || "")) {
      prevValues[idx] = oldEl.value;
    }
  });

  box.innerHTML = `
    <div class="dx-schema-box">
      <div class="dx-schema-title">
        <span>Chi tiết tiền sử: ${escapeHtml(titleLabel)}</span>
        <div style="display:flex; gap:5px;">
          <button type="button" class="btn-xs btn-primary" onclick="confirmHistorySchemaEntry()">+ Chèn xuống dòng Tiền sử</button>
          <button type="button" class="btn-xs" onclick="clearHistorySchemaEntry()">Hủy</button>
        </div>
      </div>
      <div class="dx-schema-grid">
        ${fields.map((f, idx) => `
          <div>
            <label>${escapeHtml(f.label)}</label>
            <input type="text" id="histSchemaField_${idx}" data-field-label="${escapeHtml(f.label)}"
              value="${escapeHtml(prevValues[idx] || "")}"
              placeholder="${escapeHtml(f.placeholder || ("Nhập " + f.label.toLowerCase() + "..."))}"
              onkeydown="if(event.key==='Enter'){event.preventDefault(); confirmHistorySchemaEntry();}" />
          </div>
        `).join("")}
      </div>
    </div>
  `;
  enhanceAllInputsWithClearAndSuggest(box);
}

function confirmHistorySchemaEntry() {
  const schema = uiState.activeHistorySchema;
  const quickInp = document.getElementById("historyQuickDxInput");
  const baseLabel = schema ? schema.label : (quickInp?.value || "").trim();
  if (!baseLabel) return;

  const activeFields = (schema && Array.isArray(schema.suggestedFields) && schema.suggestedFields.length)
    ? schema.suggestedFields
    : DEFAULT_HISTORY_FIELDS;
  const detailStr = collectDynamicSchemaSummary({ suggestedFields: activeFields }, "histSchemaField");
  const fullEntry = detailStr ? `- ${baseLabel} (${detailStr})` : `- ${baseLabel}`;

  const ta = document.getElementById("txtOtherHistory");
  if (ta) {
    const cur = (ta.value || "").trim();
    ta.value = cur ? `${cur}\n${fullEntry}` : fullEntry;
    const pt = getCurrentPatient();
    if (pt) {
      pushUndoSnapshot();
      pt.other_history_text = ta.value.trim();
      saveDb(pt.id);
      if (typeof renderHistoryItemsList === "function") renderHistoryItemsList(pt);
      if (typeof renderMedicalRecordViewMode === "function") renderMedicalRecordViewMode(pt);
      showToast("Đã thêm & lưu tiền sử");
    }
  }
  hideMobileKeyboard(quickInp);
  clearHistorySchemaEntry();
}

function clearHistorySchemaEntry() {
  uiState.activeHistorySchema = null;
  const quickInp = document.getElementById("historyQuickDxInput");
  if (quickInp) quickInp.value = "";
  const box = document.getElementById("historyDynamicFieldsBox");
  if (box) box.innerHTML = "";
}

function formatHistoryLinesHtml(rawText) {
  const clean = (rawText || "").trim();
  if (!clean) return "";
  const lines = clean
    .split(/\r?\n|;\s*(?=[A-ZÀ-Ỹa-zà-ỹ0-9-])/)
    .map(s => s.trim())
    .filter(Boolean);
  return lines.map(l => {
    const formatted = l.startsWith("-") || l.startsWith("•") ? l : `• ${l}`;
    return `<div style="margin-bottom:3px;">${formatted}</div>`;
  }).join("");
}

function formatDiagnosisLineText(dx) {
  if (!dx) return "";
  const lbl = (dx.label || "").trim();
  const desc = (dx.description || "").trim();
  return desc && !lbl.includes(desc) ? `${lbl} (${desc})` : lbl;
}

/* Press-and-hold reorderable diagnosis lines */
function bindDiagnosisReorderHandlers(containerEl, listGetter, onReordered) {
  if (!containerEl) return;
  const items = Array.from(containerEl.querySelectorAll(".dx-line-item"));
  if (items.length < 2) return;

  items.forEach(itemEl => {
    const handle = itemEl.querySelector(".dx-drag-handle") || itemEl;
    let holdTimer = null;
    let isDragging = false;
    let startIdx = Number(itemEl.dataset.dxIdx);
    let currentTargetIdx = startIdx;

    const cleanup = () => {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      itemEl.classList.remove("dx-dragging");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    };

    const onMove = (ev) => {
      if (!isDragging) return;
      ev.preventDefault();
      const allCards = Array.from(containerEl.querySelectorAll(".dx-line-item"));
      for (let i = 0; i < allCards.length; i++) {
        const rect = allCards[i].getBoundingClientRect();
        if (ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
          currentTargetIdx = i;
          allCards.forEach((c, idx) => {
            c.style.borderTop = idx === i && i < startIdx ? "3px solid var(--primary)" : "";
            c.style.borderBottom = idx === i && i > startIdx ? "3px solid var(--primary)" : "";
          });
          break;
        }
      }
    };

    const onEnd = () => {
      const wasDragging = isDragging;
      const from = startIdx;
      const to = currentTargetIdx;
      isDragging = false;
      Array.from(containerEl.querySelectorAll(".dx-line-item")).forEach(c => {
        c.style.borderTop = "";
        c.style.borderBottom = "";
      });
      cleanup();
      if (wasDragging && from !== to && !isNaN(from) && !isNaN(to)) {
        const arr = listGetter();
        if (Array.isArray(arr) && arr[from]) {
          pushUndoSnapshot();
          const [moved] = arr.splice(from, 1);
          arr.splice(to, 0, moved);
          onReordered();
        }
      }
    };

    handle.addEventListener("pointerdown", (e) => {
      if (e.target && e.target.closest("button, input")) return;
      startIdx = Number(itemEl.dataset.dxIdx);
      currentTargetIdx = startIdx;
      holdTimer = setTimeout(() => {
        isDragging = true;
        itemEl.classList.add("dx-dragging");
        if (navigator.vibrate) navigator.vibrate(25);
        window.addEventListener("pointermove", onMove, { passive: false });
        window.addEventListener("pointerup", onEnd);
        window.addEventListener("pointercancel", onEnd);
      }, 240);
      window.addEventListener("pointerup", () => { if (!isDragging) cleanup(); }, { once: true });
    });
  });
}

function moveDiagnosisItemByStep(listType, idx, delta) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const arr = listType === "intake" ? (pt.diagnoses || []) : ensureCurrentDiagnoses(pt);
  const target = idx + delta;
  if (target < 0 || target >= arr.length) return;
  pushUndoSnapshot();
  const [moved] = arr.splice(idx, 1);
  arr.splice(target, 0, moved);
  saveDb(pt.id);
  renderWardList();
  renderPatientWorkspace();
}

/* ==========================================================================
   6. HELPERS & LONG-PRESS CHART HANDLER
   ========================================================================== */
function escapeHtml(str) {
  return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function getCurrentPatient() {
  return db.patients.find(p => p.id === uiState.selectedPatientId) || null;
}

function getLatestLabMap(pt) {
  const map = {};
  const sorted = [...(pt.lab_results || [])].sort((a, b) => {
    const ka = `${a.date || ""} ${a.time || "00:00"}`;
    const kb = `${b.date || ""} ${b.time || "00:00"}`;
    return kb.localeCompare(ka);
  });
  sorted.forEach(item => {
    if (!map[item.code]) map[item.code] = item;
  });
  return map;
}

function getEffectiveExtraRange(code, item) {
  if (code === "HCT") {
    const unitLower = String((item && item.unit) || "").toLowerCase();
    const num = parseFloat(String((item && item.value) || "").replace(",", "."));
    if (unitLower.includes("l/l") || (!isNaN(num) && num > 0 && num <= 1.2)) {
      return [0.35, 0.53];
    }
  }
  return EXTRA_LAB_RANGES[code] || null;
}

function isLabAbnormal(item) {
  if (!item) return false;
  if (item.isAbnormal === true) return true;
  const flag = String(item.flag || "").trim().toUpperCase();
  if (flag === "H" || flag === "L" || flag === "HH" || flag === "LL" || flag === "ABNORMAL" || flag === "+") {
    return true;
  }
  const code = String(item.code || "").toUpperCase();
  const valStr = String(item.value || "").trim();
  const valLower = valStr.toLowerCase();
  if (code.startsWith("URINE_") && /dương tính|positive|nhiều|large|moderate|vết|trace/i.test(valLower)) {
    return true;
  }
  const num = parseFloat(valStr.replace(",", "."));
  if (!isNaN(num)) {
    const hasItemLow = item.low !== undefined && item.low !== null && item.low !== "" && !isNaN(Number(item.low));
    const hasItemHigh = item.high !== undefined && item.high !== null && item.high !== "" && !isNaN(Number(item.high));
    if (hasItemLow || hasItemHigh) {
      if (hasItemLow && num < Number(item.low)) return true;
      if (hasItemHigh && num > Number(item.high)) return true;
      return false;
    }
  }
  const meta = (rulePack.labCatalog || []).find(c => c.code === item.code);
  if (meta && meta.isNumeric && !isNaN(num)) {
    if (meta.low !== undefined && num < meta.low) return true;
    if (meta.high !== undefined && num > meta.high) return true;
    return false;
  }
  const extra = getEffectiveExtraRange(code, item);
  if (extra && !isNaN(num)) {
    return num < extra[0] || num > extra[1];
  }
  return false;
}

function bindLongPressHandlers(containerEl, callback) {
  if (!containerEl) return;
  containerEl.querySelectorAll("[data-longpress-key]").forEach(el => {
    let timer = null;
    let triggered = false;
    const key = el.dataset.longpressKey;

    const start = () => {
      triggered = false;
      el.classList.add("pressing");
      timer = setTimeout(() => {
        triggered = true;
        el.classList.remove("pressing");
        if (navigator.vibrate) navigator.vibrate(25);
        callback(key);
      }, 420);
    };

    const cancel = () => {
      el.classList.remove("pressing");
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    el.addEventListener("pointerdown", start);
    el.addEventListener("pointerup", cancel);
    el.addEventListener("pointerleave", cancel);
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("contextmenu", e => e.preventDefault());
    if (el.dataset.allowTap === "true") {
      el.addEventListener("click", () => {
        if (!triggered) callback(key);
      });
    }
  });
}

/* ==========================================================================
   7. SVG CHART & TABLE TREND MODAL
   ========================================================================== */
function buildSvgLineChart(points, unit = "", color = "#0f6cbd") {
  const numericPts = points.filter(p => !isNaN(p.val));
  if (numericPts.length === 0) {
    return `<div class="muted" style="padding:16px; text-align:center;">Chỉ số này ở dạng mô tả văn bản — vui lòng chuyển sang chế độ <b>Dạng bảng</b> để xem chi tiết.</div>`;
  }

  const w = Math.max(320, numericPts.length * 86);
  const h = 210;
  const padL = 44, padR = 24, padT = 26, padB = 46;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const vals = numericPts.map(p => p.val);
  let minV = Math.min(...vals);
  let maxV = Math.max(...vals);
  if (minV === maxV) { minV -= 1; maxV += 1; }
  const margin = (maxV - minV) * 0.15;
  minV -= margin;
  maxV += margin;

  const coords = numericPts.map((p, idx) => {
    const x = numericPts.length === 1
      ? padL + plotW / 2
      : padL + (idx / (numericPts.length - 1)) * plotW;
    const y = padT + plotH - ((p.val - minV) / (maxV - minV)) * plotH;
    return { ...p, x, y };
  });

  const polyPoints = coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");

  return `
    <div class="chart-wrapper">
      <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block; max-width:none;">
        <line x1="${padL}" y1="${padT}" x2="${w - padR}" y2="${padT}" stroke="#e2e8f0" stroke-dasharray="3,3" />
        <line x1="${padL}" y1="${padT + plotH/2}" x2="${w - padR}" y2="${padT + plotH/2}" stroke="#e2e8f0" stroke-dasharray="3,3" />
        <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="#cbd5e1" />

        <text x="4" y="${padT + 4}" font-size="11" fill="#64748b">${maxV.toFixed(1)}</text>
        <text x="4" y="${padT + plotH/2 + 4}" font-size="11" fill="#64748b">${((maxV + minV)/2).toFixed(1)}</text>
        <text x="4" y="${padT + plotH}" font-size="11" fill="#64748b">${minV.toFixed(1)}</text>

        ${coords.length > 1 ? `<polyline fill="none" stroke="${color}" stroke-width="2.5" points="${polyPoints}" />` : ""}

        ${coords.map(c => `
          <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="${color}" stroke="#fff" stroke-width="1.5" />
          <text x="${c.x.toFixed(1)}" y="${(c.y - 9).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">${c.rawVal}</text>
          <text x="${c.x.toFixed(1)}" y="${h - 22}" text-anchor="middle" font-size="10.5" fill="#475569">${c.shortDate}</text>
          ${c.time ? `<text x="${c.x.toFixed(1)}" y="${h - 9}" text-anchor="middle" font-size="9.5" fill="#64748b">${c.time}</text>` : ""}
        `).join("")}
      </svg>
    </div>
  `;
}

function openVitalTrendModal(vitalKey) {
  const pt = getCurrentPatient();
  if (!pt) return;

  const metaMap = {
    hr: { label: "Mạch", unit: "ck/ph", extract: v => ({ val: Number(v.hr), rawVal: `${v.hr}` }) },
    bp: { label: "Huyết áp (Tâm thu)", unit: "mmHg", extract: v => ({ val: Number(v.sbp), rawVal: `${v.sbp}/${v.dbp}` }) },
    spo2: { label: "SpO2", unit: "%", extract: v => ({ val: Number(v.spo2), rawVal: `${v.spo2}%` }) },
    rr: { label: "Nhịp thở", unit: "l/ph", extract: v => ({ val: Number(v.rr), rawVal: `${v.rr}` }) },
    temp: { label: "Nhiệt độ", unit: "°C", extract: v => ({ val: Number(v.temp), rawVal: `${v.temp}°` }) },
    weight: { label: "Cân nặng", unit: "kg", extract: v => ({ val: Number(v.weight), rawVal: v.weight ? `${v.weight}` : "-" }) },
    io: {
      label: "Cân bằng dịch (Vào - Ra)",
      unit: "ml",
      extract: v => {
        const net = Number(v.fluidIn || 0) - Number(v.fluidOut || 0);
        return { val: net, rawVal: `${net >= 0 ? "+" : ""}${net} (${v.fluidIn || 0}/${v.fluidOut || 0})` };
      }
    }
  };

  const info = metaMap[vitalKey];
  if (!info) return;

  const chronological = [...(pt.vitals_history || [])].reverse();
  const points = chronological.map(v => {
    const ext = info.extract(v);
    const parts = (v.timestamp || "").split(" ");
    return {
      fullTime: formatDateTimeDDMMYYYY(v.timestamp),
      shortDate: parts[0] ? formatDateDDMM(parts[0], true) : "-",
      time: parts[1] || "",
      val: ext.val,
      rawVal: ext.rawVal
    };
  });

  openTrendViewerModal(`Diễn tiến sinh hiệu: ${info.label} (${info.unit})`, info.unit, points);
}

function openSingleLabTrendModal(labCode) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const meta = (rulePack.labCatalog || []).find(c => c.code === labCode);
  const items = (pt.lab_results || [])
    .filter(r => r.code === labCode)
    .sort((a, b) => `${a.date} ${a.time || "00:00"}`.localeCompare(`${b.date} ${b.time || "00:00"}`));

  const label = meta ? `${meta.name} (${meta.unit})` : (items[0] ? `${items[0].name} (${items[0].unit})` : labCode);
  const unit = meta ? meta.unit : (items[0]?.unit || "");

  const points = items.map(r => ({
    fullTime: r.time ? `${formatDateDDMM(r.date, true)} ${r.time}` : formatDateDDMM(r.date, true),
    shortDate: formatDateDDMM(r.date),
    time: r.time || "",
    val: parseFloat(String(r.value).replace(",", ".")),
    rawVal: r.value
  }));

  openTrendViewerModal(`Diễn tiến CLS: ${label}`, unit, points);
}

function openTrendViewerModal(title, unit, points) {
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>${title}</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>

    <div style="display:flex; gap:6px; margin-bottom:10px;">
      <button id="btnTrendChartMode" class="btn-primary btn-sm" onclick="switchTrendModalView('chart')">Dạng biểu đồ</button>
      <button id="btnTrendTableMode" class="btn-sm" onclick="switchTrendModalView('table')">Dạng dữ liệu bảng</button>
    </div>

    <div id="trendChartContainer">
      ${buildSvgLineChart(points, unit)}
    </div>

    <div id="trendTableContainer" style="display:none;">
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Thời điểm</th>
              <th>Kết quả</th>
              <th>Đơn vị</th>
            </tr>
          </thead>
          <tbody>
            ${[...points].reverse().map(p => `
              <tr>
                <td>${p.fullTime}</td>
                <td><strong>${p.rawVal}</strong></td>
                <td>${unit}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function switchTrendModalView(mode) {
  const isChart = mode === "chart";
  document.getElementById("trendChartContainer").style.display = isChart ? "block" : "none";
  document.getElementById("trendTableContainer").style.display = isChart ? "none" : "block";
  document.getElementById("btnTrendChartMode").className = isChart ? "btn-primary btn-sm" : "btn-sm";
  document.getElementById("btnTrendTableMode").className = !isChart ? "btn-primary btn-sm" : "btn-sm";
}

/* ==========================================================================
   8. RENDERING: WARD LIST & ARCHIVE
   ========================================================================== */
function switchWardTab(tab) {
  uiState.wardTab = tab;
  document.getElementById("tabActiveWard").classList.toggle("active", tab === "active");
  document.getElementById("tabArchiveWard").classList.toggle("active", tab === "archived");
  document.getElementById("wardFilterChips").style.display = tab === "active" ? "flex" : "none";
  renderWardList();
}

function setWardFilter(filter, el) {
  uiState.wardFilter = filter;
  document.querySelectorAll("#wardFilterChips .chip").forEach(c => c.classList.remove("active"));
  el.classList.add("active");
  renderWardList();
}

function ensureCurrentDiagnoses(pt) {
  if (!pt) return [];
  if (!Array.isArray(pt.current_diagnoses) || (pt.current_diagnoses.length === 0 && !pt._clearedCurrentDx && Array.isArray(pt.diagnoses) && pt.diagnoses.length > 0)) {
    pt.current_diagnoses = JSON.parse(JSON.stringify(pt.diagnoses || []));
  }
  return pt.current_diagnoses;
}

function getEffectiveCurrentDiagnoses(pt) {
  if (!pt) return [];
  return ensureCurrentDiagnoses(pt);
}

function renderWardList() {
  (db.patients || []).forEach(p => ensureCurrentDiagnoses(p));
  const activePts = db.patients.filter(p => p.status === "active");
  const archivedPts = db.patients.filter(p => p.status === "archived");
  document.getElementById("activeCount").textContent = activePts.length;
  document.getElementById("archiveCount").textContent = archivedPts.length;

  const q = (document.getElementById("searchInput").value || "").toLowerCase().trim();
  let list = uiState.wardTab === "active" ? activePts : archivedPts;

  if (uiState.wardTab === "active") {
    if (uiState.wardFilter === "high") list = list.filter(p => p.acuity_level === "high");
    if (uiState.wardFilter === "pending_sync") list = list.filter(p => p.sync_meta?.sync_status !== "synced");
  }

  if (q) {
    list = list.filter(p =>
      (p.room_bed || "").toLowerCase().includes(q) ||
      (p.display_name || "").toLowerCase().includes(q) ||
      getEffectiveCurrentDiagnoses(p).some(d => formatDiagnosisLineText(d).toLowerCase().includes(q)) ||
      (p.diagnoses || []).some(d => formatDiagnosisLineText(d).toLowerCase().includes(q))
    );
  }

  const container = document.getElementById("wardListContainer");
  if (list.length === 0) {
    container.innerHTML = `<div class="muted" style="text-align:center; padding:24px 8px;">Không có hồ sơ phù hợp trong mục này.</div>`;
    return;
  }

  container.innerHTML = list.map(pt => {
    const curDxs = getEffectiveCurrentDiagnoses(pt);
    const dxLinesHtml = curDxs.length
      ? curDxs.map((d, i) => `<div style="line-height:1.35;">${i + 1}. ${escapeHtml(formatDiagnosisLineText(d))}</div>`).join("")
      : `<div class="muted">Chưa chốt chẩn đoán</div>`;
    const latestV = (pt.vitals_history && pt.vitals_history[0]) || null;
    const isSelected = pt.id === uiState.selectedPatientId;

    return `
      <div class="pt-card acuity-${pt.acuity_level} ${isSelected ? "selected" : ""}" onclick="selectPatient('${pt.id}')">
        <div class="pt-card-top">
          <span class="pt-room">${pt.room_bed || "Chưa xếp giường"}</span>
          <span class="muted">${pt.code} • ${pt.sync_meta?.sync_status === "synced" ? "Cloud ✓" : "Local"}</span>
        </div>
        <div class="pt-name">${pt.display_name} (${pt.age}T, ${pt.sex})</div>
        <div class="pt-dx" style="font-weight:700; color:#0b2545;">${dxLinesHtml}</div>
        <div class="badge-row">
          ${latestV ? `<span class="badge">HA ${latestV.sbp}/${latestV.dbp} • M ${latestV.hr} • SpO2 ${latestV.spo2}%</span>` : ""}
          ${pt.status === "archived" ? `<span class="badge badge-ok">Đã kết hồ sơ</span>` : ""}
        </div>
      </div>
    `;
  }).join("");
}

function autoSaveCurrentActiveSection() {
  try {
    if (uiState.activeSection === "intake" && typeof saveAllIntakeExamSilently === "function") {
      const hasIntakeInputs = Boolean(
        uiState.medicalRecordMode === "edit" ||
        uiState.medicalRecordEditSection ||
        document.getElementById("txtCustomChiefComplaint") ||
        document.getElementById("txtDetailedHpi") ||
        document.getElementById("txtOtherHistory") ||
        document.getElementById("txtPriorTreatments") ||
        document.getElementById("funcAppetiteInput")
      );
      if (hasIntakeInputs) {
        saveAllIntakeExamSilently(null, "");
      }
    } else if (uiState.activeSection === "round" && (uiState.roundFormOpen || typeof uiState.editingRoundIdx === "number")) {
      if (typeof saveRoundInlineFieldOnEnter === "function") {
        saveRoundInlineFieldOnEnter(null, "", true);
      }
      if (typeof saveWardRound === "function") {
        saveWardRound(true);
      }
    }
  } catch (e) {
    console.warn("[autoSaveCurrentActiveSection]", e);
  }
}

function selectPatient(id) {
  if (uiState.selectedPatientId && uiState.selectedPatientId !== id) {
    closeAllFocusAc();
    autoSaveCurrentActiveSection();
  }
  uiState.selectedPatientId = id;
  uiState.editingRoundIdx = null;
  uiState.roundFormOpen = false;
  uiState.medicalRecordEditSection = null;
  document.getElementById("appShell").classList.add("detail-open");
  renderWardList();
  renderPatientWorkspace();
}

function closeMobileDetail() {
  document.getElementById("appShell").classList.remove("detail-open");
}

function switchDetailSection(sec) {
  closeAllFocusAc();
  if (sec !== uiState.activeSection) {
    autoSaveCurrentActiveSection();
    if (sec === "round") {
      uiState.roundFormOpen = false;
      uiState.editingRoundIdx = null;
    }
  }
  uiState.activeSection = sec;
  document.querySelectorAll(".desktop-subnav button, .mobile-bottom-nav button").forEach(b => {
    b.classList.toggle("active", b.dataset.sec === sec);
  });
  document.querySelectorAll(".detail-section").forEach(s => s.style.display = "none");
  const targetSec = document.getElementById(`sec-${sec}`);
  if (targetSec) targetSec.style.display = "block";
  window.scrollTo({ top: 0, behavior: "smooth" });
  renderPatientWorkspace();
}

/* ==========================================================================
   9. RENDERING: PATIENT WORKSPACE & OVERVIEW
   ========================================================================== */