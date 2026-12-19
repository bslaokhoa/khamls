/* ==========================================================================
   13. SECTION 5: CLINICAL TOOLS, INFUSION PUMP & DIURETIC STRATEGY
   ========================================================================== */
function getLatestAssessmentForTool(pt, toolId) {
  if (!pt || !Array.isArray(pt.assessments)) return null;
  return pt.assessments.find(a => a.toolId === toolId) || null;
}

function openStandaloneToolsModal() {
  uiState.isStandaloneToolsMode = true;
  const toolsWs = document.getElementById("toolsWorkspaceContainer");
  if (toolsWs) toolsWs.innerHTML = "";
  const modal = document.getElementById("modalContent");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-header">
      <div>
        <strong>🛠 Bộ công cụ tính nháp</strong>
        <div class="muted">Không gắn thông tin bệnh nhân</div>
      </div>
      <div style="display:flex; gap:6px; align-items:center;">
        <button type="button" class="btn-sm btn-primary" onclick="openCreateToolModal()">+ Thêm công cụ</button>
        <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
      </div>
    </div>
    <div id="standaloneToolsContainer"></div>
  `;
  const backdrop = document.getElementById("modalBackdrop");
  if (backdrop) backdrop.classList.add("open");
  renderToolsIntoTarget(document.getElementById("standaloneToolsContainer"), null);
}

function renderToolsSection(pt) {
  uiState.isStandaloneToolsMode = false;
  const container = document.getElementById("toolsWorkspaceContainer");
  if (!container) return;
  renderToolsIntoTarget(container, pt);
}

function renderToolsIntoTarget(container, pt) {
  if (!container) return;
  const sub = uiState.activeToolSubTab || "checklist";

  container.innerHTML = `
    <div class="tab-bar tab-bar-3" style="margin-bottom:12px;">
      <button type="button" class="${sub === "checklist" ? "active" : ""}" onclick="switchToolSubTab('checklist')">Thang điểm</button>
      <button type="button" class="${sub === "calc" ? "active" : ""}" onclick="switchToolSubTab('calc')">Tính toán LS</button>
      <button type="button" class="${sub === "pump" ? "active" : ""}" onclick="switchToolSubTab('pump')" style="line-height:1.25;">Bơm tiêm<br>Lợi tiểu</button>
    </div>
    <div id="toolSubTabContent"></div>
  `;

  if (sub === "checklist") {
    renderChecklistToolsSubTab(pt);
  } else if (sub === "calc") {
    renderRenalAndGraceSubTab(pt);
  } else {
    renderPumpAndDiureticSubTab(pt);
  }
}

function switchToolSubTab(sub) {
  uiState.activeToolSubTab = sub;
  const standalone = document.getElementById("standaloneToolsContainer");
  const backdropOpen = document.getElementById("modalBackdrop")?.classList.contains("open");
  if (standalone && backdropOpen) {
    renderToolsIntoTarget(standalone, null);
    return;
  }
  const pt = getCurrentPatient();
  if (pt) renderToolsSection(pt);
}

function openCalcPanelFromList(panelKey) {
  uiState.activeCalcPanel = panelKey;
  switchToolSubTab("calc");
}

function renderChecklistToolsSubTab(pt) {
  const box = document.getElementById("toolSubTabContent");
  if (!box) return;

  const organVal = uiState.toolOrganFilter || "all";
  box.innerHTML = `
    <div class="inline-filter-row">
      <div class="search-box-wrap">
        <input type="text" id="toolSearchInput" class="search-highlight-input" value="${(uiState.toolSearchQuery || "").replace(/"/g, "&quot;")}"
          placeholder="Tìm thang điểm, công thức..."
          oninput="uiState.toolSearchQuery = this.value; renderChecklistToolsListOnly(uiState.isStandaloneToolsMode ? null : getCurrentPatient());" />
      </div>
      <select id="toolOrganFilter" class="filter-select" onchange="uiState.toolOrganFilter = this.value; renderChecklistToolsListOnly(uiState.isStandaloneToolsMode ? null : getCurrentPatient());">
        <option value="all" ${organVal === "all" ? "selected" : ""}>Tất cả cơ quan</option>
        <option value="cardio" ${organVal === "cardio" ? "selected" : ""}>Tim mạch / Huyết khối</option>
        <option value="resp" ${organVal === "resp" ? "selected" : ""}>Hô hấp / Viêm phổi</option>
        <option value="gi" ${organVal === "gi" ? "selected" : ""}>Tiêu hóa / Gan mật</option>
        <option value="renal" ${organVal === "renal" ? "selected" : ""}>Thận / Điện giải</option>
        <option value="neuro" ${organVal === "neuro" ? "selected" : ""}>Thần kinh</option>
        <option value="ger" ${organVal === "ger" ? "selected" : ""}>Lão khoa / Dinh dưỡng</option>
        <option value="icu" ${organVal === "icu" ? "selected" : ""}>Hồi sức / Nhiễm trùng</option>
        <option value="onco" ${organVal === "onco" ? "selected" : ""}>Ung bướu / Giảm nhẹ</option>
      </select>
    </div>
    <div id="toolChecklistListBody"></div>
  `;

  renderChecklistToolsListOnly(pt);
  enhanceAllInputsWithClearAndSuggest(box);
}

function normalizeSearchVi(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function renderChecklistToolsListOnly(pt) {
  const listBox = document.getElementById("toolChecklistListBody");
  if (!listBox) return;
  const qRaw = (uiState.toolSearchQuery || "").toLowerCase().trim();
  const q = normalizeSearchVi(qRaw);
  const matchText = (txt) => {
    if (!q) return true;
    const raw = String(txt || "").toLowerCase();
    return raw.includes(qRaw) || normalizeSearchVi(raw).includes(q);
  };
  const organFilter = uiState.toolOrganFilter || "all";
  const matchesOrgan = (tagStr, nameStr) => {
    if (organFilter === "all") return true;
    const h = `${tagStr || ""} ${nameStr || ""}`.toLowerCase();
    if (organFilter === "cardio") return /tim mạch|rung nhĩ|đau ngực|nhồi máu|suy tim|huyết khối|vte|dvt|pe|mạch vành|chống đông/.test(h);
    if (organFilter === "resp") return /hô hấp|viêm phổi|copd|khó thở|phổi|cap|hap|vap/.test(h);
    if (organFilter === "gi") return /tiêu hóa|gan mật|xơ gan|tụy|xhth|dịch báng|dịch màng bụng|đường mật|loét dạ dày|bclc/.test(h);
    if (organFilter === "renal") return /thận|aki|ckd|điện giải|natri|canxi|egfr/.test(h);
    if (organFilter === "neuro") return /thần kinh|đột quỵ|tia|glasgow|gcs|mrs|tri giác|sảng|delirium|nhận thức|tâm thần/.test(h);
    if (organFilter === "ger") return /lão khoa|dinh dưỡng|mna|té ngã|adl|iadl|suy yếu|cfs|loét tì đè|braden|nội trú/.test(h);
    if (organFilter === "icu") return /hồi sức|nhiễm trùng|nhiễm khuẩn|sepsis|sofa|qsofa|icu|tì đè/.test(h);
    if (organFilter === "onco") return /ung bướu|giảm nhẹ|tiên lượng|pps|ppi|ecog|đau/.test(h);
    return true;
  };
  const tools = (rulePack.clinicalTools || []).filter(t => {
    if (t.type === "interactive_modal") return false;
    if (!matchesOrgan(t.diseaseTag, t.name)) return false;
    if (!q) return true;
    return matchText(t.name)
      || matchText(t.diseaseTag)
      || (t.checklistItems || []).some(it => matchText(it.label));
  });

  const interactiveScales = [
    {
      toolId: "cv_grace_acs_calc",
      title: "Thang điểm GRACE ACS (Tiên lượng tử vong)",
      tag: "Tim mạch",
      keywords: "grace acs risk score hội chứng vành cấp tim mạch nhồi máu cơ tim tiên lượng tử vong",
      abnText: "Nguy cơ TB/Cao",
      okText: "Nguy cơ thấp",
      onClick: "openGraceEvaluatorModal()"
    },
    {
      toolId: "cv_wells_dvt_calc",
      title: "Thang điểm Wells DVT (Huyết khối tĩnh mạch sâu)",
      tag: "Huyết khối",
      keywords: "wells dvt huyết khối tĩnh mạch sâu chi dưới sưng chân",
      abnText: "Có khả năng DVT",
      okText: "Nguy cơ thấp",
      onClick: "openWellsDvtModal()"
    },
    {
      toolId: "cv_wells_pe_calc",
      title: "Thang điểm Wells PE (Thuyên tắc phổi)",
      tag: "Huyết khối",
      keywords: "wells pe thuyên tắc phổi tắc mạch phổi khó thở ho ra máu",
      abnText: "Có khả năng PE",
      okText: "Nguy cơ thấp",
      onClick: "openWellsPeModal()"
    },
    {
      toolId: "gi_meld_na_calc",
      title: "Thang điểm MELD-Na (UNOS/OPTN — Tiên lượng xơ gan)",
      tag: "Gan mật",
      keywords: "meld meld-na xơ gan suy gan bilirubin inr creatinin natri",
      abnText: "MELD-Na ≥ 15",
      okText: "MELD-Na < 15",
      onClick: "openMeldNaModal()"
    },
    {
      toolId: "icu_sofa_calc",
      title: "Thang điểm SOFA (Sepsis-3 — Rối loạn chức năng cơ quan)",
      tag: "Hồi sức",
      keywords: "sofa sepsis nhiễm khuẩn huyết suy đa tạng gcs tiểu cầu map vận mạch",
      abnText: "SOFA ≥ 2",
      okText: "SOFA < 2",
      onClick: "openSofaModal()"
    },
    {
      toolId: "gi_ascites_analysis_calc",
      title: "Phân tích Dịch màng bụng (SAAG • SBP • Runyon)",
      tag: "Gan mật",
      keywords: "dịch màng bụng dịch báng cổ trướng saag sbp pmn runyon thủng tạng rỗng albumin protein ldh amylase",
      abnText: "Cần chú ý / SBP / Runyon+",
      okText: "Đã đánh giá",
      onClick: "openAscitesAnalysisModal()"
    },
    {
      toolId: "pain_wong_baker_faces",
      title: "Thang điểm Đau Gương mặt (Wong-Baker FACES / NRS 0–10)",
      tag: "Đánh giá Đau",
      keywords: "đau pain wong baker faces gương mặt nhăn nhó vas nrs mức độ đau giảm đau",
      abnText: "Đau TB / Nặng (≥ 4đ)",
      okText: "Không / Đau nhẹ (< 4đ)",
      onClick: "openPainFacesModal()"
    }
  ];

  const calcShortcuts = [
    { title: "eGFR (CKD-EPI 2021, EKFC, BSA thật) & CrCl", tag: "Thận", keywords: "egfr crcl creatinin cystatin c thận cockcroft gault", panel: "renal" },
    { title: "Điện giải & Thẩm thấu (Na+ hiệu chỉnh, Ca2+ hiệu chỉnh, Anion Gap, Osm)", tag: "Điện giải", keywords: "natri na+ glucose canxi ca2+ albumin anion gap áp lực thẩm thấu máu osmolality", panel: "elec" },
    { title: "Bù Natri (Adrogue–Madias) & Thiếu hụt nước tự do", tag: "Điện giải", keywords: "adrogue madias bù natri hạ natri tăng natri nước tự do free water deficit", panel: "sodium_rx" },
    { title: "QTc (Bazett / Fridericia / Framingham) & Huyết áp trung bình (MAP)", tag: "Tim mạch", keywords: "qtc bazett fridericia ecg điện tâm đồ map huyết áp trung bình hatb", panel: "qtc_map" },
    { title: "BMI, Cân nặng lý tưởng (IBW Devine) & Cân nặng hiệu chỉnh (AdjBW)", tag: "Dinh dưỡng", keywords: "bmi ibw adjbw cân nặng lý tưởng hiệu chỉnh béo phì vt", panel: "body" },
    { title: "Phân tích Dịch màng bụng (SAAG • SBP • Runyon)", tag: "Gan mật", keywords: "dịch màng bụng dịch báng cổ trướng saag sbp pmn runyon thủng tạng rỗng albumin protein ldh amylase", panel: "ascites" }
  ];

  const scaleRowsHtml = interactiveScales
    .map(s => {
      const meta = (rulePack.clinicalTools || []).find(t => t.id === s.toolId);
      const deletedSet = new Set(Array.isArray(rulePack.deletedToolIds) ? rulePack.deletedToolIds : []);
      if (deletedSet.has(s.toolId)) return null;
      return {
        ...s,
        title: (meta && meta.name) ? meta.name : s.title,
        tag: (meta && meta.diseaseTag) ? meta.diseaseTag : s.tag,
        keywords: `${(meta && meta.keywords) ? meta.keywords : ""} ${s.keywords || ""}`
      };
    })
    .filter(Boolean)
    .filter(s => matchesOrgan(s.tag, `${s.title} ${s.keywords}`) && (!q || matchText(s.title) || matchText(s.tag) || matchText(s.keywords)))
    .map(s => {
      const asm = pt ? getLatestAssessmentForTool(pt, s.toolId) : null;
      const isAbn = !!(asm && asm.isAbnormal);
      const badgeHtml = asm
        ? `<span class="short-tool-eval ${isAbn ? "eval-abn" : "eval-ok"}">${asm.scoreText} • ${isAbn ? s.abnText : s.okText}</span>`
        : `<span class="muted" style="font-size:12px;">Chưa đánh giá</span>`;
      return `
        <div class="short-tool-row ${isAbn ? "is-abnormal-eval" : ""}" onclick="${s.onClick}">
          <div class="short-tool-left">
            <span class="short-tool-title">${escapeHtmlBasic(s.title)}</span>
            ${badgeHtml}
          </div>
          <div class="short-tool-right" onclick="event.stopPropagation();">
            <span class="badge badge-info" style="font-size:10.5px;">${escapeHtmlBasic(s.tag)}</span>
            <button type="button" class="btn-xs" onclick="openEditToolModal('${s.toolId}')" title="Sửa công cụ">Sửa</button>
            <button type="button" class="btn-xs btn-danger" onclick="deleteToolWithConfirm('${s.toolId}')" title="Xóa công cụ">×</button>
          </div>
        </div>
      `;
    }).join("");

  const calcShortcutHtml = (q || organFilter !== "all") ? calcShortcuts
    .filter(c => matchesOrgan(c.tag, `${c.title} ${c.keywords}`) && (!q || matchText(c.title) || matchText(c.tag) || matchText(c.keywords)))
    .map(c => `
      <div class="short-tool-row" onclick="openCalcPanelFromList('${c.panel}')">
        <div class="short-tool-left">
          <span class="short-tool-title">${c.title}</span>
          <span class="muted" style="font-size:12px;">Mở trong tab Tính toán LS</span>
        </div>
        <div class="short-tool-right" onclick="event.stopPropagation();">
          <span class="badge badge-ok" style="font-size:11px;">${c.tag}</span>
        </div>
      </div>
    `).join("") : "";

  const toolsHtml = tools.map(t => {
    const latestAsm = pt ? getLatestAssessmentForTool(pt, t.id) : null;
    const isAbn = !!(latestAsm && latestAsm.isAbnormal);
    const evalBadgeHtml = latestAsm
      ? `<span class="short-tool-eval ${isAbn ? "eval-abn" : "eval-ok"}">${latestAsm.scoreText} • ${isAbn ? "Bất thường" : "Bình thường"}</span>`
      : `<span class="muted" style="font-size:12px;">Chưa đánh giá</span>`;

    return `
      <div class="short-tool-row ${isAbn ? "is-abnormal-eval" : ""}" onclick="openToolEvaluatorModal('${t.id}')">
        <div class="short-tool-left">
          <span class="short-tool-title">${t.name}</span>
          ${evalBadgeHtml}
        </div>
        <div class="short-tool-right" onclick="event.stopPropagation();">
          <button type="button" class="btn-xs" onclick="openEditToolModal('${t.id}')" title="Sửa công cụ">Sửa</button>
          <button type="button" class="btn-xs btn-danger" onclick="deleteToolWithConfirm('${t.id}')" title="Xóa công cụ">×</button>
        </div>
      </div>
    `;
  }).join("");

  listBox.innerHTML = (!scaleRowsHtml && !calcShortcutHtml && tools.length === 0)
    ? `<div class="muted" style="padding:14px 0;">Không tìm thấy công cụ phù hợp.</div>`
    : (scaleRowsHtml + calcShortcutHtml + toolsHtml);
}

function buildPatientClinicalFacts(pt) {
  if (!pt) return null;
  const age = Number(pt.age || 0);
  const sex = (pt.sex || "").toLowerCase();
  const latestV = (pt.vitals_history && pt.vitals_history[0]) || {};
  const sbp = Number(latestV.sbp || 0);
  const dbp = Number(latestV.dbp || 0);
  const hr = Number(latestV.hr || 0);
  const rr = Number(latestV.rr || 0);
  const spo2 = Number(latestV.spo2 || 0);

  const labMap = getLatestLabMap(pt);
  const getLabEntry = (...codes) => {
    for (const c of codes) {
      if (labMap[c]) return labMap[c];
      const up = String(c).toUpperCase();
      if (labMap[up]) return labMap[up];
    }
    if (typeof canonicalizeLabCode === "function") {
      const targetCanon = new Set(codes.map(c => canonicalizeLabCode(c)));
      for (const [k, it] of Object.entries(labMap)) {
        if (targetCanon.has(canonicalizeLabCode(k))) return it;
      }
    }
    return null;
  };
  const getLabNum = (...codes) => {
    const it = getLabEntry(...codes);
    if (!it) return NaN;
    const v = parseFloat(String(it.value).replace(",", "."));
    return isNaN(v) ? NaN : v;
  };
  const cr = getLabNum("CR", "CREA", "CREATININ");
  const egfr = getLabNum("EGFR");
  const ure = getLabNum("URE", "UREA");
  const hgb = getLabNum("HGB", "HB");
  const bilEntry = getLabEntry("BIL_T", "TBIL", "BIL_TP", "BILT");
  let bil = bilEntry ? parseFloat(String(bilEntry.value).replace(",", ".")) : NaN;
  if (!isNaN(bil) && /mg\/dl|mg%/i.test(String(bilEntry?.unit || ""))) {
    bil = Math.round(bil * 17.1 * 10) / 10;
  }
  const albEntry = getLabEntry("ALB", "ALBUMIN", "ALB_M");
  let alb = albEntry ? parseFloat(String(albEntry.value).replace(",", ".")) : NaN;
  if (!isNaN(alb) && /g\/dl|g%/i.test(String(albEntry?.unit || ""))) {
    alb = Math.round(alb * 10 * 10) / 10;
  }
  const inr = getLabNum("INR", "PT_INR");
  const plt = getLabNum("PLT");
  const trop = getLabNum("TROPONIN", "TROP_I", "TROP_T");
  const wt = Number(pt.weight_kg || latestV.weight || 0);
  const ht = Number(pt.height_cm || latestV.height || 0);
  const bmi = (wt > 0 && ht > 0) ? (wt / Math.pow(ht / 100, 2)) : NaN;

  const dxTexts = [
    ...(pt.diagnoses || []).map(d => formatDiagnosisLineText(d)),
    ...(ensureCurrentDiagnoses(pt) || []).map(d => formatDiagnosisLineText(d))
  ].join(" | ").toLowerCase();

  const histTexts = [
    pt.other_history_text || "",
    ...(pt.history_tags || []).map(h => h.label || ""),
    pt.detailed_hpi || "",
    pt.custom_chief_complaint || "",
    ...(pt.problems || []).map(p => `${p.title || ""} ${p.note || ""}`)
  ].join(" | ").toLowerCase();

  const allText = `${dxTexts} | ${histTexts}`;
  const hasAny = (keywords) => keywords.some(kw => allText.includes(kw));

  const hasHTN = hasAny(["tăng huyết áp", "tha", "hypertension", "htn"]);
  const hasHF = hasAny(["suy tim", "heart failure", "lvef", "hfref", "hfpef", "nyha"]);
  const hasDM = hasAny(["đái tháo đường", "đtđ", "tiểu đường", "diabetes", "dm2", "hba1c"]);
  const hasStroke = hasAny(["đột quỵ", "nhồi máu não", "xuất huyết não", "tia", "tai biến mạch máu não", "stroke", "thuyên tắc hệ thống"]);
  const hasVascular = hasAny(["mạch vành", "nhồi máu cơ tim", "nmct", "đặt stent", "bệnh động mạch ngoại biên", "xơ vữa", "cad", "pad"]);
  const hasCKD = hasAny(["bệnh thận mạn", "suy thận", "ckd", "lọc máu", "ghép thận"]) || (!isNaN(cr) && cr > 200) || (!isNaN(egfr) && egfr < 60);
  const hasSevereRenal = hasAny(["lọc máu", "ghép thận", "suy thận giai đoạn cuối"]) || (!isNaN(cr) && cr > 200);
  const hasCirrhosis = hasAny(["xơ gan", "cirrhosis", "suy gan", "viêm gan mạn", "cổ trướng", "dịch báng"]);
  const hasBleedHistory = hasAny(["xuất huyết tiêu hóa", "xhth", "nôn ra máu", "phân đen", "chảy máu", "thiếu máu"]);
  const giNote = ((pt.organ_notes && pt.organ_notes.gi) || "").toLowerCase();
  const neuroNote = ((pt.organ_notes && pt.organ_notes.neuro) || "").toLowerCase();
  const roundText = (Array.isArray(pt.round_notes) ? pt.round_notes.map(r => `${r.note || ""} ${r.assessment || ""}`).join(" ") : "").toLowerCase();
  const clinicalCombined = `${allText} | ${giNote} | ${neuroNote} | ${roundText}`;
  const hasPositivePhrase = (text, keywords) => keywords.some(kw => {
    const idx = text.indexOf(kw);
    if (idx === -1) return false;
    const prefix = text.slice(Math.max(0, idx - 22), idx);
    return !/(không|chưa|ko|k)\s*(có|ghi nhận|thấy|bị)?\s*$/.test(prefix);
  });
  const hasDelirium = hasPositivePhrase(clinicalCombined, ["lú lẫn", "lơ mơ", "rối loạn tri giác", "hôn mê", "bệnh não gan"]);
  const hasAscites = hasPositivePhrase(clinicalCombined, ["cổ trướng", "dịch báng", "báng bụng", "dịch ổ bụng", "dịch màng bụng", "gõ đục vùng thấp", "ascites"]);
  const hasPleuralEffusion = hasAny(["tràn dịch màng phổi", "hội chứng 3 giảm"]);
  const hasMelena = hasAny(["phân đen", "melena"]);
  const hasSyncope = hasAny(["ngất", "syncope"]);
  const hasCancer = hasAny(["ung thư", "carcinoma", "hcc", "u ác", "ác tính", "k gan", "k phổi", "hóa trị", "xạ trị"]);
  const hasInfection = hasAny(["nhiễm trùng", "nhiễm khuẩn", "viêm phổi", "sepsis", "nhiễm trùng tiểu", "viêm mô tế bào", "nhiễm khuẩn huyết"]);
  const hasCOPD = hasAny(["copd", "bệnh phổi tắc nghẽn", "hen phế quản", "suy hô hấp"]);
  const hasVTE = hasAny(["huyết khối tĩnh mạch", "dvt", "thuyên tắc phổi", "tắc mạch phổi"]);
  const hasUlcer = hasAny(["loét dạ dày", "loét tá tràng", "loét dd-tt"]);

  const ordersText = (pt.orders || [])
    .filter(o => o.status !== "stopped")
    .map(o => `${o.drugName || ""} ${o.regimen || ""}`)
    .join(" | ")
    .toLowerCase();
  const hasAntiplateletOrNsaid = hasAny(["aspirin", "clopidogrel", "ticagrelor", "nsaid", "ibuprofen", "meloxicam", "celecoxib", "diclofenac"]) ||
    ["aspirin", "clopidogrel", "ticagrelor", "nsaid", "ibuprofen", "meloxicam", "celecoxib", "diclofenac"].some(k => ordersText.includes(k));

  return {
    age, sex, sbp, dbp, hr, rr, spo2, bmi,
    cr, egfr, ure, hgb, plt, trop, bil, alb, inr,
    hasHTN, hasHF, hasDM, hasStroke, hasVascular,
    hasCKD, hasSevereRenal, hasCirrhosis, hasBleedHistory,
    hasDelirium, hasAscites, hasPleuralEffusion, hasMelena, hasSyncope,
    hasCancer, hasInfection, hasCOPD, hasVTE, hasUlcer,
    hasAntiplateletOrNsaid, allText
  };
}

function autoDetectToolCheckedIndices(pt, tool) {
  const f = buildPatientClinicalFacts(pt);
  if (!f || !tool) return { indices: [], reasons: [] };
  const items = normalizeChecklistItems(tool.checklistItems, tool.fields);
  const autoIdx = new Set();
  const reasons = [];

  const addMatch = (idx, reason) => {
    if (idx >= 0 && idx < items.length && !autoIdx.has(idx)) {
      autoIdx.add(idx);
      if (reason) reasons.push(reason);
    }
  };

  if (tool.id === "cv_cha2ds2_va_esc2024") {
    if (f.hasHF) addMatch(0, "Suy tim/Rối loạn CN thất trái");
    if (f.hasHTN) addMatch(1, "Tiền sử Tăng huyết áp");
    if (f.age >= 75) {
      addMatch(2, `Tuổi ${f.age} (≥ 75T)`);
    } else if (f.age >= 65) {
      addMatch(6, `Tuổi ${f.age} (65–74T)`);
    }
    if (f.hasDM) addMatch(3, "Đái tháo đường");
    if (f.hasStroke) addMatch(4, "Tiền sử Đột quỵ/TIA");
    if (f.hasVascular) addMatch(5, "Bệnh mạch máu");
  } else if (tool.id === "cv_has_bled_score") {
    if (f.sbp > 160) addMatch(0, `HATT ${f.sbp} mmHg (> 160)`);
    if (f.hasSevereRenal) addMatch(1, "Rối loạn chức năng thận");
    if (f.hasCirrhosis || (!isNaN(f.bil) && f.bil > 34)) addMatch(2, "Rối loạn chức năng gan");
    if (f.hasStroke) addMatch(3, "Tiền sử đột quỵ");
    if (f.hasBleedHistory || (!isNaN(f.hgb) && f.hgb < 100)) addMatch(4, "Tiền sử chảy máu / thiếu máu");
    if (f.age > 65) addMatch(6, `Tuổi ${f.age} (> 65T)`);
    if (f.hasAntiplateletOrNsaid) addMatch(7, "Dùng thuốc kháng kết tập tiểu cầu / NSAID");
  } else if (tool.id === "gi_child_pugh_score") {
    if (!isNaN(f.bil)) {
      if (f.bil > 50) addMatch(0, `Bilirubin ${f.bil} µmol/L (> 50: 3đ)`);
      else if (f.bil >= 34) addMatch(0, `Bilirubin ${f.bil} µmol/L (34–50: 2đ)`);
    }
    if (!isNaN(f.alb)) {
      if (f.alb < 28) addMatch(1, `Albumin ${f.alb} g/L (< 28: 3đ)`);
      else if (f.alb <= 35) addMatch(1, `Albumin ${f.alb} g/L (28–35: 2đ)`);
    }
    if (!isNaN(f.inr) && f.inr >= 1.7) addMatch(2, `INR ${f.inr}`);
    if (f.hasAscites) addMatch(3, "Có báng bụng / dịch báng");
    if (f.hasDelirium) addMatch(4, "Dấu hiệu bệnh não gan / lơ mơ");
  } else if (tool.id === "gi_bisap_pancreatitis") {
    if (!isNaN(f.ure) && f.ure > 8.9) addMatch(0, `Ure ${f.ure} mmol/L (> 8.9)`);
    if (f.hasDelirium) addMatch(1, "Suy giảm tri giác");
    if (f.age > 60) addMatch(3, `Tuổi ${f.age} (> 60T)`);
    if (f.hasPleuralEffusion) addMatch(4, "Tràn dịch màng phổi");
  } else if (tool.id === "gi_gbs_upper_bleed") {
    if (!isNaN(f.ure) && f.ure >= 6.5) addMatch(0, `Ure ${f.ure} mmol/L`);
    if (!isNaN(f.hgb)) {
      if (f.sex === "nam" && f.hgb < 130) addMatch(1, `Hb nam ${f.hgb} g/L`);
      if (f.sex === "nữ" && f.hgb < 120) addMatch(2, `Hb nữ ${f.hgb} g/L`);
    }
    if (f.sbp > 0 && f.sbp < 110) addMatch(3, `HATT ${f.sbp} mmHg`);
    if (f.hr >= 100 || f.hasMelena || f.hasSyncope) addMatch(4, "Mạch ≥ 100 / phân đen / ngất");
    if (f.hasCirrhosis || f.hasHF) addMatch(5, "Bệnh gan / suy tim");
  } else if (tool.id === "resp_curb65_dyspnea") {
    if (f.hasDelirium) addMatch(0, "Lú lẫn cấp tính");
    if (!isNaN(f.ure) && f.ure > 7) addMatch(1, `Ure ${f.ure} mmol/L (> 7)`);
    if (f.rr >= 30) addMatch(2, `Nhịp thở ${f.rr} l/ph (≥ 30)`);
    if ((f.sbp > 0 && f.sbp < 90) || (f.dbp > 0 && f.dbp <= 60)) addMatch(3, `HA ${f.sbp}/${f.dbp} mmHg`);
    if (f.age >= 65) addMatch(4, `Tuổi ${f.age} (≥ 65T)`);
  } else if (tool.id === "icu_qsofa_sepsis") {
    if (f.rr >= 22) addMatch(0, `Nhịp thở ${f.rr} l/ph (≥ 22)`);
    if (f.hasDelirium) addMatch(1, "Thay đổi tri giác");
    if (f.sbp > 0 && f.sbp <= 100) addMatch(2, `HATT ${f.sbp} mmHg (≤ 100)`);
  } else if (tool.id === "ger_jh_fall_risk_tug") {
    if (f.age >= 70) addMatch(1, `Tuổi ${f.age} (≥ 70T)`);
  } else if (tool.id === "vte_padua_score") {
    if (f.hasCancer) addMatch(0, "Ung thư đang hoạt động");
    if (f.hasVTE) addMatch(1, "Tiền sử VTE");
    if (f.age >= 70) addMatch(5, `Tuổi ${f.age} (≥ 70T)`);
    if (f.hasHF || f.hasCOPD) addMatch(6, "Suy tim / suy hô hấp");
    if (f.hasStroke) addMatch(7, "Đột quỵ / bệnh lý mạch vành cấp");
    if (f.hasInfection) addMatch(8, "Nhiễm trùng cấp");
    if (!isNaN(f.bmi) && f.bmi >= 30) addMatch(9, `BMI ${f.bmi.toFixed(1)} (≥ 30)`);
  } else if (tool.id === "vte_improve_bleed_score") {
    if (f.hasUlcer) addMatch(0, "Loét dạ dày–tá tràng");
    if (f.hasBleedHistory || f.hasMelena) addMatch(1, "Tiền sử chảy máu gần đây");
    if (!isNaN(f.plt) && f.plt < 50) addMatch(2, `Tiểu cầu ${f.plt} G/L (< 50)`);
    if (f.age >= 85) addMatch(3, `Tuổi ${f.age} (≥ 85T)`);
    else if (f.age >= 40) addMatch(10, `Tuổi ${f.age} (40–84T)`);
    if (!isNaN(f.inr) && f.inr > 1.5) addMatch(4, `INR ${f.inr} (> 1.5)`);
    if (!isNaN(f.egfr) && f.egfr < 30) addMatch(5, `eGFR ${f.egfr} (< 30)`);
    else if (!isNaN(f.egfr) && f.egfr < 60) addMatch(12, `eGFR ${f.egfr} (30–59)`);
    if (f.hasCancer) addMatch(9, "Ung thư đang hoạt động");
    if (f.sex === "nam") addMatch(11, "Giới nam");
  } else if (tool.id === "cv_spesi_score") {
    if (f.age > 80) addMatch(0, `Tuổi ${f.age} (> 80T)`);
    if (f.hasCancer) addMatch(1, "Tiền sử ung thư");
    if (f.hasHF || f.hasCOPD) addMatch(2, "Bệnh tim phổi mạn");
    if (f.hr >= 110) addMatch(3, `Mạch ${f.hr} l/ph (≥ 110)`);
    if (f.sbp > 0 && f.sbp < 100) addMatch(4, `HATT ${f.sbp} mmHg (< 100)`);
    if (f.spo2 > 0 && f.spo2 < 90) addMatch(5, `SpO₂ ${f.spo2}% (< 90%)`);
  } else {
    items.forEach((it, idx) => {
      const lbl = (it.label || "").toLowerCase();
      if ((lbl.includes("tăng huyết áp") || lbl.includes("tha")) && f.hasHTN) addMatch(idx, "Tăng huyết áp");
      if (lbl.includes("đột quỵ") && f.hasStroke) addMatch(idx, "Tiền sử đột quỵ");
      if ((lbl.includes("đái tháo đường") || lbl.includes("đtđ")) && f.hasDM) addMatch(idx, "Đái tháo đường");
      if (lbl.includes("suy tim") && f.hasHF) addMatch(idx, "Suy tim");
      if (lbl.includes("thận") && f.hasCKD) addMatch(idx, "Bệnh thận mạn / giảm eGFR");
      if (lbl.includes("xơ gan") && f.hasCirrhosis) addMatch(idx, "Xơ gan");
      if (lbl.includes("tuổi ≥ 75") && f.age >= 75) addMatch(idx, `Tuổi ${f.age}`);
      if ((lbl.includes("tuổi ≥ 65") || lbl.includes("tuổi > 65")) && f.age >= 65) addMatch(idx, `Tuổi ${f.age}`);
    });
  }

  return { indices: Array.from(autoIdx), reasons };
}

function autoDetectChildPughChoices(pt) {
  const f = buildPatientClinicalFacts(pt);
  const choices = { bil: 1, alb: 1, inr: 1, ascites: 1, encephalopathy: 1 };
  const reasons = [];

  if (!isNaN(f.bil)) {
    if (f.bil > 50) { choices.bil = 3; reasons.push(`Bilirubin ${f.bil} µmol/L (> 50 → 3đ)`); }
    else if (f.bil >= 34) { choices.bil = 2; reasons.push(`Bilirubin ${f.bil} µmol/L (34–50 → 2đ)`); }
    else { choices.bil = 1; reasons.push(`Bilirubin ${f.bil} µmol/L (< 34 → 1đ)`); }
  }
  if (!isNaN(f.alb)) {
    if (f.alb < 28) { choices.alb = 3; reasons.push(`Albumin ${f.alb} g/L (< 28 → 3đ)`); }
    else if (f.alb <= 35) { choices.alb = 2; reasons.push(`Albumin ${f.alb} g/L (28–35 → 2đ)`); }
    else { choices.alb = 1; reasons.push(`Albumin ${f.alb} g/L (> 35 → 1đ)`); }
  }
  if (!isNaN(f.inr)) {
    if (f.inr > 2.3) { choices.inr = 3; reasons.push(`INR ${f.inr} (> 2.3 → 3đ)`); }
    else if (f.inr >= 1.7) { choices.inr = 2; reasons.push(`INR ${f.inr} (1.7–2.3 → 2đ)`); }
    else { choices.inr = 1; reasons.push(`INR ${f.inr} (< 1.7 → 1đ)`); }
  }
  if (f.hasAscites) {
    choices.ascites = 2;
    reasons.push("Có báng bụng (mặc định mức nhẹ 2đ — chỉnh nếu căng/nhiều)");
  }
  if (f.hasDelirium) {
    choices.encephalopathy = 2;
    reasons.push("Có dấu hiệu bệnh não gan / lơ mơ (mặc định độ I–II 2đ)");
  }
  return { choices, reasons };
}

function autoDetectDomainChoices(pt, tool) {
  const f = buildPatientClinicalFacts(pt);
  const choices = {};
  const reasons = [];
  if (!f || !tool || !Array.isArray(tool.domains)) return { choices, reasons };
  tool.domains.forEach(dom => {
    const opts = dom.options || [];
    if (opts.length) choices[dom.key] = opts[0].points;
  });
  if (tool.id === "cv_heart_score") {
    if (f.age >= 65) { choices.age = 2; reasons.push(`Tuổi ${f.age} (≥ 65T: 2đ)`); }
    else if (f.age >= 45) { choices.age = 1; reasons.push(`Tuổi ${f.age} (45–64T: 1đ)`); }
    else if (f.age > 0) { choices.age = 0; }
    const rfCount = [f.hasHTN, f.hasDM, f.hasVascular].filter(Boolean).length;
    if (f.hasVascular || f.hasStroke) { choices.risk = 2; reasons.push("Bệnh mạch máu xơ vữa (2đ)"); }
    else if (rfCount >= 1) { choices.risk = 1; reasons.push("Có yếu tố nguy cơ tim mạch (1đ)"); }
    if (!isNaN(f.trop)) {
      if (f.trop > 42) { choices.troponin = 2; reasons.push(`Troponin ${f.trop} (> 3× ULN: 2đ)`); }
      else if (f.trop > 14) { choices.troponin = 1; reasons.push(`Troponin ${f.trop} (1–3× ULN: 1đ)`); }
    }
  } else if (tool.id === "neuro_abcd2_score") {
    if (f.age >= 60) { choices.age = 1; reasons.push(`Tuổi ${f.age} (≥ 60T: 1đ)`); }
    if (f.sbp >= 140 || f.dbp >= 90) { choices.bp = 1; reasons.push(`HA ${f.sbp}/${f.dbp} (≥ 140/90: 1đ)`); }
    if (f.hasDM) { choices.diabetes = 1; reasons.push("Đái tháo đường (1đ)"); }
  } else if (tool.id === "ger_mna_sf") {
    if (!isNaN(f.bmi)) {
      if (f.bmi >= 23) { choices.bmi = 3; reasons.push(`BMI ${f.bmi.toFixed(1)} (≥ 23: 3đ)`); }
      else if (f.bmi >= 21) { choices.bmi = 2; reasons.push(`BMI ${f.bmi.toFixed(1)} (21–23: 2đ)`); }
      else if (f.bmi >= 19) { choices.bmi = 1; reasons.push(`BMI ${f.bmi.toFixed(1)} (19–21: 1đ)`); }
      else { choices.bmi = 0; reasons.push(`BMI ${f.bmi.toFixed(1)} (< 19: 0đ)`); }
    }
  }
  return { choices, reasons };
}

function getChildPughClassInfo(score) {
  if (score >= 10) {
    return {
      cls: "C",
      badgeClass: "badge-danger",
      title: "Child-Pugh C (10–15 điểm): Xơ gan mất bù nặng",
      detail: "Tiên lượng sống 1 năm ~45%, 2 năm ~35% • Nguy cơ biến chứng và tử vong rất cao."
    };
  }
  if (score >= 7) {
    return {
      cls: "B",
      badgeClass: "badge-warn",
      title: "Child-Pugh B (7–9 điểm): Xơ gan mất bù mức độ vừa",
      detail: "Tiên lượng sống 1 năm ~80%, 2 năm ~60% • Cần theo dõi sát, chỉnh liều thuốc chuyển hóa qua gan."
    };
  }
  return {
    cls: "A",
    badgeClass: "badge-ok",
    title: "Child-Pugh A (5–6 điểm): Xơ gan còn bù",
    detail: "Tiên lượng sống 1 năm ~100%, 2 năm ~85% • Tiếp tục điều trị nguyên nhân và tầm soát biến chứng."
  };
}

function getPsiPortClassInfo(totalScore, ageVal, hasAnyFactor) {
  const age = Number(ageVal || 0);
  if (age > 0 && age <= 50 && !hasAnyFactor) {
    return {
      cls: "I",
      title: "PSI Class I — Nguy cơ rất thấp (Tử vong 30 ngày: 0.1–0.4%)",
      detail: "Tuổi ≤ 50, không bệnh đồng mắc & không có dấu hiệu bất thường → Phù hợp điều trị ngoại trú nếu SpO₂ ổn, ăn uống được & có người theo dõi. [Fine 1997; ATS/IDSA 2019]",
      badgeClass: "badge-ok",
      isAbnormal: false
    };
  }
  if (totalScore <= 70) {
    return {
      cls: "II",
      title: "PSI Class II — Nguy cơ thấp (≤ 70 điểm; Tử vong 30 ngày: 0.6–0.7%)",
      detail: "Tổng điểm ≤ 70 → Phù hợp điều trị ngoại trú (kháng sinh uống) nếu lâm sàng & hoàn cảnh xã hội an toàn; tái khám sau 48–72 giờ. [Fine 1997; ATS/IDSA 2019]",
      badgeClass: "badge-ok",
      isAbnormal: false
    };
  }
  if (totalScore <= 90) {
    return {
      cls: "III",
      title: "PSI Class III — Nguy cơ trung bình thấp (71–90 điểm; Tử vong 30 ngày: 0.9–2.8%)",
      detail: "Cân nhắc theo dõi ngắn hạn tại viện hoặc điều trị ngoại trú giám sát chặt tùy lâm sàng & SpO₂. [Fine 1997; ATS/IDSA 2019]",
      badgeClass: "badge-warn",
      isAbnormal: true
    };
  }
  if (totalScore <= 130) {
    return {
      cls: "IV",
      title: "PSI Class IV — Nguy cơ trung bình cao (91–130 điểm; Tử vong 30 ngày: 8.2–9.3%)",
      detail: "Khuyến cáo nhập viện điều trị nội trú bằng kháng sinh tĩnh mạch & theo dõi sát. [Fine 1997; ATS/IDSA 2019; BYT QĐ 2147/2026]",
      badgeClass: "badge-danger",
      isAbnormal: true
    };
  }
  return {
    cls: "V",
    title: "PSI Class V — Nguy cơ cao (> 130 điểm; Tử vong 30 ngày: 27–31%)",
    detail: "Nhập viện điều trị nội trú tích cực; rà soát tiêu chuẩn nhập ICU (ATS/IDSA / SMART-COP). [Fine 1997; ATS/IDSA 2019; BYT QĐ 2147/2026]",
    badgeClass: "badge-danger",
    isAbnormal: true
  };
}

function autoDetectPsiPortIndices(pt, tool) {
  const f = buildPatientClinicalFacts(pt);
  if (!f || !tool) return { indices: [], reasons: [] };
  const items = normalizeChecklistItems(tool.checklistItems, tool.fields);
  const autoIdx = new Set();
  const reasons = [];
  items.forEach((it, idx) => {
    const lbl = String(it.label || "").toLowerCase();
    const match = (cond, msg) => { if (cond && !autoIdx.has(idx)) { autoIdx.add(idx); reasons.push(msg); } };
    match(lbl.includes("ung thư") && f.hasCancer, "Bệnh lý ung thư");
    match(lbl.includes("bệnh gan") && f.hasCirrhosis, "Bệnh gan / xơ gan");
    match(lbl.includes("suy tim") && f.hasHF, "Suy tim");
    match(lbl.includes("mạch máu não") && f.hasStroke, "Bệnh mạch máu não / đột quỵ");
    match(lbl.includes("bệnh thận") && f.hasCKD, "Bệnh thận mạn");
    match((lbl.includes("tri giác") || lbl.includes("lú lẫn")) && f.hasDelirium, "Rối loạn tri giác / lú lẫn");
    match(lbl.includes("nhịp thở") && f.rr >= 30, `Nhịp thở ${f.rr} l/p`);
    match(lbl.includes("tâm thu") && f.sbp > 0 && f.sbp < 90, `HATT ${f.sbp} mmHg`);
    match(lbl.includes("mạch") && f.hr >= 125, `Mạch ${f.hr} l/p`);
    match(lbl.includes("ure") && f.ure >= 11, `Ure ${f.ure} mmol/L`);
    match((lbl.includes("spo₂") || lbl.includes("spo2")) && f.spo2 > 0 && f.spo2 < 90, `SpO₂ ${f.spo2}%`);
    match(lbl.includes("tràn dịch màng phổi") && f.hasPleuralEffusion, "Tràn dịch màng phổi");
  });
  return { indices: Array.from(autoIdx), reasons };
}

function openToolEvaluatorModal(toolId) {
  const isScratchpad = !!uiState.isStandaloneToolsMode;
  const pt = isScratchpad ? null : getCurrentPatient();
  const t = (rulePack.clinicalTools || []).find(item => item.id === toolId);
  if (!t) return;

  const isChildPugh = t.type === "cirrhosis_child_pugh" && Array.isArray(t.childPughDomains);
  const isPsiPort = t.type === "psi_port";
  const isDomainSelect = t.type === "domain_select" && Array.isArray(t.domains);
  const isStageClass = t.type === "stage_classification" && Array.isArray(t.stageOptions);
  const prevAsm = pt ? getLatestAssessmentForTool(pt, t.id) : null;
  let bodyHtml = "";
  let autoDetected = { indices: [], reasons: [] };

  if (isChildPugh) {
    const cpAuto = pt ? autoDetectChildPughChoices(pt) : { choices: { bil: 1, alb: 1, inr: 1, ascites: 1, encephalopathy: 1 }, reasons: [] };
    autoDetected = cpAuto;
    const savedChoices = (prevAsm && prevAsm.childPughChoices) ? prevAsm.childPughChoices : {};
    bodyHtml = `
      <div id="toolEvalChildPughBox" style="display:flex; flex-direction:column; gap:10px;">
        ${t.childPughDomains.map(dom => {
          const activePts = Number(savedChoices[dom.key] || cpAuto.choices[dom.key] || 1);
          return `
            <div class="prob-item" style="background:#fff; margin:0; padding:10px;">
              <div style="font-weight:700; color:#0b2545; margin-bottom:6px;">${dom.label}</div>
              <div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:6px;">
                ${dom.options.map(opt => `
                  <label style="display:flex; align-items:flex-start; gap:6px; padding:7px 8px; border:1px solid var(--border); border-radius:8px; cursor:pointer; background:var(--surface-2); font-size:12.5px; margin:0;">
                    <input type="radio" name="cp_${dom.key}" class="cp-radio" data-domain="${dom.key}" value="${opt.points}" ${activePts === opt.points ? "checked" : ""} onchange="recalcToolModalPreview('${t.id}')" style="width:auto; min-height:auto; margin-top:2px;" />
                    <span><strong>${opt.points}đ:</strong> ${opt.label}</span>
                  </label>
                `).join("")}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  } else if (isPsiPort) {
    const psiAuto = pt ? autoDetectPsiPortIndices(pt, t) : { indices: [], reasons: [] };
    autoDetected = psiAuto;
    const savedSet = new Set(Array.isArray(prevAsm?.checkedIndices) ? prevAsm.checkedIndices : psiAuto.indices);
    const items = normalizeChecklistItems(t.checklistItems, t.fields);
    const defAge = prevAsm?.psiAge !== undefined ? prevAsm.psiAge : (pt?.age ? Number(pt.age) : "");
    const defSex = prevAsm?.psiSex || ((pt?.sex || "").toLowerCase().includes("nữ") ? "Nữ" : "Nam");
    bodyHtml = `
      <div id="toolEvalPsiBox" style="display:flex; flex-direction:column; gap:10px;">
        <div class="prob-item" style="background:#f8fafc; margin:0; padding:10px; border:1px solid #cbd5e1;">
          <div style="font-weight:700; color:#0b2545; margin-bottom:6px;">Thông số nhân khẩu học (Tự cộng vào tổng điểm PSI)</div>
          <div class="grid-2">
            <div>
              <label>Tuổi (năm)</label>
              <input type="number" id="psiAgeInput" min="0" max="130" value="${defAge}" placeholder="VD: 68" oninput="recalcToolModalPreview('${t.id}')" />
            </div>
            <div>
              <label>Giới tính (Nam: +tuổi | Nữ: +tuổi − 10)</label>
              <select id="psiSexInput" onchange="recalcToolModalPreview('${t.id}')">
                <option value="Nam" ${defSex === "Nam" ? "selected" : ""}>Nam (+tuổi)</option>
                <option value="Nữ" ${defSex === "Nữ" ? "selected" : ""}>Nữ (+tuổi − 10)</option>
              </select>
            </div>
          </div>
        </div>
        <div id="toolEvalChecklistBox" style="display:flex; flex-direction:column; gap:6px;">
          ${items.map((it, idx) => `
            <label style="display:flex; align-items:flex-start; gap:8px; padding:7px 9px; border:1px solid var(--border); border-radius:8px; cursor:pointer; background:var(--surface-2); font-size:13px; margin:0;">
              <input type="checkbox" class="eval-chk" data-idx="${idx}" data-pts="${Number(it.points || 0)}" ${savedSet.has(idx) ? "checked" : ""} onchange="recalcToolModalPreview('${t.id}')" style="width:auto; min-height:auto; margin-top:2px;" />
              <span style="flex:1;">${escapeHtmlBasic(it.label)}</span>
            </label>
          `).join("")}
        </div>
      </div>
    `;
  } else if (isDomainSelect) {
    const domAuto = pt ? autoDetectDomainChoices(pt, t) : { choices: {}, reasons: [] };
    autoDetected = domAuto;
    const savedChoices = (prevAsm && prevAsm.domainChoices) ? prevAsm.domainChoices : {};
    bodyHtml = `
      <div id="toolEvalDomainsBox" style="display:flex; flex-direction:column; gap:10px;">
        ${t.domains.map(dom => {
          const fallbackPts = dom.options?.[0]?.points ?? 0;
          const activePts = savedChoices[dom.key] !== undefined
            ? Number(savedChoices[dom.key])
            : (domAuto.choices[dom.key] !== undefined ? Number(domAuto.choices[dom.key]) : Number(fallbackPts));
          return `
            <div class="prob-item" style="background:#fff; margin:0; padding:10px;">
              <div style="font-weight:700; color:#0b2545; margin-bottom:6px;">${escapeHtmlBasic(dom.label)}</div>
              <div style="display:flex; flex-direction:column; gap:6px;">
                ${(dom.options || []).map(opt => `
                  <label style="display:flex; align-items:flex-start; gap:8px; padding:7px 9px; border:1px solid var(--border); border-radius:8px; cursor:pointer; background:var(--surface-2); font-size:13px; margin:0;">
                    <input type="radio" name="dom_${escapeHtmlBasic(dom.key)}" class="dom-radio" data-domain="${escapeHtmlBasic(dom.key)}" value="${opt.points}" ${activePts === Number(opt.points) ? "checked" : ""} onchange="recalcToolModalPreview('${t.id}')" style="width:auto; min-height:auto; margin-top:2px;" />
                    <span><strong>${opt.points}đ:</strong> ${escapeHtmlBasic(opt.label)}</span>
                  </label>
                `).join("")}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  } else if (isStageClass) {
    const savedCode = prevAsm?.stageCode || "";
    bodyHtml = `
      <div id="toolEvalStageBox" style="display:flex; flex-direction:column; gap:8px;">
        ${t.stageOptions.map((st, idx) => {
          const checked = savedCode ? (st.code === savedCode) : (idx === 0);
          return `
            <label class="prob-item" style="display:flex; align-items:flex-start; gap:10px; background:#fff; margin:0; padding:10px; cursor:pointer;">
              <input type="radio" name="stage_choice" class="stage-radio" value="${escapeHtmlBasic(st.code)}" data-idx="${idx}" ${checked ? "checked" : ""} onchange="recalcToolModalPreview('${t.id}')" style="width:auto; min-height:auto; margin-top:4px;" />
              <div style="flex:1;">
                <div style="font-weight:700; color:#0b2545; font-size:14px;">${escapeHtmlBasic(st.label || st.code)}</div>
                ${st.criteria ? `<div style="font-size:12.5px; color:#334155; margin-top:3px;"><strong>Tiêu chuẩn:</strong> ${escapeHtmlBasic(st.criteria)}</div>` : ""}
                ${st.management ? `<div style="font-size:12.5px; color:#0369a1; margin-top:3px;"><strong>Hướng xử trí:</strong> ${escapeHtmlBasic(st.management)}</div>` : ""}
              </div>
            </label>
          `;
        }).join("")}
      </div>
    `;
  } else {
    const items = normalizeChecklistItems(t.checklistItems, t.fields);
    autoDetected = pt ? autoDetectToolCheckedIndices(pt, t) : { indices: [], reasons: [] };
    const mergedIndices = new Set([
      ...(prevAsm && Array.isArray(prevAsm.checkedIndices) ? prevAsm.checkedIndices : []),
      ...autoDetected.indices
    ]);
    bodyHtml = `
      <div id="toolEvalChecklistBox">
        ${items.map((it, idx) => `
          <label class="check-item-row">
            <input type="checkbox" class="eval-chk" data-pts="${Number(it.points || 1)}" data-idx="${idx}" ${mergedIndices.has(idx) ? "checked" : ""} onchange="recalcToolModalPreview('${t.id}')" />
            <span style="flex:1;">${it.label}</span>
          </label>
        `).join("")}
      </div>
    `;
  }

  const autoBannerHtml = autoDetected.reasons.length
    ? `<div class="alert-box alert-info" style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <div>
          <strong>⚡ Đã tự động lấy dữ liệu từ hồ sơ (${autoDetected.reasons.length} mục):</strong>
          <span>${autoDetected.reasons.join(" • ")}</span>
        </div>
        <button type="button" class="btn-xs" onclick="reapplyAutoDetectToToolModal('${t.id}')">↻ Lấy lại tự động</button>
      </div>`
    : `<div style="display:flex; justify-content:flex-end; margin-bottom:8px;">
        <button type="button" class="btn-xs" onclick="reapplyAutoDetectToToolModal('${t.id}')">⚡ Lấy dữ liệu tự động từ hồ sơ</button>
      </div>`;

  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <div>
        <strong>${t.name}</strong>
        <div class="muted">${t.diseaseTag || "Công cụ lâm sàng"}</div>
      </div>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>

    ${autoBannerHtml}
    ${bodyHtml}

    <div id="toolEvalLivePreview" class="calc-result-box"></div>

    ${isScratchpad ? `
      <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="btn-primary" style="flex:1;" onclick="openStandaloneToolsModal()">← Quay lại Bộ công cụ nháp</button>
      </div>
    ` : `
      <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="btn-primary" style="flex:1;" onclick="saveToolAssessmentToPatient('${t.id}', false)">Lưu kết quả</button>
        <button type="button" class="btn-danger" style="flex:1;" onclick="saveToolAssessmentToPatient('${t.id}', true)">Lưu &amp; Gắn bất thường lên Tổng quan</button>
      </div>
    `}
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  recalcToolModalPreview(toolId);
}

function reapplyAutoDetectToToolModal(toolId) {
  const pt = getCurrentPatient();
  const t = (rulePack.clinicalTools || []).find(item => item.id === toolId);
  if (!pt || !t) return;
  if (t.type === "cirrhosis_child_pugh" && Array.isArray(t.childPughDomains)) {
    const cpAuto = autoDetectChildPughChoices(pt);
    Object.entries(cpAuto.choices).forEach(([domKey, pts]) => {
      const radio = document.querySelector(`#toolEvalChildPughBox input[name="cp_${domKey}"][value="${pts}"]`);
      if (radio) radio.checked = true;
    });
    recalcToolModalPreview(toolId);
    showToast(cpAuto.reasons.length
      ? `Đã tự động điền ${cpAuto.reasons.length} thông số Child-Pugh từ hồ sơ`
      : "Chưa phát hiện dữ liệu Bilirubin/Albumin/INR trong hồ sơ");
    return;
  }
  if (t.type === "domain_select" && Array.isArray(t.domains)) {
    const domAuto = autoDetectDomainChoices(pt, t);
    Object.entries(domAuto.choices).forEach(([domKey, pts]) => {
      const radio = document.querySelector(`#toolEvalDomainsBox input[name="dom_${domKey}"][value="${pts}"]`);
      if (radio) radio.checked = true;
    });
    recalcToolModalPreview(toolId);
    showToast(domAuto.reasons.length
      ? `Đã tự động điền ${domAuto.reasons.length} thông số từ hồ sơ`
      : "Không phát hiện thêm dữ liệu tự động phù hợp trong hồ sơ");
    return;
  }
  if (t.type === "psi_port") {
    const ageEl = document.getElementById("psiAgeInput");
    const sexEl = document.getElementById("psiSexInput");
    if (ageEl && pt.age) ageEl.value = Number(pt.age);
    if (sexEl && pt.sex) sexEl.value = (pt.sex || "").toLowerCase().includes("nữ") ? "Nữ" : "Nam";
    const psiAuto = autoDetectPsiPortIndices(pt, t);
    const autoSet = new Set(psiAuto.indices);
    document.querySelectorAll("#toolEvalChecklistBox .eval-chk").forEach(chk => {
      chk.checked = autoSet.has(Number(chk.dataset.idx));
    });
    recalcToolModalPreview(toolId);
    showToast(`Đã tự động điền tuổi/giới${psiAuto.reasons.length ? ` & ${psiAuto.reasons.length} tiêu chí PSI` : ""} từ hồ sơ`);
    return;
  }
  if (t.type === "stage_classification") {
    showToast("Vui lòng chọn phân độ / giai đoạn phù hợp bên dưới.");
    return;
  }
  const autoDetected = autoDetectToolCheckedIndices(pt, t);
  const autoSet = new Set(autoDetected.indices);
  document.querySelectorAll("#toolEvalChecklistBox .eval-chk").forEach(chk => {
    const idx = Number(chk.dataset.idx);
    if (autoSet.has(idx)) chk.checked = true;
  });
  recalcToolModalPreview(toolId);
  showToast(autoDetected.reasons.length
    ? `Đã tự động điền ${autoDetected.reasons.length} tiêu chí từ hồ sơ`
    : "Không phát hiện thêm dữ liệu tự động phù hợp trong hồ sơ");
}

function recalcToolModalPreview(toolId) {
  const t = (rulePack.clinicalTools || []).find(item => item.id === toolId);
  const box = document.getElementById("toolEvalLivePreview");
  if (!t || !box) return;

  if (t.type === "cirrhosis_child_pugh" && Array.isArray(t.childPughDomains)) {
    let score = 0;
    t.childPughDomains.forEach(dom => {
      const sel = document.querySelector(`#toolEvalChildPughBox input[name="cp_${dom.key}"]:checked`);
      score += Number(sel ? sel.value : 1);
    });
    const info = getChildPughClassInfo(score);
    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <strong style="font-size:15px;">Tổng điểm: ${score} / 15 điểm — Phân độ ${info.cls}</strong>
        <span class="badge ${info.badgeClass}">Child-Pugh ${info.cls}</span>
      </div>
      <div style="margin-top:6px; font-weight:600;">${info.title}</div>
      <div class="muted" style="margin-top:2px;">${info.detail}</div>
      <div style="margin-top:10px; display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:6px;">
        <div style="padding:7px 8px; border-radius:8px; border:1px solid ${info.cls === "A" ? "#16a34a" : "var(--border)"}; background:${info.cls === "A" ? "#f0fdf4" : "#fff"}; font-size:12px;">
          <strong style="color:#15803d;">Độ A (5–6 điểm)</strong><br/>Xơ gan còn bù<br/><span class="muted">Sống 1 năm ~100%</span>
        </div>
        <div style="padding:7px 8px; border-radius:8px; border:1px solid ${info.cls === "B" ? "#d97706" : "var(--border)"}; background:${info.cls === "B" ? "#fffbeb" : "#fff"}; font-size:12px;">
          <strong style="color:#b45309;">Độ B (7–9 điểm)</strong><br/>Mất bù vừa<br/><span class="muted">Sống 1 năm ~80%</span>
        </div>
        <div style="padding:7px 8px; border-radius:8px; border:1px solid ${info.cls === "C" ? "#dc2626" : "var(--border)"}; background:${info.cls === "C" ? "#fef2f2" : "#fff"}; font-size:12px;">
          <strong style="color:#b91c1c;">Độ C (10–15 điểm)</strong><br/>Mất bù nặng<br/><span class="muted">Sống 1 năm ~45%</span>
        </div>
      </div>
    `;
    return;
  }

  if (t.type === "psi_port") {
    const ageRaw = document.getElementById("psiAgeInput")?.value;
    const ageVal = ageRaw === "" || ageRaw === undefined ? 0 : Math.max(0, Number(ageRaw));
    const sexVal = document.getElementById("psiSexInput")?.value || "Nam";
    const agePts = ageVal > 0 ? Math.max(0, sexVal === "Nữ" ? ageVal - 10 : ageVal) : 0;
    const chks = Array.from(document.querySelectorAll("#toolEvalChecklistBox .eval-chk"));
    const checkedChks = chks.filter(c => c.checked);
    const critPts = checkedChks.reduce((s, c) => s + Number(c.dataset.pts || 0), 0);
    const total = agePts + critPts;
    const hasAnyFactor = checkedChks.length > 0;
    const info = getPsiPortClassInfo(total, ageVal, hasAnyFactor);
    const clsStyle = (c, border, bg, color) =>
      `padding:6px 5px; border-radius:8px; text-align:center; font-size:11.5px; border:1px solid ${info.cls === c ? border : "var(--border)"}; background:${info.cls === c ? bg : "#fff"}; ${info.cls === c ? `color:${color}; font-weight:700;` : ""}`;
    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <strong style="font-size:15px;">Tổng điểm PSI: ${total} điểm${ageVal > 0 ? ` (Tuổi/giới: ${agePts} + Yếu tố: ${critPts})` : ` (Chưa nhập tuổi — Yếu tố: ${critPts})`}</strong>
        <span class="badge ${info.badgeClass}">PSI Class ${info.cls}</span>
      </div>
      <div style="margin-top:6px; font-weight:600;">${info.title}</div>
      <div class="muted" style="margin-top:2px;">${info.detail}</div>
      <div style="margin-top:10px; display:grid; grid-template-columns:repeat(5, minmax(0, 1fr)); gap:5px;">
        <div style="${clsStyle("I", "#16a34a", "#f0fdf4", "#15803d")}"><strong>Class I</strong><br/>≤50T, 0 yếu tố<br/><span class="muted">0.1–0.4%</span></div>
        <div style="${clsStyle("II", "#16a34a", "#f0fdf4", "#15803d")}"><strong>Class II</strong><br/>≤70đ<br/><span class="muted">0.6–0.7%</span></div>
        <div style="${clsStyle("III", "#d97706", "#fffbeb", "#b45309")}"><strong>Class III</strong><br/>71–90đ<br/><span class="muted">0.9–2.8%</span></div>
        <div style="${clsStyle("IV", "#dc2626", "#fef2f2", "#b91c1c")}"><strong>Class IV</strong><br/>91–130đ<br/><span class="muted">8.2–9.3%</span></div>
        <div style="${clsStyle("V", "#991b1b", "#fee2e2", "#7f1d1d")}"><strong>Class V</strong><br/>&gt;130đ<br/><span class="muted">27–31%</span></div>
      </div>
    `;
    return;
  }

  if (t.type === "domain_select" && Array.isArray(t.domains)) {
    let score = 0;
    t.domains.forEach(dom => {
      const sel = document.querySelector(`#toolEvalDomainsBox input[name="dom_${dom.key}"]:checked`);
      score += Number(sel ? sel.value : (dom.options?.[0]?.points ?? 0));
    });
    const isLowerBetter = t.scoreMode === "lower_abnormal";
    const maxPossible = Number(t.maxScore || t.domains.reduce((s, d) => s + Math.max(...(d.options || []).map(o => Number(o.points || 0))), 0));
    const threshLow = Number(t.thresholdLow ?? maxPossible);
    const threshHigh = Number(t.thresholdHigh ?? 1);
    const isAbnormal = isLowerBetter ? (score < threshLow) : (score >= threshHigh);
    const interpText = isAbnormal ? (t.highText || "Bất thường.") : (t.lowText || "Bình thường.");
    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <strong>Tổng điểm: ${score} / ${maxPossible} điểm</strong>
        <span class="badge ${isAbnormal ? "badge-danger" : "badge-ok"}">${isAbnormal ? "Đánh giá: Bất thường" : "Đánh giá: Bình thường"}</span>
      </div>
      <div style="margin-top:6px;">${interpText}</div>
    `;
    return;
  }

  if (t.type === "stage_classification" && Array.isArray(t.stageOptions)) {
    const sel = document.querySelector("#toolEvalStageBox input[name='stage_choice']:checked");
    const idx = sel ? Number(sel.dataset.idx || 0) : 0;
    const st = t.stageOptions[idx] || t.stageOptions[0];
    const isAbnormal = !!(st && st.isAbnormal);
    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <strong>Phân loại đã chọn: ${escapeHtmlBasic(st?.code || st?.label || "")}</strong>
        <span class="badge ${isAbnormal ? "badge-danger" : "badge-ok"}">${isAbnormal ? "Cần theo dõi / điều trị" : "Mức nhẹ / ổn định"}</span>
      </div>
      ${st?.management ? `<div style="margin-top:6px;"><strong>Hướng xử trí:</strong> ${escapeHtmlBasic(st.management)}</div>` : ""}
    `;
    return;
  }

  if (t.type === "domain_select" && Array.isArray(t.domains)) {
    const domainChoices = {};
    let score = 0;
    t.domains.forEach(dom => {
      const sel = document.querySelector(`#toolEvalDomainsBox input[name="dom_${dom.key}"]:checked`);
      const pts = Number(sel ? sel.value : (dom.options?.[0]?.points ?? 0));
      domainChoices[dom.key] = pts;
      score += pts;
    });
    const isLowerBetter = t.scoreMode === "lower_abnormal";
    const maxPossible = Number(t.maxScore || t.domains.reduce((s, d) => s + Math.max(...(d.options || []).map(o => Number(o.points || 0))), 0));
    const threshLow = Number(t.thresholdLow ?? maxPossible);
    const threshHigh = Number(t.thresholdHigh ?? 1);
    const autoAbnormal = isLowerBetter ? (score < threshLow) : (score >= threshHigh);
    const isAbnormal = forceAbnormal ? true : autoAbnormal;
    const interpText = isAbnormal ? (t.highText || "Bất thường.") : (t.lowText || "Bình thường.");

    pushUndoSnapshot();
    pt.assessments = (pt.assessments || []).filter(a => a.toolId !== t.id);
    pt.assessments.unshift({
      id: "ASM-" + Date.now(),
      toolId: t.id,
      toolName: t.name,
      score,
      maxScore: maxPossible,
      scoreText: `${score}/${maxPossible}đ`,
      domainChoices,
      isAbnormal,
      summary: `${score}/${maxPossible} điểm — ${interpText}`,
      timestamp: ts
    });
    saveDb(pt.id);
    closeModal();
    renderToolsSection(pt);
    if (uiState.activeSection === "overview") renderOverviewSection(pt);
    return;
  }

  if (t.type === "stage_classification" && Array.isArray(t.stageOptions)) {
    const sel = document.querySelector("#toolEvalStageBox input[name='stage_choice']:checked");
    const idx = sel ? Number(sel.dataset.idx || 0) : 0;
    const st = t.stageOptions[idx] || t.stageOptions[0];
    const isAbnormal = forceAbnormal ? true : !!(st && st.isAbnormal);
    pushUndoSnapshot();
    pt.assessments = (pt.assessments || []).filter(a => a.toolId !== t.id);
    pt.assessments.unshift({
      id: "ASM-" + Date.now(),
      toolId: t.id,
      toolName: t.name,
      score: idx + 1,
      maxScore: t.stageOptions.length,
      scoreText: st?.code || st?.label || "Đã phân loại",
      stageCode: st?.code || "",
      isAbnormal,
      summary: `${st?.label || st?.code || ""}${st?.management ? ` — ${st.management}` : ""}`,
      timestamp: ts
    });
    saveDb(pt.id);
    closeModal();
    renderToolsSection(pt);
    if (uiState.activeSection === "overview") renderOverviewSection(pt);
    return;
  }

  const chks = Array.from(document.querySelectorAll("#toolEvalChecklistBox .eval-chk"));
  const checkedCount = chks.filter(c => c.checked).length;
  const score = chks.filter(c => c.checked).reduce((sum, c) => sum + Number(c.dataset.pts || 1), 0);
  const isLowerBetter = t.scoreMode === "lower_abnormal";
  const maxPossible = Number(t.maxScore || chks.reduce((s, c) => s + Number(c.dataset.pts || 1), 0));
  const threshLow = Number(t.thresholdLow ?? (maxPossible - 1));
  const threshHigh = Number(t.thresholdHigh ?? 1);

  const isAbnormal = isLowerBetter ? (score < threshLow) : (score >= threshHigh);
  const interpText = isAbnormal
    ? (t.highText || "Kết quả có dấu hiệu cần lưu ý / can thiệp.")
    : (t.lowText || "Chưa ghi nhận bất thường theo ngưỡng đánh giá.");

  const scoreLabel = isLowerBetter
    ? `Điểm: ${score}/${maxPossible} (${checkedCount}/${chks.length} mục)`
    : `Điểm: ${score} (${checkedCount}/${chks.length} mục đã chọn)`;

  box.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
      <strong>${scoreLabel}</strong>
      <span class="badge ${isAbnormal ? "badge-danger" : "badge-ok"}">${isAbnormal ? "Đánh giá: Bất thường" : "Đánh giá: Bình thường"}</span>
    </div>
    <div style="margin-top:6px;">${interpText}</div>
  `;
}

function saveToolAssessmentToPatient(toolId, forceAbnormal = false) {
  const pt = getCurrentPatient();
  const t = (rulePack.clinicalTools || []).find(item => item.id === toolId);
  if (!pt || !t) return alert("Vui lòng chọn bệnh nhân trước khi lưu kết quả.");

  const ts = getLocalDateTimeStr();

  if (t.type === "cirrhosis_child_pugh" && Array.isArray(t.childPughDomains)) {
    const childPughChoices = {};
    let score = 0;
    t.childPughDomains.forEach(dom => {
      const sel = document.querySelector(`#toolEvalChildPughBox input[name="cp_${dom.key}"]:checked`);
      const pts = Number(sel ? sel.value : 1);
      childPughChoices[dom.key] = pts;
      score += pts;
    });
    const info = getChildPughClassInfo(score);
    const isAbnormal = forceAbnormal ? true : (score >= 7);

    pushUndoSnapshot();
    pt.assessments = (pt.assessments || []).filter(a => a.toolId !== t.id);
    pt.assessments.unshift({
      id: "ASM-" + Date.now(),
      toolId: t.id,
      toolName: t.name,
      score,
      maxScore: 15,
      scoreText: `Child-Pugh ${info.cls} (${score}đ)`,
      childPughChoices,
      isAbnormal,
      summary: `${info.title} (${score}/15 điểm)`,
      timestamp: ts
    });

    saveDb(pt.id);
    closeModal();
    renderToolsSection(pt);
    if (uiState.activeSection === "overview") renderOverviewSection(pt);
    return;
  }

  if (t.type === "psi_port") {
    const ageRaw = document.getElementById("psiAgeInput")?.value;
    const psiAge = ageRaw === "" || ageRaw === undefined ? "" : Math.max(0, Number(ageRaw));
    const ageVal = psiAge === "" ? 0 : Number(psiAge);
    const psiSex = document.getElementById("psiSexInput")?.value || "Nam";
    const agePts = ageVal > 0 ? Math.max(0, psiSex === "Nữ" ? ageVal - 10 : ageVal) : 0;
    const chks = Array.from(document.querySelectorAll("#toolEvalChecklistBox .eval-chk"));
    const checkedIndices = chks.filter(c => c.checked).map(c => Number(c.dataset.idx));
    const critPts = chks.filter(c => c.checked).reduce((sum, c) => sum + Number(c.dataset.pts || 0), 0);
    const score = agePts + critPts;
    const info = getPsiPortClassInfo(score, ageVal, checkedIndices.length > 0);
    const isAbnormal = forceAbnormal ? true : info.isAbnormal;

    pushUndoSnapshot();
    pt.assessments = (pt.assessments || []).filter(a => a.toolId !== t.id);
    pt.assessments.unshift({
      id: "ASM-" + Date.now(),
      toolId: t.id,
      toolName: t.name,
      score,
      scoreText: `PSI Class ${info.cls} (${score}đ)`,
      psiAge,
      psiSex,
      checkedIndices,
      isAbnormal,
      summary: `${info.title} — Tuổi/giới: ${agePts}đ + Yếu tố: ${critPts}đ = ${score}đ`,
      timestamp: ts
    });

    saveDb(pt.id);
    closeModal();
    renderToolsSection(pt);
    if (uiState.activeSection === "overview") renderOverviewSection(pt);
    return;
  }

  const chks = Array.from(document.querySelectorAll("#toolEvalChecklistBox .eval-chk"));
  const checkedIndices = chks.filter(c => c.checked).map(c => Number(c.dataset.idx));
  const checkedCount = checkedIndices.length;
  const score = chks.filter(c => c.checked).reduce((sum, c) => sum + Number(c.dataset.pts || 1), 0);
  const isLowerBetter = t.scoreMode === "lower_abnormal";
  const maxPossible = Number(t.maxScore || chks.reduce((s, c) => s + Number(c.dataset.pts || 1), 0));
  const threshLow = Number(t.thresholdLow ?? (maxPossible - 1));
  const threshHigh = Number(t.thresholdHigh ?? 1);

  const autoAbnormal = isLowerBetter ? (score < threshLow) : (score >= threshHigh);
  const isAbnormal = forceAbnormal ? true : autoAbnormal;
  const interpText = isAbnormal
    ? (t.highText || "Kết quả bất thường.")
    : (t.lowText || "Kết quả bình thường.");

  pushUndoSnapshot();
  pt.assessments = (pt.assessments || []).filter(a => a.toolId !== t.id);
  pt.assessments.unshift({
    id: "ASM-" + Date.now(),
    toolId: t.id,
    toolName: t.name,
    score,
    maxScore: maxPossible,
    scoreText: isLowerBetter ? `${score}/${maxPossible}đ` : `${score}đ (${checkedCount}/${chks.length})`,
    checkedIndices,
    isAbnormal,
    summary: `${isLowerBetter ? `${score}/${maxPossible} điểm` : `${score} điểm`} — ${interpText}`,
    timestamp: ts
  });

  saveDb(pt.id);
  closeModal();
  renderToolsSection(pt);
  if (uiState.activeSection === "overview") renderOverviewSection(pt);
}

function openCreateToolModal() {
  openToolEditorModal(null);
}

function openEditToolModal(toolId) {
  const t = (rulePack.clinicalTools || []).find(item => item.id === toolId);
  if (!t) return;
  openToolEditorModal(t);
}

function switchNewToolEditorType(newType) {
  const name = document.getElementById("tiName")?.value || "";
  const diseaseTag = document.getElementById("tiDisease")?.value || "";
  const highText = document.getElementById("tiHighText")?.value || "Nguy cơ cao / Cần can thiệp.";
  const lowText = document.getElementById("tiLowText")?.value || "Chưa ghi nhận bất thường.";
  const draft = {
    id: null,
    name,
    diseaseTag,
    type: newType,
    highText,
    lowText,
    thresholdHigh: newType === "checklist_panel" ? 2 : 1,
    checklistItems: [
      { label: "Tiêu chí / hạng mục 1", points: 1 },
      { label: "Tiêu chí / hạng mục 2", points: 1 }
    ],
    domains: [
      {
        key: "dom_1",
        label: "Nhóm thông số 1",
        options: [
          { points: 0, label: "Mức 0 (bình thường)" },
          { points: 1, label: "Mức 1 (nhẹ/vừa)" },
          { points: 2, label: "Mức 2 (nặng)" }
        ]
      }
    ],
    stageOptions: [
      { code: "Độ I", label: "Độ I — Nhẹ", criteria: "Tiêu chuẩn độ I", management: "Hướng xử trí độ I", isAbnormal: false },
      { code: "Độ II", label: "Độ II — Vừa / Nặng", criteria: "Tiêu chuẩn độ II", management: "Hướng xử trí độ II", isAbnormal: true }
    ]
  };
  openToolEditorModal(draft, true);
}

function addToolEditorDomainBlock() {
  const box = document.getElementById("tiDomainsBox");
  if (!box) return;
  const idx = box.querySelectorAll(".ti-dom-block").length + 1;
  const div = document.createElement("div");
  div.className = "ti-dom-block prob-item";
  div.dataset.domainKey = "dom_" + Date.now();
  div.style.cssText = "background:#fff; margin:0; padding:8px;";
  div.innerHTML = `
    <div style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
      <input type="text" class="ti-dom-lbl" value="Nhóm thông số ${idx}" style="font-weight:700; flex:1;" />
      <button type="button" class="btn-xs" onclick="addToolEditorDomainOpt(this)">+ Mức</button>
      <button type="button" class="btn-xs btn-danger" onclick="this.closest('.ti-dom-block').remove()">×</button>
    </div>
    <div class="ti-dom-opts" style="display:flex; flex-direction:column; gap:5px;">
      <div class="ti-dom-opt-row" style="display:flex; gap:6px; align-items:center;">
        <input type="number" step="0.5" class="ti-dom-opt-pts" value="0" style="width:70px; min-height:36px;" title="Điểm" />
        <input type="text" class="ti-dom-opt-lbl" placeholder="Mô tả mức chọn..." style="flex:1; min-height:36px;" />
        <button type="button" class="btn-xs btn-danger" onclick="this.parentElement.remove()">×</button>
      </div>
      <div class="ti-dom-opt-row" style="display:flex; gap:6px; align-items:center;">
        <input type="number" step="0.5" class="ti-dom-opt-pts" value="1" style="width:70px; min-height:36px;" title="Điểm" />
        <input type="text" class="ti-dom-opt-lbl" placeholder="Mô tả mức chọn..." style="flex:1; min-height:36px;" />
        <button type="button" class="btn-xs btn-danger" onclick="this.parentElement.remove()">×</button>
      </div>
    </div>
  `;
  box.appendChild(div);
  enhanceAllInputsWithClearAndSuggest(div);
}

function addToolEditorDomainOpt(btn) {
  const optsBox = btn.closest(".ti-dom-block")?.querySelector(".ti-dom-opts");
  if (!optsBox) return;
  const row = document.createElement("div");
  row.className = "ti-dom-opt-row";
  row.style.cssText = "display:flex; gap:6px; align-items:center;";
  row.innerHTML = `
    <input type="number" step="0.5" class="ti-dom-opt-pts" value="1" style="width:70px; min-height:36px;" title="Điểm" />
    <input type="text" class="ti-dom-opt-lbl" placeholder="Mô tả mức chọn..." style="flex:1; min-height:36px;" />
    <button type="button" class="btn-xs btn-danger" onclick="this.parentElement.remove()">×</button>
  `;
  optsBox.appendChild(row);
  enhanceAllInputsWithClearAndSuggest(row);
}

function addToolEditorStageRow() {
  const box = document.getElementById("tiStagesBox");
  if (!box) return;
  const idx = box.querySelectorAll(".ti-stage-row").length + 1;
  const div = document.createElement("div");
  div.className = "ti-stage-row prob-item";
  div.style.cssText = "background:#fff; margin:0; padding:8px; display:flex; flex-direction:column; gap:6px;";
  div.innerHTML = `
    <div style="display:flex; gap:6px; align-items:center;">
      <input type="text" class="ti-st-code" value="Mức ${idx}" placeholder="Mã (VD: BCLC A)" style="width:120px; font-weight:700;" />
      <input type="text" class="ti-st-lbl" placeholder="Tên phân độ / giai đoạn..." style="flex:1;" />
      <label style="display:flex; align-items:center; gap:4px; margin:0; font-size:12px; white-space:nowrap;">
        <input type="checkbox" class="ti-st-abn" checked style="width:auto; min-height:auto;" /> Bất thường
      </label>
      <button type="button" class="btn-xs btn-danger" onclick="this.closest('.ti-stage-row').remove()">×</button>
    </div>
    <input type="text" class="ti-st-crit" placeholder="Tiêu chuẩn chẩn đoán / phân độ..." style="font-size:12.5px;" />
    <input type="text" class="ti-st-mgmt" placeholder="Hướng xử trí khuyến cáo..." style="font-size:12.5px;" />
  `;
  box.appendChild(div);
  enhanceAllInputsWithClearAndSuggest(div);
}

function openToolEditorModal(existingTool, forceCreate = false) {
  const isEdit = !!(existingTool && existingTool.id && !forceCreate);
  const toolType = existingTool?.type || "checklist_panel";
  const isChildPugh = !!(existingTool && toolType === "cirrhosis_child_pugh" && Array.isArray(existingTool.childPughDomains));
  const isDomainSelect = !!(existingTool && toolType === "domain_select" && Array.isArray(existingTool.domains));
  const isStageClass = !!(existingTool && toolType === "stage_classification" && Array.isArray(existingTool.stageOptions));
  const isLowerMode = existingTool?.scoreMode === "lower_abnormal";
  const items = existingTool ? normalizeChecklistItems(existingTool.checklistItems, existingTool.fields) : [
    { label: "Tiêu chí / hạng mục 1", points: 1 },
    { label: "Tiêu chí / hạng mục 2", points: 1 }
  ];

  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>${isEdit ? "Sửa công cụ / thang điểm" : "Thêm công cụ / thang điểm mới"}</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>

    <div class="grid-2">
      <div>
        <label>Tên thang điểm / checklist</label>
        <input type="text" id="tiName" value="${(existingTool?.name || "").replace(/"/g, "&quot;")}" placeholder="VD: Thang điểm đánh giá..." />
      </div>
      <div>
        <label>Nhóm bệnh / chuyên khoa</label>
        <input type="text" id="tiDisease" value="${(existingTool?.diseaseTag || "").replace(/"/g, "&quot;")}" placeholder="VD: Tim mạch / Hô hấp / Lão khoa" />
      </div>
    </div>

    ${!isEdit ? `
      <div style="margin-top:8px;">
        <label>Loại công cụ / thang điểm</label>
        <select id="tiTypeSelect" onchange="switchNewToolEditorType(this.value)">
          <option value="checklist_panel" ${toolType === "checklist_panel" ? "selected" : ""}>Checklist cộng điểm (chọn nhiều tiêu chí)</option>
          <option value="domain_select" ${toolType === "domain_select" ? "selected" : ""}>Thang điểm theo nhóm (mỗi nhóm chọn 1 mức)</option>
          <option value="stage_classification" ${toolType === "stage_classification" ? "selected" : ""}>Phân loại / Phân độ (chọn 1 giai đoạn/độ)</option>
        </select>
      </div>
    ` : ""}

    <div class="grid-2" style="margin-top:8px;">
      <div>
        <label>${isLowerMode ? "Ngưỡng điểm Bình thường tối thiểu (≥)" : "Ngưỡng điểm đánh giá là Bất thường (≥)"}</label>
        <input type="number" step="0.5" id="tiThreshold" value="${isLowerMode ? (existingTool?.thresholdLow ?? 12) : (existingTool?.thresholdHigh ?? 2)}" />
      </div>
      <div>
        <label>Kết luận khi Bất thường</label>
        <input type="text" id="tiHighText" value="${(existingTool?.highText || "Nguy cơ cao / Cần can thiệp.").replace(/"/g, "&quot;")}" />
      </div>
    </div>

    <div style="margin-top:8px;">
      <label>Kết luận khi Bình thường</label>
      <input type="text" id="tiLowText" value="${(existingTool?.lowText || "Chưa ghi nhận bất thường.").replace(/"/g, "&quot;")}" />
    </div>

    ${isChildPugh ? `
      <div style="margin-top:12px;">
        <label style="margin-bottom:6px; display:block;">5 nhóm thông số Child-Pugh (1đ / 2đ / 3đ mỗi nhóm)</label>
        <div id="tiChildPughDomainsBox" style="display:flex; flex-direction:column; gap:8px;">
          ${existingTool.childPughDomains.map((dom, dIdx) => `
            <div class="ti-cp-domain prob-item" data-domain-key="${escapeHtmlBasic(dom.key)}" style="background:#fff; margin:0; padding:8px;">
              <input type="text" class="ti-cp-dom-lbl" value="${escapeHtmlBasic(dom.label)}" style="font-weight:700; margin-bottom:6px;" />
              <div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:6px;">
                ${(dom.options || []).map(opt => `
                  <div>
                    <span class="muted" style="font-size:11px; font-weight:700;">${opt.points} điểm:</span>
                    <input type="text" class="ti-cp-opt-lbl" data-pts="${opt.points}" value="${escapeHtmlBasic(opt.label)}" style="font-size:12.5px;" />
                  </div>
                `).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    ` : isDomainSelect ? `
      <div style="margin-top:12px;">
        <div class="prob-top" style="margin-bottom:6px;">
          <label style="margin:0;">Các nhóm thông số (mỗi nhóm chọn 1 mức)</label>
          <button type="button" class="btn-xs btn-primary" onclick="addToolEditorDomainBlock()">+ Thêm nhóm</button>
        </div>
        <div id="tiDomainsBox" style="display:flex; flex-direction:column; gap:8px;">
          ${(existingTool.domains || []).map(dom => `
            <div class="ti-dom-block prob-item" data-domain-key="${escapeHtmlBasic(dom.key)}" style="background:#fff; margin:0; padding:8px;">
              <div style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
                <input type="text" class="ti-dom-lbl" value="${escapeHtmlBasic(dom.label)}" style="font-weight:700; flex:1;" />
                <button type="button" class="btn-xs" onclick="addToolEditorDomainOpt(this)">+ Mức</button>
                <button type="button" class="btn-xs btn-danger" onclick="this.closest('.ti-dom-block').remove()">×</button>
              </div>
              <div class="ti-dom-opts" style="display:flex; flex-direction:column; gap:5px;">
                ${(dom.options || []).map(opt => `
                  <div class="ti-dom-opt-row" style="display:flex; gap:6px; align-items:center;">
                    <input type="number" step="0.5" class="ti-dom-opt-pts" value="${opt.points}" style="width:70px; min-height:36px;" title="Điểm" />
                    <input type="text" class="ti-dom-opt-lbl" value="${escapeHtmlBasic(opt.label)}" placeholder="Mô tả mức chọn..." style="flex:1; min-height:36px;" />
                    <button type="button" class="btn-xs btn-danger" onclick="this.parentElement.remove()">×</button>
                  </div>
                `).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    ` : isStageClass ? `
      <div style="margin-top:12px;">
        <div class="prob-top" style="margin-bottom:6px;">
          <label style="margin:0;">Các mức Phân độ / Phân giai đoạn</label>
          <button type="button" class="btn-xs btn-primary" onclick="addToolEditorStageRow()">+ Thêm mức</button>
        </div>
        <div id="tiStagesBox" style="display:flex; flex-direction:column; gap:8px;">
          ${(existingTool.stageOptions || []).map(st => `
            <div class="ti-stage-row prob-item" style="background:#fff; margin:0; padding:8px; display:flex; flex-direction:column; gap:6px;">
              <div style="display:flex; gap:6px; align-items:center;">
                <input type="text" class="ti-st-code" value="${escapeHtmlBasic(st.code || "")}" placeholder="Mã (VD: BCLC A)" style="width:120px; font-weight:700;" />
                <input type="text" class="ti-st-lbl" value="${escapeHtmlBasic(st.label || "")}" placeholder="Tên phân độ / giai đoạn..." style="flex:1;" />
                <label style="display:flex; align-items:center; gap:4px; margin:0; font-size:12px; white-space:nowrap;">
                  <input type="checkbox" class="ti-st-abn" ${st.isAbnormal ? "checked" : ""} style="width:auto; min-height:auto;" /> Bất thường
                </label>
                <button type="button" class="btn-xs btn-danger" onclick="this.closest('.ti-stage-row').remove()">×</button>
              </div>
              <input type="text" class="ti-st-crit" value="${escapeHtmlBasic(st.criteria || "")}" placeholder="Tiêu chuẩn chẩn đoán / phân độ..." style="font-size:12.5px;" />
              <input type="text" class="ti-st-mgmt" value="${escapeHtmlBasic(st.management || "")}" placeholder="Hướng xử trí khuyến cáo..." style="font-size:12.5px;" />
            </div>
          `).join("")}
        </div>
      </div>
    ` : `
      <div style="margin-top:12px;">
        <div class="prob-top" style="margin-bottom:6px;">
          <label style="margin:0;">Danh sách tiêu chí / câu hỏi</label>
          <button type="button" class="btn-xs btn-primary" onclick="addToolEditorCriterionRow()">+ Thêm dòng</button>
        </div>
        <div id="tiCriteriaRows">
          ${items.map(it => `
            <div class="ti-crit-row" style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
              <input type="text" class="ti-lbl" value="${it.label.replace(/"/g, "&quot;")}" placeholder="Nội dung tiêu chí..." style="flex:1;" />
              <input type="number" step="0.5" class="ti-pts" value="${it.points}" style="width:74px; min-height:42px;" title="Điểm" />
              <button type="button" class="btn-xs btn-danger" onclick="this.parentElement.remove()">×</button>
            </div>
          `).join("")}
        </div>
      </div>
    `}

    <div style="margin-top:14px;">
      <button type="button" class="btn-primary" style="width:100%;" onclick="saveToolFromEditor(${isEdit ? `'${existingTool.id}'` : "null"})">
        ${isEdit ? "Lưu thay đổi công cụ" : "Tạo công cụ mới"}
      </button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function addToolEditorCriterionRow() {
  const box = document.getElementById("tiCriteriaRows");
  if (!box) return;
  const div = document.createElement("div");
  div.className = "ti-crit-row";
  div.style.cssText = "display:flex; gap:6px; align-items:center; margin-bottom:6px;";
  div.innerHTML = `
    <input type="text" class="ti-lbl" placeholder="Nội dung tiêu chí..." style="flex:1;" />
    <input type="number" class="ti-pts" value="1" style="width:74px; min-height:42px;" title="Điểm" />
    <button type="button" class="btn-xs btn-danger" onclick="this.parentElement.remove()">×</button>
  `;
  box.appendChild(div);
  enhanceAllInputsWithClearAndSuggest(div);
}

function saveToolFromEditor(existingId) {
  const name = document.getElementById("tiName").value.trim();
  if (!name) return alert("Vui lòng nhập tên công cụ.");

  const cpBox = document.getElementById("tiChildPughDomainsBox");
  const domBox = document.getElementById("tiDomainsBox");
  const stageBox = document.getElementById("tiStagesBox");
  let childPughDomains = null;
  let domains = null;
  let stageOptions = null;
  let checklistItems = [];

  if (cpBox) {
    childPughDomains = Array.from(cpBox.querySelectorAll(".ti-cp-domain")).map(domEl => {
      const key = domEl.dataset.domainKey || "";
      const label = (domEl.querySelector(".ti-cp-dom-lbl")?.value || "").trim();
      const options = Array.from(domEl.querySelectorAll(".ti-cp-opt-lbl")).map(optEl => ({
        points: Number(optEl.dataset.pts || 1),
        label: (optEl.value || "").trim()
      }));
      return { key, label, options };
    });
  } else if (domBox) {
    domains = Array.from(domBox.querySelectorAll(".ti-dom-block")).map((domEl, i) => {
      const key = domEl.dataset.domainKey || ("dom_" + (i + 1));
      const label = (domEl.querySelector(".ti-dom-lbl")?.value || "").trim();
      const options = Array.from(domEl.querySelectorAll(".ti-dom-opt-row")).map(row => ({
        points: Number(row.querySelector(".ti-dom-opt-pts")?.value ?? 0),
        label: (row.querySelector(".ti-dom-opt-lbl")?.value || "").trim()
      })).filter(o => o.label);
      return { key, label, options };
    }).filter(d => d.label && d.options.length);
    if (!domains.length) return alert("Vui lòng nhập ít nhất 1 nhóm thông số có mức chọn.");
  } else if (stageBox) {
    stageOptions = Array.from(stageBox.querySelectorAll(".ti-stage-row")).map(row => ({
      code: (row.querySelector(".ti-st-code")?.value || "").trim(),
      label: (row.querySelector(".ti-st-lbl")?.value || "").trim(),
      criteria: (row.querySelector(".ti-st-crit")?.value || "").trim(),
      management: (row.querySelector(".ti-st-mgmt")?.value || "").trim(),
      isAbnormal: !!row.querySelector(".ti-st-abn")?.checked
    })).filter(s => s.code || s.label);
    if (!stageOptions.length) return alert("Vui lòng nhập ít nhất 1 mức phân độ / giai đoạn.");
  } else {
    const critRows = Array.from(document.querySelectorAll("#tiCriteriaRows .ti-crit-row"));
    checklistItems = critRows.map(r => ({
      label: (r.querySelector(".ti-lbl")?.value || "").trim(),
      points: Number(r.querySelector(".ti-pts")?.value ?? 1)
    })).filter(it => it.label);
    if (!checklistItems.length) return alert("Vui lòng nhập ít nhất 1 tiêu chí.");
  }

  const existingObj = existingId ? rulePack.clinicalTools.find(x => x.id === existingId) : null;
  const selType = document.getElementById("tiTypeSelect")?.value;
  const finalType = existingObj?.type || selType || (domains ? "domain_select" : (stageOptions ? "stage_classification" : "checklist_panel"));
  const threshVal = Number(document.getElementById("tiThreshold").value ?? 2);
  const isLowerMode = existingObj?.scoreMode === "lower_abnormal";

  const toolObj = {
    id: existingId || ("custom_tool_" + Date.now()),
    name,
    diseaseTag: document.getElementById("tiDisease").value.trim() || "Tổng quát",
    type: finalType,
    ...(childPughDomains ? { childPughDomains } : domains ? { domains } : stageOptions ? { stageOptions } : { checklistItems }),
    ...(isLowerMode ? { scoreMode: "lower_abnormal", thresholdLow: threshVal } : { thresholdHigh: threshVal }),
    highText: document.getElementById("tiHighText").value.trim() || "Có dấu hiệu bất thường.",
    lowText: document.getElementById("tiLowText").value.trim() || "Chưa ghi nhận bất thường."
  };

  pushUndoSnapshot();
  rulePack.clinicalTools = rulePack.clinicalTools || [];
  const idx = rulePack.clinicalTools.findIndex(x => x.id === toolObj.id);
  if (idx >= 0) rulePack.clinicalTools[idx] = { ...rulePack.clinicalTools[idx], ...toolObj };
  else rulePack.clinicalTools.push(toolObj);

  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  closeModal();
  if (getCurrentPatient()) renderToolsSection(getCurrentPatient());
  if (typeof rerenderActiveRepo === "function" && (document.getElementById("standaloneRepoContainer") || document.getElementById("repositoryWorkspaceContainer")?.innerHTML)) {
    rerenderActiveRepo();
  }
  showToast(existingId ? "Đã cập nhật thang điểm & đồng bộ kho" : "Đã thêm thang điểm mới vào kho");
}

function deleteToolWithConfirm(toolId) {
  const t = (rulePack.clinicalTools || []).find(item => item.id === toolId);
  if (!t) return;
  askConfirm("Xóa công cụ khỏi danh sách", `Xóa công cụ "${t.name}"?`, () => {
    pushUndoSnapshot();
    rulePack.clinicalTools = (rulePack.clinicalTools || []).filter(item => item.id !== toolId);
    rulePack.deletedToolIds = Array.from(new Set([...(rulePack.deletedToolIds || []), toolId]));
    saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
    if (getCurrentPatient()) renderToolsSection(getCurrentPatient());
  }, true);
}

/* ==========================================================================
   CLINICAL CALCULATORS: RENAL, ELECTROLYTES, ADROGUE-MADIAS, QTc/MAP, BODY,
   GRACE ACS, WELLS DVT/PE, MELD-Na & SOFA (Sepsis-3)
   ========================================================================== */
function getPtLabVal(pt, codes) {
  if (!pt) return NaN;
  const labMap = getLatestLabMap(pt);
  const codeList = Array.isArray(codes) ? codes : [codes];
  for (const c of codeList) {
    const it = labMap[c];
    if (it && it.value !== undefined && it.value !== null && String(it.value).trim() !== "") {
      const v = parseFloat(String(it.value).replace(",", "."));
      if (!isNaN(v)) return v;
    }
  }
  return NaN;
}

function getPtLabUnit(pt, codes) {
  if (!pt) return "";
  const labMap = getLatestLabMap(pt);
  const codeList = Array.isArray(codes) ? codes : [codes];
  for (const c of codeList) {
    const it = labMap[c];
    if (it && it.unit) return String(it.unit).toLowerCase();
  }
  return "";
}

function numValOrNaN(id) {
  const el = document.getElementById(id);
  if (!el) return NaN;
  const raw = String(el.value || "").trim().replace(",", ".");
  if (raw === "") return NaN;
  const n = parseFloat(raw);
  return isNaN(n) ? NaN : n;
}

function renderRenalAndGraceSubTab(pt) {
  const box = document.getElementById("toolSubTabContent");
  if (!box) return;
  const activePanel = uiState.activeCalcPanel || "renal";

  const panels = [
    { id: "renal", label: "eGFR / CrCl" },
    { id: "elec", label: "Điện giải & Osm" },
    { id: "sodium_rx", label: "Bù Na+ / Nước" },
    { id: "qtc_map", label: "QTc & MAP" },
    { id: "body", label: "BMI / IBW / AdjBW" },
    { id: "ascites", label: "Dịch màng bụng" }
  ];

  const isPatientBound = !!(pt && !uiState.isStandaloneToolsMode);
  const latestV = isPatientBound && pt.vitals_history && pt.vitals_history[0];

  const ptAge = isPatientBound && pt.age ? Number(pt.age) : "";
  const ptSex = isPatientBound && pt.sex === "Nữ" ? "Nữ" : "Nam";
  const ptWeight = isPatientBound && latestV && latestV.weight ? Number(latestV.weight) : "";
  const ptHeight = isPatientBound && ((latestV && latestV.height) ? Number(latestV.height) : (pt.height ? Number(pt.height) : "")) || "";
  const ptHr = isPatientBound && latestV && latestV.hr ? Number(latestV.hr) : "";
  const ptSbp = isPatientBound && latestV && latestV.sbp ? Number(latestV.sbp) : "";
  const ptDbp = isPatientBound && latestV && latestV.dbp ? Number(latestV.dbp) : "";

  const crLab = isPatientBound ? getPtLabVal(pt, "CR") : NaN;
  const cysLab = isPatientBound ? getPtLabVal(pt, "CYSC") : NaN;
  const naLab = isPatientBound ? getPtLabVal(pt, "NA") : NaN;
  const kLab = isPatientBound ? getPtLabVal(pt, "K") : NaN;
  const clLab = isPatientBound ? getPtLabVal(pt, "CL") : NaN;
  const gluLab = isPatientBound ? getPtLabVal(pt, "GLU") : NaN;
  const gluUnit = isPatientBound ? getPtLabUnit(pt, "GLU") : "";
  const ureLab = isPatientBound ? getPtLabVal(pt, "URE") : NaN;
  const albLab = isPatientBound ? getPtLabVal(pt, "ALB") : NaN;
  const caLab = isPatientBound ? getPtLabVal(pt, ["CA", "CALCIUM"]) : NaN;
  const hco3Lab = isPatientBound ? getPtLabVal(pt, ["HCO3", "BICARB"]) : NaN;

  const defCr = !isNaN(crLab) && crLab > 0 ? crLab : "";
  const defCys = !isNaN(cysLab) && cysLab > 0 ? cysLab : "";
  const defNa = !isNaN(naLab) ? naLab : "";
  const defCl = !isNaN(clLab) ? clLab : "";
  const defGlu = !isNaN(gluLab) ? gluLab : "";
  const defGluUnit = gluUnit.includes("mg") ? "mg" : "mmol";
  const defUre = !isNaN(ureLab) ? ureLab : "";
  const defAlb = !isNaN(albLab) ? albLab : "";
  const defCa = !isNaN(caLab) ? caLab : "";
  const defHco3 = !isNaN(hco3Lab) ? hco3Lab : "";

  const tbwPreset = isPatientBound
    ? (ptSex === "Nữ"
        ? (ptAge && ptAge >= 65 ? "0.45" : "0.5")
        : (ptAge && ptAge >= 65 ? "0.5" : "0.6"))
    : "0.6";

  box.innerHTML = `
    <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
      ${panels.map(p => `
        <button type="button" class="btn-sm ${activePanel === p.id ? "btn-primary" : ""}"
          onclick="uiState.activeCalcPanel='${p.id}'; renderRenalAndGraceSubTab(uiState.isStandaloneToolsMode ? null : getCurrentPatient());">
          ${p.label}
        </button>
      `).join("")}
    </div>

    ${activePanel === "ascites" ? buildAscitesAnalysisBodyHtml(pt, !isPatientBound, false) : ""}
    ${activePanel === "renal" ? `
      <div class="card" style="margin-bottom:0; background:var(--surface-2);">
        <div class="card-title">
          <span>Tính eGFR (KDIGO 2024: CKD-EPI 2021, EKFC, BSA thật) &amp; CrCl</span>
        </div>
        <div class="grid-2">
          <div>
            <label>Tuổi (năm)</label>
            <input type="number" id="renalAge" value="${ptAge}" min="1" max="120" placeholder="VD: 65" oninput="recalcRenalFunctions()" />
          </div>
          <div>
            <label>Giới tính</label>
            <select id="renalSex" onchange="recalcRenalFunctions()">
              <option value="Nam" ${ptSex === "Nam" ? "selected" : ""}>Nam</option>
              <option value="Nữ" ${ptSex === "Nữ" ? "selected" : ""}>Nữ</option>
            </select>
          </div>
          <div>
            <label>Creatinin huyết thanh</label>
            <div style="display:flex; gap:6px;">
              <input type="number" step="0.01" id="renalCr" value="${defCr}" placeholder="VD: 90" style="flex:1;" oninput="recalcRenalFunctions()" />
              <select id="renalCrUnit" style="width:110px; flex-shrink:0;" onchange="recalcRenalFunctions()">
                <option value="umol" selected>µmol/L</option>
                <option value="mg">mg/dL</option>
              </select>
            </div>
          </div>
          <div>
            <label>Cystatin C (mg/L — tùy chọn)</label>
            <input type="number" step="0.01" id="renalCysC" value="${defCys}" min="0" max="20" placeholder="VD: 1.10 (bỏ trống nếu chưa có)" oninput="recalcRenalFunctions()" />
          </div>
          <div>
            <label>Cân nặng (kg — Cockcroft-Gault &amp; BSA)</label>
            <input type="number" step="0.5" id="renalWeight" value="${ptWeight}" min="10" max="250" placeholder="VD: 60" oninput="recalcRenalFunctions()" />
          </div>
          <div>
            <label>Chiều cao (cm — tùy chọn, tính BSA thật)</label>
            <input type="number" step="0.5" id="renalHeight" value="${ptHeight}" min="50" max="250" placeholder="VD: 165 (để quy đổi ml/phút)" oninput="recalcRenalFunctions()" />
          </div>
        </div>
        <div id="renalCalcOutput" class="calc-result-box"></div>
      </div>
    ` : ""}

    ${activePanel === "elec" ? `
      <div class="card" style="margin-bottom:10px; background:var(--surface-2);">
        <div class="card-title"><span>1. Natri hiệu chỉnh theo Glucose (Katz 1973 &amp; Hillier 1999)</span></div>
        <div class="grid-2">
          <div>
            <label>Na+ đo được (mmol/L)</label>
            <input type="number" step="0.1" id="corrNaVal" value="${defNa}" placeholder="VD: 128" oninput="recalcElecOsmPanel()" />
          </div>
          <div>
            <label>Glucose máu</label>
            <div style="display:flex; gap:6px;">
              <input type="number" step="0.1" id="corrNaGlu" value="${defGlu}" placeholder="VD: 25" style="flex:1;" oninput="recalcElecOsmPanel()" />
              <select id="corrNaGluUnit" style="width:105px; flex-shrink:0;" onchange="recalcElecOsmPanel()">
                <option value="mmol" ${defGluUnit === "mmol" ? "selected" : ""}>mmol/L</option>
                <option value="mg" ${defGluUnit === "mg" ? "selected" : ""}>mg/dL</option>
              </select>
            </div>
          </div>
        </div>
        <div id="corrNaOutput" class="calc-result-box"></div>
      </div>

      <div class="card" style="margin-bottom:10px; background:var(--surface-2);">
        <div class="card-title"><span>2. Canxi hiệu chỉnh theo Albumin (Payne)</span></div>
        <div class="grid-2">
          <div>
            <label>Canxi toàn phần</label>
            <div style="display:flex; gap:6px;">
              <input type="number" step="0.01" id="corrCaVal" value="${defCa}" placeholder="VD: 1.95" style="flex:1;" oninput="recalcElecOsmPanel()" />
              <select id="corrCaUnit" style="width:105px; flex-shrink:0;" onchange="recalcElecOsmPanel()">
                <option value="si" selected>mmol/L &amp; g/L</option>
                <option value="conv">mg/dL &amp; g/dL</option>
              </select>
            </div>
          </div>
          <div>
            <label>Albumin máu (g/L hoặc g/dL theo đơn vị bên)</label>
            <input type="number" step="0.1" id="corrCaAlb" value="${defAlb}" placeholder="VD: 25 (g/L)" oninput="recalcElecOsmPanel()" />
          </div>
        </div>
        <div id="corrCaOutput" class="calc-result-box"></div>
      </div>

      <div class="card" style="margin-bottom:0; background:var(--surface-2);">
        <div class="card-title"><span>3. Anion Gap &amp; Áp lực thẩm thấu máu ước tính</span></div>
        <div class="grid-2">
          <div>
            <label>Cl- máu (mmol/L)</label>
            <input type="number" step="0.1" id="agClVal" value="${defCl}" placeholder="VD: 100" oninput="recalcElecOsmPanel()" />
          </div>
          <div>
            <label>HCO3- máu (mmol/L)</label>
            <input type="number" step="0.1" id="agHco3Val" value="${defHco3}" placeholder="VD: 14" oninput="recalcElecOsmPanel()" />
          </div>
          <div>
            <label>Ure máu (mmol/L) / BUN (mg/dL)</label>
            <div style="display:flex; gap:6px;">
              <input type="number" step="0.1" id="osmUreVal" value="${defUre}" placeholder="VD: 8.5" style="flex:1;" oninput="recalcElecOsmPanel()" />
              <select id="osmUreUnit" style="width:118px; flex-shrink:0;" onchange="recalcElecOsmPanel()">
                <option value="urea_mmol" selected>Ure mmol/L</option>
                <option value="bun_mg">BUN mg/dL</option>
              </select>
            </div>
          </div>
          <div>
            <label>Áp lực thẩm thấu đo được (mOsm/kg — tùy chọn)</label>
            <input type="number" step="0.1" id="osmMeasuredVal" value="" placeholder="VD: 310 (tính Osm Gap)" oninput="recalcElecOsmPanel()" />
          </div>
        </div>
        <div id="agOsmOutput" class="calc-result-box"></div>
      </div>
    ` : ""}

    ${activePanel === "sodium_rx" ? `
      <div class="card" style="margin-bottom:0; background:var(--surface-2);">
        <div class="card-title"><span>Bù Natri (Adrogue–Madias) &amp; Thiếu hụt nước tự do</span></div>
        <div class="grid-2">
          <div>
            <label>Na+ máu hiện tại (mmol/L)</label>
            <input type="number" step="0.1" id="amSerumNa" value="${defNa}" placeholder="VD: 118" oninput="recalcSodiumRxPanel()" />
          </div>
          <div>
            <label>Cân nặng (kg)</label>
            <input type="number" step="0.5" id="amWeight" value="${ptWeight}" placeholder="VD: 55" oninput="recalcSodiumRxPanel()" />
          </div>
          <div>
            <label>Hệ số Tổng lượng nước cơ thể (TBW)</label>
            <select id="amTbwFactor" onchange="recalcSodiumRxPanel()">
              <option value="0.6" ${tbwPreset === "0.6" ? "selected" : ""}>0.6 — Nam &lt; 65 tuổi</option>
              <option value="0.5" ${tbwPreset === "0.5" ? "selected" : ""}>0.5 — Nữ &lt; 65 tuổi / Nam ≥ 65 tuổi</option>
              <option value="0.45" ${tbwPreset === "0.45" ? "selected" : ""}>0.45 — Nữ ≥ 65 tuổi</option>
            </select>
          </div>
          <div>
            <label>Dịch truyền lựa chọn</label>
            <select id="amInfusateNa" onchange="recalcSodiumRxPanel()">
              <option value="513">NaCl 3% (513 mEq/L)</option>
              <option value="154" selected>NaCl 0.9% (154 mEq/L)</option>
              <option value="130">Ringer Lactate (130 mEq/L)</option>
              <option value="77">NaCl 0.45% (77 mEq/L)</option>
              <option value="0">Glucose 5% (0 mEq/L)</option>
            </select>
          </div>
          <div>
            <label>K+ pha thêm vào 1L dịch (mEq/L — tùy chọn)</label>
            <input type="number" step="1" id="amInfusateK" value="" placeholder="0 (VD: 20 nếu có pha KCl)" oninput="recalcSodiumRxPanel()" />
          </div>
          <div>
            <label>Mục tiêu thay đổi Na+ trong 24h (mmol/L)</label>
            <input type="number" step="0.5" id="amTargetDelta" value="6" placeholder="VD: 6 (tối đa ≤ 8)" oninput="recalcSodiumRxPanel()" />
          </div>
        </div>
        <div id="amCalcOutput" class="calc-result-box"></div>
      </div>
    ` : ""}

    ${activePanel === "qtc_map" ? `
      <div class="card" style="margin-bottom:10px; background:var(--surface-2);">
        <div class="card-title"><span>1. Hiệu chỉnh khoảng QT (QTc: Bazett, Fridericia &amp; Framingham)</span></div>
        <div class="grid-2">
          <div>
            <label>Khoảng QT đo được (ms)</label>
            <input type="number" step="1" id="qtcQtMs" value="" placeholder="VD: 440" oninput="recalcQtcAndMap()" />
          </div>
          <div>
            <label>Nhịp tim (lần/phút)</label>
            <input type="number" step="1" id="qtcHr" value="${ptHr}" placeholder="VD: 85" oninput="recalcQtcAndMap()" />
          </div>
          <div>
            <label>Giới tính (ngưỡng tham chiếu)</label>
            <select id="qtcSex" onchange="recalcQtcAndMap()">
              <option value="Nam" ${ptSex === "Nam" ? "selected" : ""}>Nam (QTc BT &lt; 450 ms)</option>
              <option value="Nữ" ${ptSex === "Nữ" ? "selected" : ""}>Nữ (QTc BT &lt; 460 ms)</option>
            </select>
          </div>
        </div>
        <div id="qtcCalcOutput" class="calc-result-box"></div>
      </div>

      <div class="card" style="margin-bottom:0; background:var(--surface-2);">
        <div class="card-title"><span>2. Huyết áp trung bình (MAP / HATB)</span></div>
        <div class="grid-2">
          <div>
            <label>Huyết áp tâm thu (mmHg)</label>
            <input type="number" step="1" id="mapSbp" value="${ptSbp}" placeholder="VD: 110" oninput="recalcQtcAndMap()" />
          </div>
          <div>
            <label>Huyết áp tâm trương (mmHg)</label>
            <input type="number" step="1" id="mapDbp" value="${ptDbp}" placeholder="VD: 70" oninput="recalcQtcAndMap()" />
          </div>
        </div>
        <div id="mapCalcOutput" class="calc-result-box"></div>
      </div>
    ` : ""}

    ${activePanel === "body" ? `
      <div class="card" style="margin-bottom:0; background:var(--surface-2);">
        <div class="card-title"><span>BMI, Cân nặng lý tưởng (IBW Devine 1974) &amp; Cân nặng hiệu chỉnh (AdjBW)</span></div>
        <div class="grid-2">
          <div>
            <label>Giới tính</label>
            <select id="bodySex" onchange="recalcBodyMetrics()">
              <option value="Nam" ${ptSex === "Nam" ? "selected" : ""}>Nam</option>
              <option value="Nữ" ${ptSex === "Nữ" ? "selected" : ""}>Nữ</option>
            </select>
          </div>
          <div>
            <label>Chiều cao (cm)</label>
            <input type="number" step="0.5" id="bodyHeight" value="${ptHeight}" placeholder="VD: 165" oninput="recalcBodyMetrics()" />
          </div>
          <div>
            <label>Cân nặng thực tế (kg)</label>
            <input type="number" step="0.5" id="bodyWeight" value="${ptWeight}" placeholder="VD: 72" oninput="recalcBodyMetrics()" />
          </div>
        </div>
        <div id="bodyCalcOutput" class="calc-result-box"></div>
      </div>
    ` : ""}
  `;

  if (activePanel === "renal") recalcRenalFunctions();
  else if (activePanel === "elec") recalcElecOsmPanel();
  else if (activePanel === "sodium_rx") recalcSodiumRxPanel();
  else if (activePanel === "qtc_map") recalcQtcAndMap();
  else if (activePanel === "body") recalcBodyMetrics();
  else if (activePanel === "ascites") recalcAscitesAnalysis();

  enhanceAllInputsWithClearAndSuggest(box);
}

function recalcRenalFunctions() {
  const age = numValOrNaN("renalAge");
  const sex = document.getElementById("renalSex")?.value || "Nam";
  const wt = numValOrNaN("renalWeight");
  const htRaw = numValOrNaN("renalHeight");
  const ht = (!isNaN(htRaw) && htRaw > 0) ? htRaw : 0;
  const crRaw = numValOrNaN("renalCr");
  const unit = document.getElementById("renalCrUnit")?.value || "umol";
  const cysRaw = numValOrNaN("renalCysC");
  const cysC = (!isNaN(cysRaw) && cysRaw > 0) ? cysRaw : 0;
  const out = document.getElementById("renalCalcOutput");
  if (!out) return;

  if (isNaN(age) || age <= 0 || isNaN(crRaw) || crRaw <= 0) {
    out.innerHTML = `<div class="muted">Nhập <b>Tuổi</b> và <b>Creatinin huyết thanh</b> để tính eGFR (nhập thêm Cân nặng để tính CrCl).</div>`;
    return;
  }

  const crMg = unit === "umol" ? (crRaw / 88.4) : crRaw;
  const isFemale = sex === "Nữ";
  const kappa = isFemale ? 0.7 : 0.9;

  const alphaCr = isFemale ? -0.241 : -0.302;
  const sexFactorEpi = isFemale ? 1.012 : 1.0;
  const ratioCr = crMg / kappa;
  const egfrCr = 142 * Math.pow(Math.min(ratioCr, 1), alphaCr) * Math.pow(Math.max(ratioCr, 1), -1.2) * Math.pow(0.9938, age) * sexFactorEpi;

  const ekfcAge = Math.max(2, age);
  let qVal = isFemale ? 0.70 : 0.90;
  if (ekfcAge <= 25) {
    const lnQ = isFemale
      ? (3.080 + 0.177 * ekfcAge - 0.223 * Math.log(ekfcAge) - 0.00596 * ekfcAge * ekfcAge + 0.0000686 * Math.pow(ekfcAge, 3))
      : (3.200 + 0.259 * ekfcAge - 0.543 * Math.log(ekfcAge) - 0.00763 * ekfcAge * ekfcAge + 0.0000790 * Math.pow(ekfcAge, 3));
    qVal = Math.exp(lnQ) / 88.4;
  }
  const ratioEkfc = crMg / qVal;
  const alphaEkfc = ratioEkfc < 1 ? -0.322 : -1.132;
  const ageFactorEkfc = ekfcAge > 40 ? Math.pow(0.990, ekfcAge - 40) : 1.0;
  const egfrEkfc = 107.3 * Math.pow(ratioEkfc, alphaEkfc) * ageFactorEkfc;

  let egfrCrCys = null;
  if (cysC > 0) {
    const alphaCrCys = isFemale ? -0.219 : -0.144;
    const sexFactorCrCys = isFemale ? 0.963 : 1.0;
    const ratioCys = cysC / 0.8;
    egfrCrCys = 135
      * Math.pow(Math.min(ratioCr, 1), alphaCrCys)
      * Math.pow(Math.max(ratioCr, 1), -0.544)
      * Math.pow(Math.min(ratioCys, 1), -0.323)
      * Math.pow(Math.max(ratioCys, 1), -0.778)
      * Math.pow(0.9961, age)
      * sexFactorCrCys;
  }

  const hasWt = !isNaN(wt) && wt > 0;
  const bsa = (ht > 0 && hasWt) ? Math.sqrt((ht * wt) / 3600) : 0;
  const bsaFactor = bsa > 0 ? (bsa / 1.73) : 0;
  const sexFactorCg = isFemale ? 0.85 : 1.0;
  const crcl = hasWt ? (((140 - age) * wt) / (72 * crMg)) * sexFactorCg : null;

  const refEgfr = egfrCrCys !== null ? egfrCrCys : egfrCr;
  let ckdStage = "G1 (≥ 90)";
  let stageBadge = "badge-ok";
  if (refEgfr < 15) { ckdStage = "G5 (< 15 — Suy thận giai đoạn cuối)"; stageBadge = "badge-danger"; }
  else if (refEgfr < 30) { ckdStage = "G4 (15–29 — Giảm nặng)"; stageBadge = "badge-danger"; }
  else if (refEgfr < 45) { ckdStage = "G3b (30–44 — Giảm vừa-nặng)"; stageBadge = "badge-warn"; }
  else if (refEgfr < 60) { ckdStage = "G3a (45–59 — Giảm nhẹ-vừa)"; stageBadge = "badge-warn"; }
  else if (refEgfr < 90) { ckdStage = "G2 (60–89 — Giảm nhẹ)"; stageBadge = "badge-ok"; }

  const fmtBsa = (val) => bsaFactor > 0 ? ` <span class="muted">→ BSA thật: <b>${(val * bsaFactor).toFixed(1)} mL/phút</b></span>` : "";

  out.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
      <span class="muted" style="font-size:12px;">Phân giai đoạn theo ${egfrCrCys !== null ? "eGFRcr-cys (ưu tiên KDIGO 2024)" : "CKD-EPI 2021 Cr"}</span>
      <span class="badge ${stageBadge}">${ckdStage}</span>
    </div>

    <div style="display:flex; flex-direction:column; gap:5px;">
      <div>
        <strong style="font-size:14.5px; color:#0b2545;">• CKD-EPI 2021 (Cr): ${egfrCr.toFixed(1)} mL/phút/1.73m²</strong>${fmtBsa(egfrCr)}
      </div>
      <div>
        <strong style="font-size:14.5px; color:#0b2545;">• EKFC (Cr): ${egfrEkfc.toFixed(1)} mL/phút/1.73m²</strong>${fmtBsa(egfrEkfc)}
      </div>
      <div>
        ${egfrCrCys !== null
          ? `<strong style="font-size:14.5px; color:#0b2545;">• CKD-EPI 2021 (Cr-CysC): ${egfrCrCys.toFixed(1)} mL/phút/1.73m²</strong>${fmtBsa(egfrCrCys)}`
          : `<span class="muted" style="font-size:13px;">• CKD-EPI 2021 (Cr-CysC): <i>Nhập thêm Cystatin C (mg/L) để tính công thức phối hợp chuẩn KDIGO 2024</i></span>`
        }
      </div>
    </div>

    <div style="margin-top:8px; padding-top:8px; border-top:1px dashed #bfdbfe;">
      ${crcl !== null
        ? `<strong style="font-size:14.5px; color:#0b2545;">CrCl (Cockcroft-Gault): ${crcl.toFixed(1)} mL/phút</strong>`
        : `<span class="muted" style="font-size:13px;">CrCl (Cockcroft-Gault): <i>Nhập thêm Cân nặng (kg) để tính</i></span>`
      }
      <div class="muted" style="margin-top:3px; font-size:12.5px;">
        Creatinin quy đổi: <b>${crMg.toFixed(2)} mg/dL</b> (${(crMg * 88.4).toFixed(0)} µmol/L)
        ${hasWt ? ` • Cân nặng: <b>${wt} kg</b>` : ""}
        ${bsa > 0 ? ` • BSA (Mosteller): <b>${bsa.toFixed(2)} m²</b>` : ` • <i>Nhập chiều cao &amp; cân nặng để quy đổi eGFR theo BSA thật</i>`}
      </div>
    </div>
  `;
}

function recalcElecOsmPanel() {
  // 1. Corrected Na
  const na = numValOrNaN("corrNaVal");
  const gluRaw = numValOrNaN("corrNaGlu");
  const gluUnit = document.getElementById("corrNaGluUnit")?.value || "mmol";
  const naOut = document.getElementById("corrNaOutput");
  if (naOut) {
    if (isNaN(na) || isNaN(gluRaw)) {
      naOut.innerHTML = `<div class="muted">Nhập <b>Na+</b> và <b>Glucose</b> để tính Na+ hiệu chỉnh (Katz &amp; Hillier).</div>`;
    } else {
      const gluMg = gluUnit === "mmol" ? (gluRaw * 18.016) : gluRaw;
      const gluMmol = gluUnit === "mmol" ? gluRaw : (gluRaw / 18.016);
      const delta100 = Math.max(0, (gluMg - 100) / 100);
      const naKatz = na + 1.6 * delta100;
      const naHillier = na + 2.4 * delta100;
      const preferHillier = gluMg > 400;
      naOut.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:4px;">
          <div><strong style="color:#0b2545;">• Katz (1973, +1.6 / 100 mg/dL): ${naKatz.toFixed(1)} mmol/L</strong> ${!preferHillier ? `<span class="badge badge-ok">Thường dùng</span>` : ""}</div>
          <div><strong style="color:#0b2545;">• Hillier (1999, +2.4 / 100 mg/dL): ${naHillier.toFixed(1)} mmol/L</strong> ${preferHillier ? `<span class="badge badge-warn">Ưu tiên khi Glucose &gt; 400 mg/dL</span>` : ""}</div>
        </div>
        <div class="muted" style="margin-top:4px; font-size:12px;">
          Glucose quy đổi: <b>${gluMmol.toFixed(1)} mmol/L</b> (${gluMg.toFixed(0)} mg/dL). Xử trí lâm sàng dựa theo Na+ hiệu chỉnh.
        </div>
      `;
    }
  }

  // 2. Corrected Calcium
  const ca = numValOrNaN("corrCaVal");
  const alb = numValOrNaN("corrCaAlb");
  const caUnit = document.getElementById("corrCaUnit")?.value || "si";
  const caOut = document.getElementById("corrCaOutput");
  if (caOut) {
    if (isNaN(ca) || isNaN(alb)) {
      caOut.innerHTML = `<div class="muted">Nhập <b>Canxi toàn phần</b> và <b>Albumin</b> để tính Canxi hiệu chỉnh.</div>`;
    } else {
      const corrCa = caUnit === "si" ? (ca + 0.02 * (40 - alb)) : (ca + 0.8 * (4.0 - alb));
      const unitStr = caUnit === "si" ? "mmol/L" : "mg/dL";
      const isLow = caUnit === "si" ? corrCa < 2.15 : corrCa < 8.5;
      const isHigh = caUnit === "si" ? corrCa > 2.55 : corrCa > 10.5;
      const badge = isHigh ? `<span class="badge badge-danger">Tăng canxi</span>` : (isLow ? `<span class="badge badge-warn">Hạ canxi</span>` : `<span class="badge badge-ok">Bình thường</span>`);
      caOut.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <strong style="font-size:15px; color:#0b2545;">Canxi hiệu chỉnh: ${corrCa.toFixed(2)} ${unitStr}</strong>
          ${badge}
        </div>
        <div class="muted" style="margin-top:4px; font-size:12px;">
          Tham chiếu: ${caUnit === "si" ? "2.15 – 2.55 mmol/L" : "8.5 – 10.5 mg/dL"}. Nếu nghi ngờ rối loạn nặng, ưu tiên đo Canxi ion hóa (Ca²⁺).
        </div>
      `;
    }
  }

  // 3. Anion Gap & Serum Osmolality
  const cl = numValOrNaN("agClVal");
  const hco3 = numValOrNaN("agHco3Val");
  const ureRaw = numValOrNaN("osmUreVal");
  const ureUnit = document.getElementById("osmUreUnit")?.value || "urea_mmol";
  const measOsm = numValOrNaN("osmMeasuredVal");
  const agOsmOut = document.getElementById("agOsmOutput");
  if (agOsmOut) {
    const parts = [];
    if (!isNaN(na) && !isNaN(cl) && !isNaN(hco3)) {
      const ag = na - (cl + hco3);
      const albGL = !isNaN(alb) ? (caUnit === "conv" ? alb * 10 : alb) : NaN;
      const agCorr = !isNaN(albGL) ? (ag + 0.25 * (40 - albGL)) : null;
      const agRef = agCorr !== null ? agCorr : ag;
      const agBadge = agRef > 12 ? `<span class="badge badge-danger">Tăng AG (&gt; 12)</span>` : `<span class="badge badge-ok">AG bình thường (8–12)</span>`;
      parts.push(`
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <strong style="color:#0b2545;">Anion Gap: ${ag.toFixed(1)} mEq/L${agCorr !== null ? ` • Hiệu chỉnh Albumin: ${agCorr.toFixed(1)} mEq/L` : ""}</strong>
          ${agBadge}
        </div>
      `);
    } else {
      parts.push(`<div class="muted" style="font-size:12.5px;">• Anion Gap: Nhập <b>Na+</b> (ở mục 1), <b>Cl-</b> và <b>HCO3-</b> để tính.</div>`);
    }

    if (!isNaN(na) && !isNaN(gluRaw) && !isNaN(ureRaw)) {
      const gluMmol = gluUnit === "mmol" ? gluRaw : (gluRaw / 18.0);
      const ureMmol = ureUnit === "urea_mmol" ? ureRaw : (ureRaw / 2.8);
      const calcOsm = 2 * na + gluMmol + ureMmol;
      const osmBadge = calcOsm > 295 ? `<span class="badge badge-danger">Tăng thẩm thấu (&gt; 295)</span>` : (calcOsm < 275 ? `<span class="badge badge-warn">Giảm thẩm thấu (&lt; 275)</span>` : `<span class="badge badge-ok">Bình thường (275–295)</span>`);
      let gapHtml = "";
      if (!isNaN(measOsm)) {
        const osmGap = measOsm - calcOsm;
        gapHtml = `<div class="muted" style="font-size:12px; margin-top:2px;">Khoảng trống thẩm thấu (Osmolar Gap): <b>${osmGap.toFixed(1)} mOsm/kg</b> ${osmGap >= 10 ? "— <b style='color:#b91c1c;'>Tăng (≥ 10, nghi ngộ độc rượu/chất thẩm thấu)</b>" : "(Bình thường &lt; 10)"}</div>`;
      }
      parts.push(`
        <div style="margin-top:6px; padding-top:6px; border-top:1px dashed #bfdbfe;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
            <strong style="color:#0b2545;">ALTT máu ước tính: ${calcOsm.toFixed(1)} mOsm/kg</strong>
            ${osmBadge}
          </div>
          ${gapHtml}
        </div>
      `);
    } else {
      parts.push(`<div class="muted" style="font-size:12.5px; margin-top:4px;">• ALTT máu: Nhập <b>Na+</b>, <b>Glucose</b> (mục 1) và <b>Ure/BUN</b> để tính.</div>`);
    }
    agOsmOut.innerHTML = parts.join("");
  }
}

function recalcSodiumRxPanel() {
  const sNa = numValOrNaN("amSerumNa");
  const wt = numValOrNaN("amWeight");
  const factor = Number(document.getElementById("amTbwFactor")?.value || 0.6);
  const infNa = Number(document.getElementById("amInfusateNa")?.value || 154);
  const infK = numValOrNaN("amInfusateK");
  const kAdd = (!isNaN(infK) && infK >= 0) ? infK : 0;
  const targetDelta = numValOrNaN("amTargetDelta");
  const out = document.getElementById("amCalcOutput");
  if (!out) return;

  if (isNaN(sNa) || isNaN(wt) || wt <= 0) {
    out.innerHTML = `<div class="muted">Nhập <b>Na+ máu hiện tại</b> và <b>Cân nặng</b> để tính công thức Adrogue–Madias.</div>`;
    return;
  }

  const tbw = wt * factor;
  const deltaPerLiter = (infNa + kAdd - sNa) / (tbw + 1);
  const deltaSafe = (!isNaN(targetDelta) && targetDelta > 0) ? targetDelta : 6;

  let planHtml = "";
  if (Math.abs(deltaPerLiter) < 0.01) {
    planHtml = `<div class="muted">Dịch truyền gần đẳng trương với Na+ máu hiện tại (ΔNa ≈ 0 mmol/L mỗi lít).</div>`;
  } else {
    const volLiters = deltaSafe / Math.abs(deltaPerLiter);
    const volMl = volLiters * 1000;
    const rateMlHr = volMl / 24;
    const direction = deltaPerLiter > 0 ? "tăng" : "giảm";
    planHtml = `
      <div>• Để ${direction} Na+ <b>${deltaSafe} mmol/L trong 24h</b>: cần khoảng <b>${volMl.toFixed(0)} mL</b> dịch đã chọn (tốc độ trung bình <b>${rateMlHr.toFixed(1)} mL/giờ</b>).</div>
    `;
  }

  let fwdHtml = "";
  if (sNa > 145) {
    const fwd = tbw * (sNa / 140 - 1);
    fwdHtml = `
      <div style="margin-top:6px; padding-top:6px; border-top:1px dashed #bfdbfe;">
        <strong style="color:#0b2545;">Thiếu hụt nước tự do (Free Water Deficit): ${fwd.toFixed(2)} Lít</strong>
        <div class="muted" style="font-size:12px;">Công thức: TBW × (Na/140 − 1). Bù từ từ trong 48–72 giờ (giảm Na+ ≤ 8–10 mmol/L/24h).</div>
      </div>
    `;
  }

  out.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
      <strong style="font-size:15px; color:#0b2545;">ΔNa+ / 1 Lít dịch: ${deltaPerLiter >= 0 ? "+" : ""}${deltaPerLiter.toFixed(2)} mmol/L</strong>
      <span class="badge badge-info">TBW = ${tbw.toFixed(1)} L</span>
    </div>
    ${planHtml}
    ${fwdHtml}
    <div class="muted" style="margin-top:6px; font-size:12px;">
      ⚠️ <b>An toàn:</b> Không chỉnh Na+ quá <b>6–8 mmol/L trong 24 giờ</b> (nguy cơ hủy myelin cầu não ODS hoặc phù não). Kiểm tra lại điện giải đồ mỗi 2–4 giờ khi truyền NaCl 3%.
    </div>
  `;
}

function recalcQtcAndMap() {
  const qt = numValOrNaN("qtcQtMs");
  const hr = numValOrNaN("qtcHr");
  const sex = document.getElementById("qtcSex")?.value || "Nam";
  const qtcOut = document.getElementById("qtcCalcOutput");
  if (qtcOut) {
    if (isNaN(qt) || qt <= 0 || isNaN(hr) || hr <= 0) {
      qtcOut.innerHTML = `<div class="muted">Nhập <b>Khoảng QT (ms)</b> và <b>Nhịp tim</b> để tính QTc.</div>`;
    } else {
      const rr = 60 / hr;
      const qtcBazett = qt / Math.sqrt(rr);
      const qtcFrid = qt / Math.cbrt(rr);
      const qtcFram = qt + 154 * (1 - rr);
      const upper = sex === "Nữ" ? 460 : 450;
      const refVal = (hr < 60 || hr > 100) ? qtcFrid : qtcBazett;
      let badge = `<span class="badge badge-ok">Bình thường (&lt; ${upper} ms)</span>`;
      if (refVal >= 500) badge = `<span class="badge badge-danger">Nguy cơ cao Xoắn đỉnh (≥ 500 ms)</span>`;
      else if (refVal >= upper) badge = `<span class="badge badge-warn">QTc kéo dài (≥ ${upper} ms)</span>`;
      qtcOut.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
          <span class="muted" style="font-size:12px;">RR = ${rr.toFixed(3)} giây • ${(hr < 60 || hr > 100) ? "Ưu tiên Fridericia do nhịp ngoài 60–100" : "Đánh giá theo Bazett"}</span>
          ${badge}
        </div>
        <div><strong style="color:#0b2545;">• Bazett: ${qtcBazett.toFixed(0)} ms</strong></div>
        <div><strong style="color:#0b2545;">• Fridericia: ${qtcFrid.toFixed(0)} ms</strong></div>
        <div class="muted" style="font-size:12.5px;">• Framingham: <b>${qtcFram.toFixed(0)} ms</b></div>
      `;
    }
  }

  const sbp = numValOrNaN("mapSbp");
  const dbp = numValOrNaN("mapDbp");
  const mapOut = document.getElementById("mapCalcOutput");
  if (mapOut) {
    if (isNaN(sbp) || sbp <= 0 || isNaN(dbp) || dbp <= 0) {
      mapOut.innerHTML = `<div class="muted">Nhập <b>HATT</b> và <b>HATTr</b> để tính Huyết áp trung bình (MAP).</div>`;
    } else {
      const mapVal = (sbp + 2 * dbp) / 3;
      const badge = mapVal < 65
        ? `<span class="badge badge-danger">Thấp (&lt; 65 mmHg — Giảm tưới máu tạng)</span>`
        : (mapVal > 105 ? `<span class="badge badge-warn">Cao (&gt; 105 mmHg)</span>` : `<span class="badge badge-ok">Đạt mục tiêu (≥ 65 mmHg)</span>`);
      mapOut.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <strong style="font-size:15px; color:#0b2545;">MAP (HATB): ${mapVal.toFixed(1)} mmHg</strong>
          ${badge}
        </div>
      `;
    }
  }
}

function recalcBodyMetrics() {
  const sex = document.getElementById("bodySex")?.value || "Nam";
  const ht = numValOrNaN("bodyHeight");
  const wt = numValOrNaN("bodyWeight");
  const out = document.getElementById("bodyCalcOutput");
  if (!out) return;

  if (isNaN(ht) || ht <= 0) {
    out.innerHTML = `<div class="muted">Nhập <b>Chiều cao (cm)</b> (và Cân nặng nếu có) để tính BMI, IBW và AdjBW.</div>`;
    return;
  }

  const htInches = ht / 2.54;
  const ibw = (sex === "Nữ" ? 45.5 : 50.0) + 2.3 * (htInches - 60);
  const vt6 = ibw * 6;
  const vt8 = ibw * 8;

  let bmiHtml = `<div class="muted" style="font-size:13px;">• Nhập thêm <b>Cân nặng thực tế</b> để tính BMI &amp; Cân nặng hiệu chỉnh (AdjBW).</div>`;
  if (!isNaN(wt) && wt > 0) {
    const htM = ht / 100;
    const bmi = wt / (htM * htM);
    const adjBw = ibw + 0.4 * (wt - ibw);
    let asiaClass = "Bình thường (18.5–22.9)";
    let badge = "badge-ok";
    if (bmi < 18.5) { asiaClass = "Gầy (< 18.5)"; badge = "badge-warn"; }
    else if (bmi >= 30) { asiaClass = "Béo phì độ II (≥ 30)"; badge = "badge-danger"; }
    else if (bmi >= 25) { asiaClass = "Béo phì độ I (25–29.9)"; badge = "badge-danger"; }
    else if (bmi >= 23) { asiaClass = "Thừa cân (23–24.9)"; badge = "badge-warn"; }

    bmiHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
        <strong style="font-size:15px; color:#0b2545;">BMI: ${bmi.toFixed(1)} kg/m²</strong>
        <span class="badge ${badge}">Châu Á: ${asiaClass}</span>
      </div>
      <div><strong style="color:#0b2545;">• Cân nặng hiệu chỉnh (AdjBW): ${adjBw.toFixed(1)} kg</strong> ${wt > ibw * 1.2 ? `<span class="badge badge-info">Ưu tiên tính liều thuốc/dinh dưỡng (Thực tế &gt; 120% IBW)</span>` : ""}</div>
    `;
  }

  out.innerHTML = `
    ${bmiHtml}
    <div style="margin-top:6px; padding-top:6px; border-top:1px dashed #bfdbfe;">
      <div><strong style="color:#0b2545;">• Cân nặng lý tưởng (IBW — Devine 1974): ${ibw.toFixed(1)} kg</strong></div>
      <div class="muted" style="font-size:12.5px; margin-top:2px;">
        Thể tích khí lưu thông mục tiêu (Vt 6–8 mL/kg IBW): <b>${vt6.toFixed(0)} – ${vt8.toFixed(0)} mL</b>
      </div>
    </div>
  `;
}

/* ---------------- GRACE ACS MODAL ---------------- */

const WONG_BAKER_FACES = [
  {
    score: 0,
    title: "Không đau",
    desc: "Thoải mái, không đau chút nào",
    color: "#16a34a",
    bg: "#f0fdf4",
    svg: `<svg viewBox="0 0 80 80" width="64" height="64"><circle cx="40" cy="40" r="34" fill="#dcfce7" stroke="#16a34a" stroke-width="3"/><circle cx="28" cy="33" r="4" fill="#14532d"/><circle cx="52" cy="33" r="4" fill="#14532d"/><path d="M 24 47 Q 40 60 56 47" fill="none" stroke="#14532d" stroke-width="3.5" stroke-linecap="round"/></svg>`
  },
  {
    score: 2,
    title: "Đau rất nhẹ",
    desc: "Hơi khó chịu / đau thoáng qua",
    color: "#65a30d",
    bg: "#f7fee7",
    svg: `<svg viewBox="0 0 80 80" width="64" height="64"><circle cx="40" cy="40" r="34" fill="#ecfccb" stroke="#65a30d" stroke-width="3"/><circle cx="28" cy="33" r="4" fill="#365314"/><circle cx="52" cy="33" r="4" fill="#365314"/><path d="M 27 50 Q 40 53 53 50" fill="none" stroke="#365314" stroke-width="3.5" stroke-linecap="round"/></svg>`
  },
  {
    score: 4,
    title: "Đau nhẹ – vừa",
    desc: "Đau rõ hơn, hơi nhăn mặt",
    color: "#ca8a04",
    bg: "#fefce8",
    svg: `<svg viewBox="0 0 80 80" width="64" height="64"><circle cx="40" cy="40" r="34" fill="#fef9c3" stroke="#ca8a04" stroke-width="3"/><path d="M 22 25 L 33 28" stroke="#713f12" stroke-width="2.5" stroke-linecap="round"/><path d="M 58 25 L 47 28" stroke="#713f12" stroke-width="2.5" stroke-linecap="round"/><circle cx="28" cy="34" r="4" fill="#713f12"/><circle cx="52" cy="34" r="4" fill="#713f12"/><line x1="27" y1="52" x2="53" y2="52" stroke="#713f12" stroke-width="3.5" stroke-linecap="round"/></svg>`
  },
  {
    score: 6,
    title: "Đau vừa – nhiều",
    desc: "Nhăn mặt rõ, ảnh hưởng sinh hoạt",
    color: "#ea580c",
    bg: "#fff7ed",
    svg: `<svg viewBox="0 0 80 80" width="64" height="64"><circle cx="40" cy="40" r="34" fill="#ffedd5" stroke="#ea580c" stroke-width="3"/><path d="M 21 26 L 34 30" stroke="#7c2d12" stroke-width="3" stroke-linecap="round"/><path d="M 59 26 L 46 30" stroke="#7c2d12" stroke-width="3" stroke-linecap="round"/><circle cx="28" cy="36" r="4" fill="#7c2d12"/><circle cx="52" cy="36" r="4" fill="#7c2d12"/><path d="M 26 55 Q 40 46 54 55" fill="none" stroke="#7c2d12" stroke-width="3.5" stroke-linecap="round"/></svg>`
  },
  {
    score: 8,
    title: "Đau rất nhiều",
    desc: "Nhăn nhó dữ dội, khó chịu nặng",
    color: "#dc2626",
    bg: "#fef2f2",
    svg: `<svg viewBox="0 0 80 80" width="64" height="64"><circle cx="40" cy="40" r="34" fill="#fee2e2" stroke="#dc2626" stroke-width="3"/><path d="M 20 24 L 35 31" stroke="#7f1d1d" stroke-width="3.2" stroke-linecap="round"/><path d="M 60 24 L 45 31" stroke="#7f1d1d" stroke-width="3.2" stroke-linecap="round"/><path d="M 23 36 L 33 34" stroke="#7f1d1d" stroke-width="3.2" stroke-linecap="round"/><path d="M 57 36 L 47 34" stroke="#7f1d1d" stroke-width="3.2" stroke-linecap="round"/><path d="M 25 56 Q 40 43 55 56" fill="none" stroke="#7f1d1d" stroke-width="3.8" stroke-linecap="round"/></svg>`
  },
  {
    score: 10,
    title: "Đau dữ dội nhất",
    desc: "Đau không thể chịu nổi, khóc/vật vã",
    color: "#991b1b",
    bg: "#fef2f2",
    svg: `<svg viewBox="0 0 80 80" width="64" height="64"><circle cx="40" cy="40" r="34" fill="#fecaca" stroke="#991b1b" stroke-width="3.2"/><path d="M 20 23 L 35 31" stroke="#450a0a" stroke-width="3.5" stroke-linecap="round"/><path d="M 60 23 L 45 31" stroke="#450a0a" stroke-width="3.5" stroke-linecap="round"/><path d="M 23 35 L 33 38 L 23 41" fill="none" stroke="#450a0a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M 57 35 L 47 38 L 57 41" fill="none" stroke="#450a0a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="46" r="2.5" fill="#2563eb"/><circle cx="56" cy="46" r="2.5" fill="#2563eb"/><path d="M 25 58 Q 40 42 55 58 Z" fill="#7f1d1d" stroke="#450a0a" stroke-width="2.5" stroke-linejoin="round"/></svg>`
  }
];

function openPainFacesModal() {
  const pt = uiState.isStandaloneToolsMode ? null : getCurrentPatient();
  const prevAsm = pt ? getLatestAssessmentForTool(pt, "pain_wong_baker_faces") : null;
  const initScore = prevAsm && prevAsm.score !== undefined ? Number(prevAsm.score) : 0;
  const initNote = prevAsm?.painLocation || "";

  const modal = document.getElementById("modalContent");
  modal.style.maxWidth = "680px";
  modal.innerHTML = `
    <div class="modal-header">
      <div>
        <strong>Thang điểm Đau Gương mặt (Wong-Baker FACES / NRS 0–10)</strong>
        <div class="muted">Đưa màn hình cho bệnh nhân chọn gương mặt phù hợp nhất với mức độ đau hiện tại</div>
      </div>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>

    <div id="painFacesGrid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(145px, 1fr)); gap:8px; margin-bottom:12px;">
      ${WONG_BAKER_FACES.map(f => `
        <button type="button" class="pain-face-card" data-score="${f.score}" onclick="selectPainFaceScore(${f.score})"
          style="display:flex; flex-direction:column; align-items:center; text-align:center; gap:6px; padding:10px 8px; border-radius:12px; border:2px solid var(--border); background:${f.bg}; cursor:pointer; transition:transform .12s, box-shadow .12s;">
          ${f.svg}
          <div style="font-size:16px; font-weight:800; color:${f.color};">${f.score} điểm</div>
          <div style="font-size:13px; font-weight:700; color:#0f172a;">${f.title}</div>
          <div style="font-size:11.5px; color:#475569; line-height:1.3;">${f.desc}</div>
        </button>
      `).join("")}
    </div>

    <div style="background:var(--surface-2); padding:10px 12px; border-radius:10px; border:1px solid var(--border); margin-bottom:10px;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
        <label style="margin:0;">Thước số chi tiết NRS (0–10):</label>
        <strong id="painScoreValLabel" style="font-size:16px; color:#0b2545;">${initScore} / 10</strong>
      </div>
      <input type="range" id="painNrsSlider" min="0" max="10" step="1" value="${initScore}" oninput="selectPainFaceScore(Number(this.value))" style="width:100%;" />
      <div style="display:flex; justify-content:space-between; font-size:11px; color:#64748b; margin-top:2px;">
        <span>0 (Không đau)</span><span>2</span><span>4</span><span>6</span><span>8</span><span>10 (Dữ dội nhất)</span>
      </div>
    </div>

    <div style="margin-bottom:10px;">
      <label>Vị trí &amp; tính chất đau (tùy chọn)</label>
      <input type="text" id="painLocationInput" value="${escapeHtmlBasic(initNote)}" placeholder="VD: Đau thượng vị âm ỉ, đau ngực trái lan vai..." />
    </div>

    <div id="painEvalPreviewBox" class="calc-result-box"></div>

    ${pt ? `
      <div style="margin-top:12px; display:flex; gap:8px;">
        <button type="button" class="btn-primary" style="flex:1;" onclick="savePainFacesAssessment()">Lưu kết quả vào hồ sơ</button>
      </div>
    ` : `
      <div style="margin-top:12px;">
        <button type="button" class="btn-primary" style="width:100%;" onclick="openStandaloneToolsModal()">← Quay lại Bộ công cụ nháp</button>
      </div>
    `}
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  selectPainFaceScore(initScore);
}

function getPainSeverityMeta(score) {
  if (score <= 0) return { label: "Không đau (0/10)", isAbnormal: false, advice: "Chưa cần can thiệp giảm đau." };
  if (score <= 3) return { label: `Đau nhẹ (${score}/10)`, isAbnormal: false, advice: "Theo dõi, biện pháp không dùng thuốc hoặc giảm đau bậc 1 (Paracetamol) nếu cần." };
  if (score <= 6) return { label: `Đau trung bình (${score}/10)`, isAbnormal: true, advice: "Cần xử trí giảm đau (bậc 1–2 theo WHO, tìm & điều trị nguyên nhân) và đánh giá lại sau can thiệp." };
  return { label: `Đau nặng / dữ dội (${score}/10)`, isAbnormal: true, advice: "Ưu tiên giảm đau tích cực (cân nhắc opioid bậc 2–3 nếu phù hợp lâm sàng) & đánh giá cấp cứu nguyên nhân." };
}

function selectPainFaceScore(score) {
  const s = Math.max(0, Math.min(10, Number(score || 0)));
  const slider = document.getElementById("painNrsSlider");
  if (slider) slider.value = s;
  const lbl = document.getElementById("painScoreValLabel");
  if (lbl) lbl.textContent = `${s} / 10`;

  const nearestFace = Math.round(s / 2) * 2;
  document.querySelectorAll("#painFacesGrid .pain-face-card").forEach(card => {
    const cs = Number(card.dataset.score);
    if (cs === nearestFace) {
      card.style.borderColor = "#0284c7";
      card.style.boxShadow = "0 0 0 3px rgba(2,132,199,0.22)";
      card.style.transform = "scale(1.02)";
    } else {
      card.style.borderColor = "var(--border)";
      card.style.boxShadow = "none";
      card.style.transform = "none";
    }
  });

  const meta = getPainSeverityMeta(s);
  const box = document.getElementById("painEvalPreviewBox");
  if (box) {
    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <strong>${meta.label}</strong>
        <span class="badge ${meta.isAbnormal ? "badge-danger" : "badge-ok"}">${meta.isAbnormal ? "Cần xử trí giảm đau" : "Mức nhẹ / ổn"}</span>
      </div>
      <div style="margin-top:6px;">${meta.advice}</div>
    `;
  }
}

function savePainFacesAssessment() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const score = Number(document.getElementById("painNrsSlider")?.value ?? 0);
  const loc = (document.getElementById("painLocationInput")?.value || "").trim();
  const meta = getPainSeverityMeta(score);
  const ts = getLocalDateTimeStr();

  pushUndoSnapshot();
  pt.assessments = (pt.assessments || []).filter(a => a.toolId !== "pain_wong_baker_faces");
  pt.assessments.unshift({
    id: "ASM-" + Date.now(),
    toolId: "pain_wong_baker_faces",
    toolName: "Thang điểm Đau Gương mặt (Wong-Baker FACES / NRS)",
    score,
    maxScore: 10,
    scoreText: `${score}/10đ`,
    painLocation: loc,
    isAbnormal: meta.isAbnormal,
    summary: `${meta.label}${loc ? ` (${loc})` : ""} — ${meta.advice}`,
    timestamp: ts
  });
  saveDb(pt.id);
  closeModal();
  renderToolsSection(pt);
  if (uiState.activeSection === "overview") renderOverviewSection(pt);
  showToast("Đã lưu đánh giá mức độ đau vào hồ sơ");
}

function openGraceEvaluatorModal() {
  const isScratchpad = !!uiState.isStandaloneToolsMode;
  const pt = isScratchpad ? null : getCurrentPatient();
  const latestV = pt && pt.vitals_history && pt.vitals_history[0];
  const crLab = pt ? getPtLabVal(pt, "CR") : NaN;

  const defAge = pt && pt.age ? Number(pt.age) : "";
  const defCr = !isNaN(crLab) && crLab > 0 ? crLab : "";
  const defHr = latestV && latestV.hr ? Number(latestV.hr) : "";
  const defSbp = latestV && latestV.sbp ? Number(latestV.sbp) : "";

  const modal = document.getElementById("modalContent");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-header">
      <div>
        <strong>Thang điểm GRACE ACS (Tiên lượng tử vong)</strong>
        <div class="muted">${isScratchpad ? "Chế độ tính nháp (không lưu hồ sơ)" : "Đánh giá nguy cơ Hội chứng vành cấp"}</div>
      </div>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>

    <div class="grid-2">
      <div>
        <label>Tuổi (năm)</label>
        <input type="number" id="graceAge" value="${defAge}" min="18" max="120" placeholder="VD: 65" oninput="recalcGraceAcs()" />
      </div>
      <div>
        <label>Nhịp tim (lần/phút)</label>
        <input type="number" id="graceHr" value="${defHr}" min="20" max="250" placeholder="VD: 88" oninput="recalcGraceAcs()" />
      </div>
      <div>
        <label>Huyết áp tâm thu (mmHg)</label>
        <input type="number" id="graceSbp" value="${defSbp}" min="40" max="280" placeholder="VD: 120" oninput="recalcGraceAcs()" />
      </div>
      <div>
        <label>Creatinin huyết thanh</label>
        <div style="display:flex; gap:6px;">
          <input type="number" step="0.01" id="graceCr" value="${defCr}" placeholder="VD: 90" style="flex:1;" oninput="recalcGraceAcs()" />
          <select id="graceCrUnit" style="width:110px; flex-shrink:0;" onchange="recalcGraceAcs()">
            <option value="umol" selected>µmol/L</option>
            <option value="mg">mg/dL</option>
          </select>
        </div>
      </div>
      <div style="grid-column:1/-1;">
        <label>Phân độ Killip lúc nhập viện</label>
        <select id="graceKillip" onchange="recalcGraceAcs()">
          <option value="0">Killip I — Không có dấu hiệu suy tim (+0đ)</option>
          <option value="20">Killip II — Ran ẩm &lt; 50% phế trường / TM cổ nổi / T3 (+20đ)</option>
          <option value="39">Killip III — Phù phổi cấp (+39đ)</option>
          <option value="59">Killip IV — Sốc tim (+59đ)</option>
        </select>
      </div>
    </div>

    <div style="margin-top:8px; display:flex; flex-direction:column; gap:6px;">
      <label class="check-item-row" style="margin:0;">
        <input type="checkbox" id="graceArrest" onchange="recalcGraceAcs()" />
        <span>Ngừng tim lúc nhập viện (+39 điểm)</span>
      </label>
      <label class="check-item-row" style="margin:0;">
        <input type="checkbox" id="graceStDev" onchange="recalcGraceAcs()" />
        <span>Biến đổi đoạn ST (ST chênh lên / chênh xuống) (+28 điểm)</span>
      </label>
      <label class="check-item-row" style="margin:0;">
        <input type="checkbox" id="graceEnzyme" onchange="recalcGraceAcs()" />
        <span>Tăng men tim (Troponin / CK-MB) (+14 điểm)</span>
      </label>
    </div>

    <div id="graceCalcOutput" class="calc-result-box"></div>

    <div class="modal-footer-actions">
      ${isScratchpad ? `
        <button type="button" class="btn-primary" style="flex:1;" onclick="openStandaloneToolsModal()">← Quay lại Bộ công cụ nháp</button>
      ` : (pt ? `
        <button type="button" class="btn-primary" style="flex:1;" onclick="saveGraceAssessmentToPatient()">Lưu kết quả GRACE vào hồ sơ</button>
      ` : "")}
    </div>
  `;

  document.getElementById("modalBackdrop").classList.add("open");
  recalcGraceAcs();
  enhanceAllInputsWithClearAndSuggest(modal);
}

function computeGraceAcsScore() {
  const age = numValOrNaN("graceAge");
  const hr = numValOrNaN("graceHr");
  const sbp = numValOrNaN("graceSbp");
  const crRaw = numValOrNaN("graceCr");
  const ready = !isNaN(age) && age > 0 && !isNaN(hr) && hr > 0 && !isNaN(sbp) && sbp > 0 && !isNaN(crRaw) && crRaw > 0;
  const crUnit = document.getElementById("graceCrUnit")?.value || "umol";
  const crMg = crUnit === "umol" ? (crRaw / 88.4) : crRaw;

  const killipPts = Number(document.getElementById("graceKillip")?.value || 0);
  const arrestPts = document.getElementById("graceArrest")?.checked ? 39 : 0;
  const stPts = document.getElementById("graceStDev")?.checked ? 28 : 0;
  const enzPts = document.getElementById("graceEnzyme")?.checked ? 14 : 0;

  let agePts = 0;
  if (age >= 90) agePts = 100;
  else if (age >= 80) agePts = 91;
  else if (age >= 70) agePts = 75;
  else if (age >= 60) agePts = 58;
  else if (age >= 50) agePts = 41;
  else if (age >= 40) agePts = 25;
  else if (age >= 30) agePts = 8;

  let hrPts = 0;
  if (hr >= 200) hrPts = 46;
  else if (hr >= 150) hrPts = 38;
  else if (hr >= 110) hrPts = 24;
  else if (hr >= 90) hrPts = 15;
  else if (hr >= 70) hrPts = 9;
  else if (hr >= 50) hrPts = 3;

  let sbpPts = 0;
  if (sbp < 80) sbpPts = 58;
  else if (sbp < 100) sbpPts = 53;
  else if (sbp < 120) sbpPts = 43;
  else if (sbp < 140) sbpPts = 34;
  else if (sbp < 160) sbpPts = 24;
  else if (sbp < 200) sbpPts = 10;

  let crPts = 1;
  if (crMg >= 4.0) crPts = 28;
  else if (crMg >= 2.0) crPts = 21;
  else if (crMg >= 1.6) crPts = 13;
  else if (crMg >= 1.2) crPts = 10;
  else if (crMg >= 0.8) crPts = 7;
  else if (crMg >= 0.4) crPts = 4;

  const total = agePts + hrPts + sbpPts + crPts + killipPts + arrestPts + stPts + enzPts;
  return { ready, total, crMg, agePts, hrPts, sbpPts, crPts, killipPts, arrestPts, stPts, enzPts };
}

function recalcGraceAcs() {
  const out = document.getElementById("graceCalcOutput");
  if (!out) return;
  const g = computeGraceAcsScore();
  if (!g.ready) {
    out.innerHTML = `<div class="muted">Nhập đầy đủ <b>Tuổi, Nhịp tim, HATT, Creatinin</b> để tính điểm GRACE ACS.</div>`;
    return;
  }

  let riskLabel = "Nguy cơ thấp (≤ 108)";
  let riskBadge = "badge-ok";
  let note = "Tỷ lệ tử vong nội viện ước tính < 1%.";
  if (g.total > 140) {
    riskLabel = "Nguy cơ cao (> 140)";
    riskBadge = "badge-danger";
    note = "Tỷ lệ tử vong nội viện ước tính > 3% — cân nhắc chiến lược xâm lấn / chụp mạch vành sớm (< 24h).";
  } else if (g.total >= 109) {
    riskLabel = "Nguy cơ trung bình (109–140)";
    riskBadge = "badge-warn";
    note = "Tỷ lệ tử vong nội viện ước tính 1–3% — theo dõi sát & đánh giá chỉ định can thiệp.";
  }

  out.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
      <strong style="font-size:16px; color:#0b2545;">Điểm GRACE ACS: ${g.total} điểm</strong>
      <span class="badge ${riskBadge}">${riskLabel}</span>
    </div>
    <div style="margin-top:5px;">${note}</div>
    <div class="muted" style="margin-top:4px; font-size:12px;">
      Chi tiết: Tuổi (+${g.agePts}), Mạch (+${g.hrPts}), HATT (+${g.sbpPts}), Cr ${g.crMg.toFixed(2)} mg/dL (+${g.crPts}), Killip (+${g.killipPts}), Ngừng tim (+${g.arrestPts}), ST (+${g.stPts}), Men tim (+${g.enzPts})
    </div>
  `;
}

function saveGraceAssessmentToPatient() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const g = computeGraceAcsScore();
  if (!g.ready) return alert("Vui lòng nhập đầy đủ Tuổi, Nhịp tim, HATT và Creatinin.");
  const isAbnormal = g.total > 108;
  const riskText = g.total > 140 ? "Nguy cơ cao (>140)" : (g.total >= 109 ? "Nguy cơ trung bình (109–140)" : "Nguy cơ thấp (≤108)");
  const now = new Date();
  const ts = getLocalDateTimeStr(now);

  pushUndoSnapshot();
  pt.assessments = (pt.assessments || []).filter(a => a.toolId !== "cv_grace_acs_calc");
  pt.assessments.unshift({
    id: "ASM-" + Date.now(),
    toolId: "cv_grace_acs_calc",
    toolName: "GRACE ACS Risk Score",
    score: g.total,
    maxScore: 372,
    scoreText: `${g.total}đ`,
    checkedIndices: [],
    isAbnormal,
    summary: `${g.total} điểm — ${riskText}`,
    timestamp: ts
  });
  saveDb(pt.id);
  showToast(`Đã lưu GRACE (${g.total} điểm) vào hồ sơ`);
  closeModal();
  if (uiState.activeSection === "overview") renderOverviewSection(pt);
  if (uiState.activeSection === "tools") renderToolsSection(pt);
}

/* ---------------- WELLS DVT & WELLS PE MODALS ---------------- */
const WELLS_DVT_ITEMS = [
  { label: "Ung thư đang tiến triển (đang điều trị trong vòng 6 tháng hoặc chăm sóc giảm nhẹ)", pts: 1 },
  { label: "Liệt, yếu chi dưới hoặc mới bó bột bất động chi dưới", pts: 1 },
  { label: "Nằm bất động tại giường > 3 ngày hoặc đại phẫu trong vòng 12 tuần qua", pts: 1 },
  { label: "Ấn đau khu trú dọc theo đường đi hệ tĩnh mạch sâu", pts: 1 },
  { label: "Sưng phù toàn bộ một bên chân", pts: 1 },
  { label: "Chu vi bắp chân sưng > 3 cm so với bên lành (đo dưới lồi củ chày 10 cm)", pts: 1 },
  { label: "Phù ấn lõm khu trú ở chân có triệu chứng", pts: 1 },
  { label: "Giãn tĩnh mạch nông tuần hoàn bàng hệ (không phải suy giãn tĩnh mạch mạn)", pts: 1 },
  { label: "Tiền sử đã từng được chẩn đoán huyết khối tĩnh mạch sâu (DVT)", pts: 1 },
  { label: "Có chẩn đoán khác có khả năng tương đương hoặc cao hơn DVT (-2 điểm)", pts: -2 }
];

function openWellsDvtModal() {
  const isScratchpad = !!uiState.isStandaloneToolsMode;
  const pt = isScratchpad ? null : getCurrentPatient();
  const prevAsm = pt ? getLatestAssessmentForTool(pt, "cv_wells_dvt_calc") : null;
  const prevSet = new Set(prevAsm && Array.isArray(prevAsm.checkedIndices) ? prevAsm.checkedIndices : []);

  const modal = document.getElementById("modalContent");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-header">
      <div>
        <strong>Thang điểm Wells DVT (Huyết khối tĩnh mạch sâu)</strong>
        <div class="muted">${isScratchpad ? "Chế độ tính nháp" : "Phân tầng nguy cơ 2-tier & 3-tier"}</div>
      </div>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div id="wellsDvtBox">
      ${WELLS_DVT_ITEMS.map((it, idx) => `
        <label class="check-item-row">
          <input type="checkbox" class="wells-dvt-chk" data-idx="${idx}" data-pts="${it.pts}" ${prevSet.has(idx) ? "checked" : ""} onchange="recalcWellsDvt()" />
          <span style="flex:1;">${it.label} <b>(${it.pts > 0 ? `+${it.pts}` : it.pts}đ)</b></span>
        </label>
      `).join("")}
    </div>
    <div id="wellsDvtOutput" class="calc-result-box"></div>
    <div class="modal-footer-actions">
      ${isScratchpad
        ? `<button type="button" class="btn-primary" style="flex:1;" onclick="openStandaloneToolsModal()">← Quay lại Bộ công cụ nháp</button>`
        : (pt ? `<button type="button" class="btn-primary" style="flex:1;" onclick="saveWellsDvtToPatient()">Lưu Wells DVT vào hồ sơ</button>` : "")}
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  recalcWellsDvt();
}

function recalcWellsDvt() {
  const out = document.getElementById("wellsDvtOutput");
  if (!out) return;
  const chks = Array.from(document.querySelectorAll(".wells-dvt-chk"));
  const score = chks.filter(c => c.checked).reduce((s, c) => s + Number(c.dataset.pts || 0), 0);
  const tier2 = score >= 2 ? "DVT có khả năng cao (≥ 2)" : "DVT ít khả năng (< 2)";
  let tier3 = "Nguy cơ thấp (≤ 0)";
  let badge = "badge-ok";
  if (score >= 3) { tier3 = "Nguy cơ cao (≥ 3)"; badge = "badge-danger"; }
  else if (score >= 1) { tier3 = "Nguy cơ trung bình (1–2)"; badge = "badge-warn"; }
  const action = score >= 2
    ? "Chỉ định siêu âm Doppler tĩnh mạch chi dưới ép tĩnh mạch ngay."
    : "Định lượng D-dimer: nếu âm tính → loại trừ DVT; nếu dương tính → siêu âm Doppler.";

  out.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
      <strong style="font-size:16px; color:#0b2545;">Điểm Wells DVT: ${score} điểm</strong>
      <span class="badge ${badge}">${tier2} • ${tier3}</span>
    </div>
    <div style="margin-top:5px;">${action}</div>
  `;
}

function saveWellsDvtToPatient() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const chks = Array.from(document.querySelectorAll(".wells-dvt-chk"));
  const checkedIndices = chks.filter(c => c.checked).map(c => Number(c.dataset.idx));
  const score = chks.filter(c => c.checked).reduce((s, c) => s + Number(c.dataset.pts || 0), 0);
  const isAbnormal = score >= 2;
  const now = new Date();
  const ts = getLocalDateTimeStr(now);

  pushUndoSnapshot();
  pt.assessments = (pt.assessments || []).filter(a => a.toolId !== "cv_wells_dvt_calc");
  pt.assessments.unshift({
    id: "ASM-" + Date.now(),
    toolId: "cv_wells_dvt_calc",
    toolName: "Wells DVT Score",
    score,
    maxScore: 9,
    scoreText: `${score}đ`,
    checkedIndices,
    isAbnormal,
    summary: `${score} điểm — ${score >= 2 ? "DVT có khả năng cao (≥2)" : "DVT ít khả năng (<2)"}`,
    timestamp: ts
  });
  saveDb(pt.id);
  showToast(`Đã lưu Wells DVT (${score}đ)`);
  closeModal();
  if (uiState.activeSection === "overview") renderOverviewSection(pt);
  if (uiState.activeSection === "tools") renderToolsSection(pt);
}

const WELLS_PE_ITEMS = [
  { label: "Dấu hiệu & triệu chứng lâm sàng của DVT (sưng đau bắp chân, ấn đau hệ TM sâu)", pts: 3 },
  { label: "Thuyên tắc phổi (PE) là chẩn đoán khả dĩ nhất hoặc ít nhất tương đương các chẩn đoán khác", pts: 3 },
  { label: "Nhịp tim > 100 lần/phút", pts: 1.5, autoKey: "hr100" },
  { label: "Bất động ≥ 3 ngày hoặc phẫu thuật trong 4 tuần trước", pts: 1.5 },
  { label: "Tiền sử đã được chẩn đoán PE hoặc DVT", pts: 1.5 },
  { label: "Ho ra máu", pts: 1 },
  { label: "Bệnh lý ác tính (đang điều trị trong 6 tháng qua hoặc chăm sóc giảm nhẹ)", pts: 1 }
];

function openWellsPeModal() {
  const isScratchpad = !!uiState.isStandaloneToolsMode;
  const pt = isScratchpad ? null : getCurrentPatient();
  const prevAsm = pt ? getLatestAssessmentForTool(pt, "cv_wells_pe_calc") : null;
  const prevSet = new Set(prevAsm && Array.isArray(prevAsm.checkedIndices) ? prevAsm.checkedIndices : []);
  const latestV = pt && pt.vitals_history && pt.vitals_history[0];
  const autoHr100 = !!(pt && latestV && Number(latestV.hr || 0) > 100);

  const modal = document.getElementById("modalContent");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-header">
      <div>
        <strong>Thang điểm Wells PE (Thuyên tắc phổi)</strong>
        <div class="muted">${isScratchpad ? "Chế độ tính nháp" : "Phân tầng nguy cơ 2-tier & 3-tier"}</div>
      </div>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div id="wellsPeBox">
      ${WELLS_PE_ITEMS.map((it, idx) => {
        const isChecked = prevSet.has(idx) || (it.autoKey === "hr100" && autoHr100);
        return `
          <label class="check-item-row">
            <input type="checkbox" class="wells-pe-chk" data-idx="${idx}" data-pts="${it.pts}" ${isChecked ? "checked" : ""} onchange="recalcWellsPe()" />
            <span style="flex:1;">${it.label} <b>(+${it.pts}đ)</b></span>
          </label>
        `;
      }).join("")}
    </div>
    <div id="wellsPeOutput" class="calc-result-box"></div>
    <div class="modal-footer-actions">
      ${isScratchpad
        ? `<button type="button" class="btn-primary" style="flex:1;" onclick="openStandaloneToolsModal()">← Quay lại Bộ công cụ nháp</button>`
        : (pt ? `<button type="button" class="btn-primary" style="flex:1;" onclick="saveWellsPeToPatient()">Lưu Wells PE vào hồ sơ</button>` : "")}
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  recalcWellsPe();
}

function recalcWellsPe() {
  const out = document.getElementById("wellsPeOutput");
  if (!out) return;
  const chks = Array.from(document.querySelectorAll(".wells-pe-chk"));
  const score = chks.filter(c => c.checked).reduce((s, c) => s + Number(c.dataset.pts || 0), 0);
  const tier2 = score > 4 ? "PE có khả năng cao (> 4)" : "PE ít khả năng (≤ 4)";
  let tier3 = "Nguy cơ thấp (< 2)";
  let badge = "badge-ok";
  if (score > 6) { tier3 = "Nguy cơ cao (> 6)"; badge = "badge-danger"; }
  else if (score >= 2) { tier3 = "Nguy cơ trung bình (2–6)"; badge = "badge-warn"; }
  const action = score > 4
    ? "Chỉ định chụp CT mạch máu phổi (CTPA) xác định chẩn đoán."
    : "Định lượng D-dimer (theo ngưỡng hiệu chỉnh tuổi nếu > 50 tuổi); nếu dương tính → CTPA.";

  out.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
      <strong style="font-size:16px; color:#0b2545;">Điểm Wells PE: ${score} điểm</strong>
      <span class="badge ${badge}">${tier2} • ${tier3}</span>
    </div>
    <div style="margin-top:5px;">${action}</div>
  `;
}

function saveWellsPeToPatient() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const chks = Array.from(document.querySelectorAll(".wells-pe-chk"));
  const checkedIndices = chks.filter(c => c.checked).map(c => Number(c.dataset.idx));
  const score = chks.filter(c => c.checked).reduce((s, c) => s + Number(c.dataset.pts || 0), 0);
  const isAbnormal = score > 4;
  const now = new Date();
  const ts = getLocalDateTimeStr(now);

  pushUndoSnapshot();
  pt.assessments = (pt.assessments || []).filter(a => a.toolId !== "cv_wells_pe_calc");
  pt.assessments.unshift({
    id: "ASM-" + Date.now(),
    toolId: "cv_wells_pe_calc",
    toolName: "Wells PE Score",
    score,
    maxScore: 12.5,
    scoreText: `${score}đ`,
    checkedIndices,
    isAbnormal,
    summary: `${score} điểm — ${score > 4 ? "PE có khả năng cao (>4)" : "PE ít khả năng (≤4)"}`,
    timestamp: ts
  });
  saveDb(pt.id);
  showToast(`Đã lưu Wells PE (${score}đ)`);
  closeModal();
  if (uiState.activeSection === "overview") renderOverviewSection(pt);
  if (uiState.activeSection === "tools") renderToolsSection(pt);
}

/* ---------------- MELD-Na MODAL ---------------- */
function openMeldNaModal() {
  const isScratchpad = !!uiState.isStandaloneToolsMode;
  const pt = isScratchpad ? null : getCurrentPatient();

  const crLab = pt ? getPtLabVal(pt, "CR") : NaN;
  const bilLab = pt ? getPtLabVal(pt, "BIL_T") : NaN;
  const inrLab = pt ? getPtLabVal(pt, "INR") : NaN;
  const naLab = pt ? getPtLabVal(pt, "NA") : NaN;

  const modal = document.getElementById("modalContent");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-header">
      <div>
        <strong>Thang điểm MELD-Na (UNOS/OPTN 2016)</strong>
        <div class="muted">${isScratchpad ? "Chế độ tính nháp" : "Tiên lượng tử vong 90 ngày ở bệnh nhân xơ gan"}</div>
      </div>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>

    <div class="grid-2">
      <div>
        <label>Creatinin huyết thanh</label>
        <div style="display:flex; gap:6px;">
          <input type="number" step="0.01" id="meldCr" value="${!isNaN(crLab) ? crLab : ""}" placeholder="VD: 110" style="flex:1;" oninput="recalcMeldNa()" />
          <select id="meldCrUnit" style="width:105px; flex-shrink:0;" onchange="recalcMeldNa()">
            <option value="umol" selected>µmol/L</option>
            <option value="mg">mg/dL</option>
          </select>
        </div>
      </div>
      <div>
        <label>Bilirubin toàn phần</label>
        <div style="display:flex; gap:6px;">
          <input type="number" step="0.01" id="meldBil" value="${!isNaN(bilLab) ? bilLab : ""}" placeholder="VD: 45" style="flex:1;" oninput="recalcMeldNa()" />
          <select id="meldBilUnit" style="width:105px; flex-shrink:0;" onchange="recalcMeldNa()">
            <option value="umol" selected>µmol/L</option>
            <option value="mg">mg/dL</option>
          </select>
        </div>
      </div>
      <div>
        <label>INR</label>
        <input type="number" step="0.01" id="meldInr" value="${!isNaN(inrLab) ? inrLab : ""}" placeholder="VD: 1.5" oninput="recalcMeldNa()" />
      </div>
      <div>
        <label>Na+ máu (mmol/L)</label>
        <input type="number" step="0.1" id="meldNa" value="${!isNaN(naLab) ? naLab : ""}" placeholder="VD: 132" oninput="recalcMeldNa()" />
      </div>
    </div>

    <label class="check-item-row" style="margin-top:8px;">
      <input type="checkbox" id="meldDialysis" onchange="recalcMeldNa()" />
      <span>Đang lọc máu ≥ 2 lần/tuần hoặc lọc máu liên tục (CVVHD) 24h trong tuần qua (Creatinin mặc định 4.0 mg/dL)</span>
    </label>

    <div id="meldCalcOutput" class="calc-result-box"></div>

    <div class="modal-footer-actions">
      ${isScratchpad
        ? `<button type="button" class="btn-primary" style="flex:1;" onclick="openStandaloneToolsModal()">← Quay lại Bộ công cụ nháp</button>`
        : (pt ? `<button type="button" class="btn-primary" style="flex:1;" onclick="saveMeldNaToPatient()">Lưu MELD-Na vào hồ sơ</button>` : "")}
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  recalcMeldNa();
  enhanceAllInputsWithClearAndSuggest(modal);
}

function computeMeldNaScore() {
  const crRaw = numValOrNaN("meldCr");
  const bilRaw = numValOrNaN("meldBil");
  const inrRaw = numValOrNaN("meldInr");
  const naRaw = numValOrNaN("meldNa");
  const dialysis = !!document.getElementById("meldDialysis")?.checked;
  const ready = !isNaN(crRaw) && crRaw > 0 && !isNaN(bilRaw) && bilRaw > 0 && !isNaN(inrRaw) && inrRaw > 0 && !isNaN(naRaw) && naRaw > 0;
  if (!ready) return { ready: false };

  const crUnit = document.getElementById("meldCrUnit")?.value || "umol";
  const bilUnit = document.getElementById("meldBilUnit")?.value || "umol";
  let cr = crUnit === "umol" ? (crRaw / 88.4) : crRaw;
  let bil = bilUnit === "umol" ? (bilRaw / 17.1) : bilRaw;
  let inr = inrRaw;

  if (cr < 1.0) cr = 1.0;
  if (bil < 1.0) bil = 1.0;
  if (inr < 1.0) inr = 1.0;
  if (dialysis || cr > 4.0) cr = 4.0;

  const meldI = Math.round(10 * (0.957 * Math.log(cr) + 0.378 * Math.log(bil) + 1.120 * Math.log(inr) + 0.643));
  let meldNa = meldI;
  if (meldI > 11) {
    const naClamped = Math.min(137, Math.max(125, naRaw));
    meldNa = Math.round(meldI + 1.32 * (137 - naClamped) - 0.033 * meldI * (137 - naClamped));
  }
  meldNa = Math.min(40, Math.max(6, meldNa));
  return { ready: true, meldI, meldNa, cr, bil, inr };
}

function recalcMeldNa() {
  const out = document.getElementById("meldCalcOutput");
  if (!out) return;
  const m = computeMeldNaScore();
  if (!m.ready) {
    out.innerHTML = `<div class="muted">Nhập đủ <b>Creatinin, Bilirubin, INR, Na+</b> để tính điểm MELD-Na.</div>`;
    return;
  }

  let mort = "~1.9%";
  let badge = "badge-ok";
  if (m.meldNa >= 40) { mort = "~71.3%"; badge = "badge-danger"; }
  else if (m.meldNa >= 30) { mort = "~52.6%"; badge = "badge-danger"; }
  else if (m.meldNa >= 20) { mort = "~19.6%"; badge = "badge-warn"; }
  else if (m.meldNa >= 10) { mort = "~6.0%"; badge = "badge-warn"; }

  out.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
      <strong style="font-size:16px; color:#0b2545;">MELD-Na: ${m.meldNa} điểm (MELD gốc: ${m.meldI})</strong>
      <span class="badge ${badge}">Tử vong 90 ngày ước tính: ${mort}</span>
    </div>
    <div class="muted" style="margin-top:4px; font-size:12px;">
      Giá trị chuẩn hóa: Cr ${m.cr.toFixed(2)} mg/dL • Bil ${m.bil.toFixed(2)} mg/dL • INR ${m.inr.toFixed(2)}.
    </div>
  `;
}

function saveMeldNaToPatient() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const m = computeMeldNaScore();
  if (!m.ready) return alert("Vui lòng nhập đầy đủ Creatinin, Bilirubin, INR và Na+.");
  const isAbnormal = m.meldNa >= 15;
  const now = new Date();
  const ts = getLocalDateTimeStr(now);

  pushUndoSnapshot();
  pt.assessments = (pt.assessments || []).filter(a => a.toolId !== "gi_meld_na_calc");
  pt.assessments.unshift({
    id: "ASM-" + Date.now(),
    toolId: "gi_meld_na_calc",
    toolName: "MELD-Na Score",
    score: m.meldNa,
    maxScore: 40,
    scoreText: `${m.meldNa}đ`,
    checkedIndices: [],
    isAbnormal,
    summary: `MELD-Na ${m.meldNa} điểm (MELD gốc ${m.meldI})`,
    timestamp: ts
  });
  saveDb(pt.id);
  showToast(`Đã lưu MELD-Na (${m.meldNa} điểm)`);
  closeModal();
  if (uiState.activeSection === "overview") renderOverviewSection(pt);
  if (uiState.activeSection === "tools") renderToolsSection(pt);
}

/* ---------------- SOFA SCORE (SEPSIS-3) MODAL ---------------- */

/* ==========================================================================
   PHÂN TÍCH DỊCH MÀNG BỤNG (SAAG • SBP • RUNYON) — CHO PHÉP HIỆU CHỈNH NGƯỠNG
   ========================================================================== */
const ASCITES_THRESHOLDS_KEY = "khamls_ascites_thresholds_v1";
const DEFAULT_ASCITES_THRESHOLDS = {
  saagHighGl: 11,
  proteinHighGl: 25,
  pmnSbpCutoff: 250,
  rbcCorrectionFactor: 250,
  runyonProteinGl: 10,
  runyonGlucoseMgDl: 50,
  runyonLdhFallbackUl: 225,
  amylaseHighUl: 1000
};

function getAscitesThresholds() {
  try {
    const saved = JSON.parse(localStorage.getItem(ASCITES_THRESHOLDS_KEY) || "null");
    if (saved && typeof saved === "object") {
      return {
        saagHighGl: Number(saved.saagHighGl) > 0 ? Number(saved.saagHighGl) : DEFAULT_ASCITES_THRESHOLDS.saagHighGl,
        proteinHighGl: Number(saved.proteinHighGl) > 0 ? Number(saved.proteinHighGl) : DEFAULT_ASCITES_THRESHOLDS.proteinHighGl,
        pmnSbpCutoff: Number(saved.pmnSbpCutoff) > 0 ? Number(saved.pmnSbpCutoff) : DEFAULT_ASCITES_THRESHOLDS.pmnSbpCutoff,
        rbcCorrectionFactor: Number(saved.rbcCorrectionFactor) > 0 ? Number(saved.rbcCorrectionFactor) : DEFAULT_ASCITES_THRESHOLDS.rbcCorrectionFactor,
        runyonProteinGl: Number(saved.runyonProteinGl) > 0 ? Number(saved.runyonProteinGl) : DEFAULT_ASCITES_THRESHOLDS.runyonProteinGl,
        runyonGlucoseMgDl: Number(saved.runyonGlucoseMgDl) > 0 ? Number(saved.runyonGlucoseMgDl) : DEFAULT_ASCITES_THRESHOLDS.runyonGlucoseMgDl,
        runyonLdhFallbackUl: Number(saved.runyonLdhFallbackUl) > 0 ? Number(saved.runyonLdhFallbackUl) : DEFAULT_ASCITES_THRESHOLDS.runyonLdhFallbackUl,
        amylaseHighUl: Number(saved.amylaseHighUl) > 0 ? Number(saved.amylaseHighUl) : DEFAULT_ASCITES_THRESHOLDS.amylaseHighUl
      };
    }
  } catch (_) {}
  return { ...DEFAULT_ASCITES_THRESHOLDS };
}

function saveAscitesThresholds() {
  const cfg = {
    saagHighGl: numValOrNaN("ascCfgSaag") || DEFAULT_ASCITES_THRESHOLDS.saagHighGl,
    proteinHighGl: numValOrNaN("ascCfgProt") || DEFAULT_ASCITES_THRESHOLDS.proteinHighGl,
    pmnSbpCutoff: numValOrNaN("ascCfgPmn") || DEFAULT_ASCITES_THRESHOLDS.pmnSbpCutoff,
    rbcCorrectionFactor: numValOrNaN("ascCfgRbcFactor") || DEFAULT_ASCITES_THRESHOLDS.rbcCorrectionFactor,
    runyonProteinGl: numValOrNaN("ascCfgRunyonProt") || DEFAULT_ASCITES_THRESHOLDS.runyonProteinGl,
    runyonGlucoseMgDl: numValOrNaN("ascCfgRunyonGlu") || DEFAULT_ASCITES_THRESHOLDS.runyonGlucoseMgDl,
    runyonLdhFallbackUl: numValOrNaN("ascCfgRunyonLdh") || DEFAULT_ASCITES_THRESHOLDS.runyonLdhFallbackUl,
    amylaseHighUl: numValOrNaN("ascCfgAmylase") || DEFAULT_ASCITES_THRESHOLDS.amylaseHighUl
  };
  localStorage.setItem(ASCITES_THRESHOLDS_KEY, JSON.stringify(cfg));
  recalcAscitesAnalysis();
  if (typeof showToast === "function") showToast("Đã lưu ngưỡng hiệu chỉnh Dịch màng bụng");
}

function resetAscitesThresholds() {
  localStorage.removeItem(ASCITES_THRESHOLDS_KEY);
  const d = DEFAULT_ASCITES_THRESHOLDS;
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setVal("ascCfgSaag", d.saagHighGl);
  setVal("ascCfgProt", d.proteinHighGl);
  setVal("ascCfgPmn", d.pmnSbpCutoff);
  setVal("ascCfgRbcFactor", d.rbcCorrectionFactor);
  setVal("ascCfgRunyonProt", d.runyonProteinGl);
  setVal("ascCfgRunyonGlu", d.runyonGlucoseMgDl);
  setVal("ascCfgRunyonLdh", d.runyonLdhFallbackUl);
  setVal("ascCfgAmylase", d.amylaseHighUl);
  recalcAscitesAnalysis();
  if (typeof showToast === "function") showToast("Đã khôi phục ngưỡng chuẩn mặc định");
}

function toggleAscitesThresholdEditor() {
  const box = document.getElementById("ascitesThresholdBox");
  if (!box) return;
  box.style.display = box.style.display === "none" ? "block" : "none";
}

function findLatestMatchingLab(pt, isAscites, matchFn) {
  if (!pt || !Array.isArray(pt.lab_results)) return null;
  const sorted = [...pt.lab_results].sort((a, b) =>
    `${b.date || ""} ${b.time || "00:00"}`.localeCompare(`${a.date || ""} ${a.time || "00:00"}`)
  );
  for (const r of sorted) {
    const grp = String(r.group || "").toLowerCase();
    const name = String(r.name || "").toLowerCase();
    const code = String(r.code || "").toLowerCase();
    const looksAscites = grp.includes("dịch màng bụng") || grp.includes("dịch báng") || name.includes("dịch màng bụng") || name.includes("dịch báng") || name.includes("ascit") || code.startsWith("asc_") || code.startsWith("dmb_");
    if (isAscites && !looksAscites) continue;
    if (!isAscites && (looksAscites || grp.includes("nước tiểu") || grp.includes("dịch não tủy") || grp.includes("dịch màng phổi"))) continue;
    const num = parseFloat(String(r.value || "").replace(",", "."));
    if (isNaN(num)) continue;
    if (matchFn({ r, grp, name, code, num })) {
      return { value: num, unit: String(r.unit || "").toLowerCase() };
    }
  }
  return null;
}

function autoDetectAscitesLabs(pt) {
  if (!pt) return {};
  const albSerum = findLatestMatchingLab(pt, false, ({ code, name }) => code === "alb" || name.includes("albumin"));
  const ldhSerum = findLatestMatchingLab(pt, false, ({ code, name }) => code === "ldh" || name.includes("ldh"));
  const albAsc = findLatestMatchingLab(pt, true, ({ name, code }) => name.includes("albumin") || code.includes("alb"));
  const protAsc = findLatestMatchingLab(pt, true, ({ name, code }) => name.includes("protein") || code.includes("prot"));
  const wbcAsc = findLatestMatchingLab(pt, true, ({ name, code }) => (name.includes("bạch cầu") || code.includes("wbc")) && !name.includes("đa nhân") && !name.includes("mono") && !name.includes("lympho"));
  const pmnPctAsc = findLatestMatchingLab(pt, true, ({ r, name, code }) => (name.includes("đa nhân") || name.includes("trung tính") || code.includes("pmn") || code.includes("neu")) && (String(r.unit || "").includes("%") || code.includes("pct")));
  const pmnAbsAsc = findLatestMatchingLab(pt, true, ({ r, name, code }) => (name.includes("đa nhân") || name.includes("trung tính") || code.includes("pmn") || code.includes("neu")) && !String(r.unit || "").includes("%") && !code.includes("pct"));
  const rbcAsc = findLatestMatchingLab(pt, true, ({ name, code }) => name.includes("hồng cầu") || code.includes("rbc"));
  const gluAsc = findLatestMatchingLab(pt, true, ({ name, code }) => name.includes("glucose") || code.includes("glu"));
  const ldhAsc = findLatestMatchingLab(pt, true, ({ name, code }) => name.includes("ldh") || code.includes("ldh"));
  const amyAsc = findLatestMatchingLab(pt, true, ({ name, code }) => name.includes("amylase") || code.includes("amy"));
  return { albSerum, ldhSerum, albAsc, protAsc, wbcAsc, pmnPctAsc, pmnAbsAsc, rbcAsc, gluAsc, ldhAsc, amyAsc };
}

function buildAscitesAnalysisBodyHtml(pt, isScratchpad, isModal) {
  const d = autoDetectAscitesLabs(pt);
  const cfg = getAscitesThresholds();

  const valOf = (obj) => obj && !isNaN(obj.value) ? obj.value : "";
  const isGdl = (obj) => obj && obj.unit.includes("g/dl");
  const isMmol = (obj) => obj && obj.unit.includes("mmol");
  const isCellGl = (obj) => obj && (obj.unit.includes("g/l") || obj.unit.includes("10^3") || obj.unit.includes("k/"));
  const isCellTl = (obj) => obj && (obj.unit.includes("t/l") || obj.unit.includes("10^6") || obj.unit.includes("m/"));

  return `
    <div class="card" style="margin-bottom:0; background:var(--surface-2);">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
        <div>
          <strong style="font-size:15px; color:#0b2545;">Phân tích Dịch màng bụng (SAAG • SBP • Runyon)</strong>
          <div class="muted" style="font-size:12px;">${pt ? "Tự động lấy từ CLS gần nhất của bệnh nhân — có thể sửa trực tiếp mọi ô." : "Chế độ tính nháp — nhập thông số trực tiếp."}</div>
        </div>
        <button type="button" class="btn-xs" onclick="toggleAscitesThresholdEditor()">⚙ Hiệu chỉnh ngưỡng</button>
      </div>

      <div id="ascitesThresholdBox" style="display:none; background:#fff; border:1px solid var(--border); border-radius:10px; padding:10px; margin-bottom:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <strong style="font-size:13px; color:#0b2545;">⚙ Hiệu chỉnh ngưỡng chẩn đoán &amp; hệ số</strong>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn-xs btn-primary" onclick="saveAscitesThresholds()">Lưu ngưỡng</button>
            <button type="button" class="btn-xs" onclick="resetAscitesThresholds()">Mặc định</button>
          </div>
        </div>
        <div class="grid-2" style="gap:8px;">
          <div>
            <label style="font-size:11.5px;">Ngưỡng SAAG tăng áp cửa (g/L)</label>
            <input type="number" step="0.1" id="ascCfgSaag" value="${cfg.saagHighGl}" oninput="recalcAscitesAnalysis()" />
          </div>
          <div>
            <label style="font-size:11.5px;">Ngưỡng Protein dịch phân tầng (g/L)</label>
            <input type="number" step="0.1" id="ascCfgProt" value="${cfg.proteinHighGl}" oninput="recalcAscitesAnalysis()" />
          </div>
          <div>
            <label style="font-size:11.5px;">Ngưỡng PMN chẩn đoán SBP (/mm³)</label>
            <input type="number" step="1" id="ascCfgPmn" value="${cfg.pmnSbpCutoff}" oninput="recalcAscitesAnalysis()" />
          </div>
          <div>
            <label style="font-size:11.5px;">Hệ số hiệu chỉnh RBC (trừ 1 PMN / X RBC)</label>
            <input type="number" step="1" id="ascCfgRbcFactor" value="${cfg.rbcCorrectionFactor}" oninput="recalcAscitesAnalysis()" />
          </div>
          <div>
            <label style="font-size:11.5px;">Runyon: Protein dịch &gt; (g/L)</label>
            <input type="number" step="0.1" id="ascCfgRunyonProt" value="${cfg.runyonProteinGl}" oninput="recalcAscitesAnalysis()" />
          </div>
          <div>
            <label style="font-size:11.5px;">Runyon: Glucose dịch &lt; (mg/dL)</label>
            <input type="number" step="1" id="ascCfgRunyonGlu" value="${cfg.runyonGlucoseMgDl}" oninput="recalcAscitesAnalysis()" />
          </div>
          <div>
            <label style="font-size:11.5px;">LDH máu mặc định nếu thiếu (U/L)</label>
            <input type="number" step="1" id="ascCfgRunyonLdh" value="${cfg.runyonLdhFallbackUl}" oninput="recalcAscitesAnalysis()" />
          </div>
          <div>
            <label style="font-size:11.5px;">Amylase dịch gợi ý tụy &gt; (U/L)</label>
            <input type="number" step="1" id="ascCfgAmylase" value="${cfg.amylaseHighUl}" oninput="recalcAscitesAnalysis()" />
          </div>
        </div>
      </div>

      <div style="font-size:12.5px; font-weight:700; color:#0b2545; margin-bottom:6px;">1. SAAG &amp; Sinh hóa dịch</div>
      <div class="grid-2">
        <div>
          <label>Albumin máu</label>
          <div style="display:flex; gap:6px;">
            <input type="number" step="0.1" id="ascAlbSerum" value="${valOf(d.albSerum)}" placeholder="VD: 28" style="flex:1;" oninput="recalcAscitesAnalysis()" />
            <select id="ascAlbSerumUnit" style="width:82px; flex-shrink:0;" onchange="recalcAscitesAnalysis()">
              <option value="gl" ${!isGdl(d.albSerum) ? "selected" : ""}>g/L</option>
              <option value="gdl" ${isGdl(d.albSerum) ? "selected" : ""}>g/dL</option>
            </select>
          </div>
        </div>
        <div>
          <label>Albumin dịch màng bụng</label>
          <div style="display:flex; gap:6px;">
            <input type="number" step="0.1" id="ascAlbFluid" value="${valOf(d.albAsc)}" placeholder="VD: 12" style="flex:1;" oninput="recalcAscitesAnalysis()" />
            <select id="ascAlbFluidUnit" style="width:82px; flex-shrink:0;" onchange="recalcAscitesAnalysis()">
              <option value="gl" ${!isGdl(d.albAsc) ? "selected" : ""}>g/L</option>
              <option value="gdl" ${isGdl(d.albAsc) ? "selected" : ""}>g/dL</option>
            </select>
          </div>
        </div>
        <div>
          <label>Protein dịch màng bụng</label>
          <div style="display:flex; gap:6px;">
            <input type="number" step="0.1" id="ascProtFluid" value="${valOf(d.protAsc)}" placeholder="VD: 18" style="flex:1;" oninput="recalcAscitesAnalysis()" />
            <select id="ascProtFluidUnit" style="width:82px; flex-shrink:0;" onchange="recalcAscitesAnalysis()">
              <option value="gl" ${!isGdl(d.protAsc) ? "selected" : ""}>g/L</option>
              <option value="gdl" ${isGdl(d.protAsc) ? "selected" : ""}>g/dL</option>
            </select>
          </div>
        </div>
        <div>
          <label>Glucose dịch màng bụng</label>
          <div style="display:flex; gap:6px;">
            <input type="number" step="0.1" id="ascGluFluid" value="${valOf(d.gluAsc)}" placeholder="VD: 5.5" style="flex:1;" oninput="recalcAscitesAnalysis()" />
            <select id="ascGluFluidUnit" style="width:94px; flex-shrink:0;" onchange="recalcAscitesAnalysis()">
              <option value="mmol" ${isMmol(d.gluAsc) || !d.gluAsc ? "selected" : ""}>mmol/L</option>
              <option value="mg" ${d.gluAsc && !isMmol(d.gluAsc) ? "selected" : ""}>mg/dL</option>
            </select>
          </div>
        </div>
        <div>
          <label>LDH dịch màng bụng (U/L)</label>
          <input type="number" step="1" id="ascLdhFluid" value="${valOf(d.ldhAsc)}" placeholder="VD: 120" oninput="recalcAscitesAnalysis()" />
        </div>
        <div>
          <label>LDH máu (U/L, để so Runyon)</label>
          <input type="number" step="1" id="ascLdhSerum" value="${valOf(d.ldhSerum)}" placeholder="Mặc định ${cfg.runyonLdhFallbackUl}" oninput="recalcAscitesAnalysis()" />
        </div>
      </div>

      <div style="font-size:12.5px; font-weight:700; color:#0b2545; margin:12px 0 6px;">2. Tế bào dịch &amp; Tầm soát SBP</div>
      <div class="grid-2">
        <div>
          <label>PMN (Bạch cầu đa nhân) trực tiếp</label>
          <div style="display:flex; gap:6px;">
            <input type="number" step="1" id="ascPmnAbs" value="${valOf(d.pmnAbsAsc)}" placeholder="Nếu có sẵn số tuyệt đối" style="flex:1;" oninput="recalcAscitesAnalysis()" />
            <select id="ascPmnAbsUnit" style="width:92px; flex-shrink:0;" onchange="recalcAscitesAnalysis()">
              <option value="mm3" ${!isCellGl(d.pmnAbsAsc) ? "selected" : ""}>tb/mm³</option>
              <option value="gl" ${isCellGl(d.pmnAbsAsc) ? "selected" : ""}>G/L (×10³)</option>
            </select>
          </div>
        </div>
        <div>
          <label>Amylase dịch (U/L, tùy chọn)</label>
          <input type="number" step="1" id="ascAmylaseFluid" value="${valOf(d.amyAsc)}" placeholder="VD: 45" oninput="recalcAscitesAnalysis()" />
        </div>
        <div>
          <label>Hoặc Tổng Bạch cầu dịch (WBC)</label>
          <div style="display:flex; gap:6px;">
            <input type="number" step="1" id="ascWbcFluid" value="${valOf(d.wbcAsc)}" placeholder="VD: 600" style="flex:1;" oninput="recalcAscitesAnalysis()" />
            <select id="ascWbcFluidUnit" style="width:92px; flex-shrink:0;" onchange="recalcAscitesAnalysis()">
              <option value="mm3" ${!isCellGl(d.wbcAsc) ? "selected" : ""}>tb/mm³</option>
              <option value="gl" ${isCellGl(d.wbcAsc) ? "selected" : ""}>G/L (×10³)</option>
            </select>
          </div>
        </div>
        <div>
          <label>% Đa nhân trung tính (PMN %)</label>
          <input type="number" step="0.1" min="0" max="100" id="ascPmnPct" value="${valOf(d.pmnPctAsc)}" placeholder="VD: 65" oninput="recalcAscitesAnalysis()" />
        </div>
        <div>
          <label>Hồng cầu dịch (RBC, nếu chọc chạm máu)</label>
          <div style="display:flex; gap:6px;">
            <input type="number" step="1" id="ascRbcFluid" value="${valOf(d.rbcAsc)}" placeholder="VD: 25000" style="flex:1;" oninput="recalcAscitesAnalysis()" />
            <select id="ascRbcFluidUnit" style="width:92px; flex-shrink:0;" onchange="recalcAscitesAnalysis()">
              <option value="mm3" ${!isCellGl(d.rbcAsc) && !isCellTl(d.rbcAsc) ? "selected" : ""}>tb/mm³</option>
              <option value="gl" ${isCellGl(d.rbcAsc) ? "selected" : ""}>G/L (×10³)</option>
              <option value="tl" ${isCellTl(d.rbcAsc) ? "selected" : ""}>T/L (×10⁶)</option>
            </select>
          </div>
        </div>
        <div style="display:flex; align-items:flex-end;">
          <label class="check-item-row" style="margin:0; width:100%;">
            <input type="checkbox" id="ascApplyRbcCorr" checked onchange="recalcAscitesAnalysis()" />
            <span style="font-size:12px;">Hiệu chỉnh PMN khi có hồng cầu</span>
          </label>
        </div>
      </div>

      <div id="ascitesCalcOutput" class="calc-result-box" style="margin-top:12px;"></div>

      ${!isModal ? `
        <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
          <button type="button" class="btn-sm" onclick="copyAscitesSummary()">📋 Copy tóm tắt</button>
          ${pt && !isScratchpad ? `<button type="button" class="btn-primary btn-sm" onclick="saveAscitesToPatient()">Lưu đánh giá vào hồ sơ</button>` : ""}
        </div>
      ` : ""}
    </div>
  `;
}

function openAscitesAnalysisModal() {
  const isScratchpad = !!uiState.isStandaloneToolsMode;
  const pt = isScratchpad ? null : getCurrentPatient();
  const modal = document.getElementById("modalContent");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-header">
      <div>
        <strong>Phân tích Dịch màng bụng</strong>
        <div class="muted">${isScratchpad ? "Chế độ tính nháp" : "SAAG • Tầm soát SBP • Tiêu chuẩn Runyon"}</div>
      </div>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    ${buildAscitesAnalysisBodyHtml(pt, isScratchpad, true)}
    <div class="modal-footer-actions">
      <button type="button" class="btn-sm" onclick="copyAscitesSummary()">📋 Copy tóm tắt</button>
      ${isScratchpad
        ? `<button type="button" class="btn-primary" style="flex:1;" onclick="openStandaloneToolsModal()">← Quay lại Bộ công cụ nháp</button>`
        : (pt ? `<button type="button" class="btn-primary" style="flex:1;" onclick="saveAscitesToPatient()">Lưu đánh giá vào hồ sơ</button>` : "")}
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  recalcAscitesAnalysis();
  enhanceAllInputsWithClearAndSuggest(modal);
}

function computeAscitesAnalysis() {
  const cfg = {
    saagHighGl: numValOrNaN("ascCfgSaag") || getAscitesThresholds().saagHighGl,
    proteinHighGl: numValOrNaN("ascCfgProt") || getAscitesThresholds().proteinHighGl,
    pmnSbpCutoff: numValOrNaN("ascCfgPmn") || getAscitesThresholds().pmnSbpCutoff,
    rbcCorrectionFactor: numValOrNaN("ascCfgRbcFactor") || getAscitesThresholds().rbcCorrectionFactor,
    runyonProteinGl: numValOrNaN("ascCfgRunyonProt") || getAscitesThresholds().runyonProteinGl,
    runyonGlucoseMgDl: numValOrNaN("ascCfgRunyonGlu") || getAscitesThresholds().runyonGlucoseMgDl,
    runyonLdhFallbackUl: numValOrNaN("ascCfgRunyonLdh") || getAscitesThresholds().runyonLdhFallbackUl,
    amylaseHighUl: numValOrNaN("ascCfgAmylase") || getAscitesThresholds().amylaseHighUl
  };

  const toGl = (val, unitId) => {
    if (isNaN(val)) return NaN;
    const u = document.getElementById(unitId)?.value || "gl";
    return u === "gdl" ? val * 10 : val;
  };
  const toCellsMm3 = (val, unitId) => {
    if (isNaN(val)) return NaN;
    const u = document.getElementById(unitId)?.value || "mm3";
    if (u === "gl") return val * 1000;
    if (u === "tl") return val * 1000000;
    return val;
  };

  const albSerumGl = toGl(numValOrNaN("ascAlbSerum"), "ascAlbSerumUnit");
  const albFluidGl = toGl(numValOrNaN("ascAlbFluid"), "ascAlbFluidUnit");
  const protFluidGl = toGl(numValOrNaN("ascProtFluid"), "ascProtFluidUnit");

  const gluRaw = numValOrNaN("ascGluFluid");
  const gluUnit = document.getElementById("ascGluFluidUnit")?.value || "mmol";
  const gluMgDl = isNaN(gluRaw) ? NaN : (gluUnit === "mmol" ? gluRaw * 18.016 : gluRaw);

  const ldhFluid = numValOrNaN("ascLdhFluid");
  const ldhSerum = numValOrNaN("ascLdhSerum");
  const ldhRef = !isNaN(ldhSerum) && ldhSerum > 0 ? ldhSerum : cfg.runyonLdhFallbackUl;
  const ldhUsedFallback = isNaN(ldhSerum) || ldhSerum <= 0;

  const pmnAbsMm3 = toCellsMm3(numValOrNaN("ascPmnAbs"), "ascPmnAbsUnit");
  const wbcMm3 = toCellsMm3(numValOrNaN("ascWbcFluid"), "ascWbcFluidUnit");
  const pmnPct = numValOrNaN("ascPmnPct");
  const rbcMm3 = toCellsMm3(numValOrNaN("ascRbcFluid"), "ascRbcFluidUnit");
  const applyRbcCorr = !!document.getElementById("ascApplyRbcCorr")?.checked;
  const amyFluid = numValOrNaN("ascAmylaseFluid");

  const hasSaag = !isNaN(albSerumGl) && !isNaN(albFluidGl);
  const saagGl = hasSaag ? (albSerumGl - albFluidGl) : NaN;
  const saagHigh = hasSaag && saagGl >= cfg.saagHighGl;

  let pmnRawMm3 = NaN;
  let pmnSource = "";
  if (!isNaN(pmnAbsMm3) && pmnAbsMm3 >= 0) {
    pmnRawMm3 = pmnAbsMm3;
    pmnSource = "trực tiếp";
  } else if (!isNaN(wbcMm3) && wbcMm3 >= 0 && !isNaN(pmnPct) && pmnPct >= 0) {
    pmnRawMm3 = (wbcMm3 * pmnPct) / 100;
    pmnSource = `từ WBC × ${pmnPct}%`;
  }
  const hasPmn = !isNaN(pmnRawMm3);
  const rbcDeduction = (hasPmn && applyRbcCorr && !isNaN(rbcMm3) && rbcMm3 > 0)
    ? (rbcMm3 / cfg.rbcCorrectionFactor)
    : 0;
  const pmnEffective = hasPmn ? Math.max(0, pmnRawMm3 - rbcDeduction) : NaN;
  const sbpPositive = hasPmn && pmnEffective >= cfg.pmnSbpCutoff;

  const runyonChecks = [];
  if (!isNaN(protFluidGl)) {
    runyonChecks.push({ label: `Protein dịch > ${cfg.runyonProteinGl} g/L (${protFluidGl.toFixed(1)} g/L)`, met: protFluidGl > cfg.runyonProteinGl });
  }
  if (!isNaN(gluMgDl)) {
    runyonChecks.push({ label: `Glucose dịch < ${cfg.runyonGlucoseMgDl} mg/dL (${gluMgDl.toFixed(0)} mg/dL)`, met: gluMgDl < cfg.runyonGlucoseMgDl });
  }
  if (!isNaN(ldhFluid)) {
    runyonChecks.push({ label: `LDH dịch > ${ldhUsedFallback ? `ngưỡng ${ldhRef} U/L` : `LDH máu (${ldhRef} U/L)`} (dịch: ${ldhFluid.toFixed(0)} U/L)`, met: ldhFluid > ldhRef });
  }
  const runyonMet = runyonChecks.filter(c => c.met).length;
  const runyonPositive = runyonChecks.length > 0 && runyonMet >= 2;
  const pancreaticHint = !isNaN(amyFluid) && amyFluid > cfg.amylaseHighUl;

  const ready = hasSaag || hasPmn || runyonChecks.length > 0 || !isNaN(protFluidGl) || pancreaticHint;
  const isAbnormal = sbpPositive || runyonPositive || pancreaticHint || (hasSaag && !saagHigh);

  return {
    ready, cfg, isAbnormal,
    hasSaag, saagGl, saagHigh, protFluidGl,
    hasPmn, pmnRawMm3, pmnSource, rbcMm3, rbcDeduction, pmnEffective, sbpPositive,
    runyonChecks, runyonMet, runyonPositive,
    amyFluid, pancreaticHint
  };
}

function recalcAscitesAnalysis() {
  const out = document.getElementById("ascitesCalcOutput");
  if (!out) return;
  const r = computeAscitesAnalysis();
  if (!r.ready) {
    out.innerHTML = `<div class="muted">Nhập ít nhất một nhóm thông số (Albumin máu/dịch, Bạch cầu/PMN hoặc Protein/Glucose/LDH dịch) để phân tích.</div>`;
    return;
  }

  const parts = [];
  if (r.hasSaag) {
    const saagGdl = r.saagGl / 10;
    let causeNote = "";
    if (r.saagHigh) {
      if (!isNaN(r.protFluidGl)) {
        causeNote = r.protFluidGl < r.cfg.proteinHighGl
          ? `Protein dịch ${r.protFluidGl.toFixed(1)} g/L (&lt; ${r.cfg.proteinHighGl} g/L) → Gợi ý <b>Xơ gan</b>, viêm gan rượu, suy gan cấp.`
          : `Protein dịch ${r.protFluidGl.toFixed(1)} g/L (≥ ${r.cfg.proteinHighGl} g/L) → Gợi ý <b>Suy tim / Viêm màng ngoài tim co thắt</b>, Budd-Chiari sớm.`;
      } else {
        causeNote = `Nhập thêm Protein dịch để phân biệt Xơ gan (&lt; ${r.cfg.proteinHighGl} g/L) vs Suy tim (≥ ${r.cfg.proteinHighGl} g/L).`;
      }
    } else {
      causeNote = `Gợi ý nguyên nhân không do tăng áp cửa: <b>Ung thư màng bụng, Lao màng bụng, Viêm tụy, Hội chứng thận hư, Lupus</b>.`;
    }
    parts.push(`
      <div style="margin-bottom:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <strong style="color:#0b2545;">SAAG: ${r.saagGl.toFixed(1)} g/L (${saagGdl.toFixed(2)} g/dL)</strong>
          <span class="badge ${r.saagHigh ? "badge-info" : "badge-warn"}">${r.saagHigh ? `≥ ${r.cfg.saagHighGl} g/L (Tăng áp cửa)` : `&lt; ${r.cfg.saagHighGl} g/L (Không tăng áp cửa)`}</span>
        </div>
        <div class="muted" style="font-size:12px; margin-top:2px;">${causeNote}</div>
      </div>
    `);
  }

  if (r.hasPmn) {
    const pmnRound = Math.round(r.pmnEffective);
    parts.push(`
      <div style="margin-bottom:8px; padding-top:8px; border-top:1px dashed var(--border);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <strong style="color:${r.sbpPositive ? "#b91c1c" : "#0b2545"};">PMN hiệu chỉnh: ${pmnRound} /mm³</strong>
          <span class="badge ${r.sbpPositive ? "badge-danger" : "badge-ok"}">${r.sbpPositive ? `≥ ${r.cfg.pmnSbpCutoff}/mm³ • Đủ tiêu chuẩn SBP` : `&lt; ${r.cfg.pmnSbpCutoff}/mm³ • Chưa đủ chuẩn SBP`}</span>
        </div>
        <div class="muted" style="font-size:12px; margin-top:2px;">
          PMN gốc (${r.pmnSource}): ${Math.round(r.pmnRawMm3)} /mm³${r.rbcDeduction > 0 ? ` • Trừ ${Math.round(r.rbcDeduction)} do RBC ${Math.round(r.rbcMm3).toLocaleString("vi-VN")} /mm³ (hệ số 1/${r.cfg.rbcCorrectionFactor})` : ""}.
          ${r.sbpPositive ? `<br/><span style="color:#b91c1c; font-weight:600;">Khuyến cáo: Khởi trị kháng sinh phổ rộng ngay + cân nhắc Albumin theo phác đồ SBP.</span>` : ""}
        </div>
      </div>
    `);
  }

  if (r.runyonChecks.length > 0) {
    parts.push(`
      <div style="margin-bottom:4px; padding-top:8px; border-top:1px dashed var(--border);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <strong style="color:${r.runyonPositive ? "#b91c1c" : "#0b2545"};">Tiêu chuẩn Runyon: ${r.runyonMet}/${r.runyonChecks.length} tiêu chuẩn</strong>
          <span class="badge ${r.runyonPositive ? "badge-danger" : "badge-ok"}">${r.runyonPositive ? "Runyon (+) • Nghi viêm phúc mạc thứ phát" : "Chưa gợi ý thủng tạng rỗng"}</span>
        </div>
        <div class="muted" style="font-size:12px; margin-top:3px;">
          ${r.runyonChecks.map(c => `${c.met ? "☑" : "☐"} ${c.label}`).join("<br/>")}
          ${r.runyonPositive ? `<br/><span style="color:#b91c1c; font-weight:600;">Cảnh báo: Đạt ≥ 2 tiêu chuẩn Runyon — cân nhắc CT bụng &amp; hội chẩn ngoại khoa loại trừ thủng tạng rỗng.</span>` : ""}
        </div>
      </div>
    `);
  }

  if (r.pancreaticHint) {
    parts.push(`
      <div style="margin-top:6px; padding:6px 8px; border-radius:8px; background:#fffbeb; border:1px solid #f59e0b; font-size:12px; color:#92400e;">
        ⚠ Amylase dịch ${r.amyFluid.toFixed(0)} U/L (&gt; ${r.cfg.amylaseHighUl} U/L) → Gợi ý cổ trướng do tụy / rò dịch tụy.
      </div>
    `);
  }

  out.innerHTML = parts.join("");
}

function buildAscitesTextSummary(r) {
  const segs = [];
  if (r.hasSaag) {
    segs.push(`SAAG ${r.saagGl.toFixed(1)} g/L (${r.saagHigh ? "tăng áp cửa" : "không tăng áp cửa"}${!isNaN(r.protFluidGl) ? `, Protein dịch ${r.protFluidGl.toFixed(1)} g/L` : ""})`);
  }
  if (r.hasPmn) {
    segs.push(`PMN ${Math.round(r.pmnEffective)}/mm³ (${r.sbpPositive ? "SBP+" : "SBP-"})`);
  }
  if (r.runyonChecks.length > 0) {
    segs.push(`Runyon ${r.runyonMet}/${r.runyonChecks.length}${r.runyonPositive ? " (nghi VPM thứ phát)" : ""}`);
  }
  if (r.pancreaticHint) {
    segs.push(`Amylase dịch ${r.amyFluid.toFixed(0)} U/L (gợi ý tụy)`);
  }
  return segs.join(" • ");
}

function copyAscitesSummary() {
  const r = computeAscitesAnalysis();
  if (!r.ready) return alert("Chưa có dữ liệu dịch màng bụng để sao chép.");
  const txt = "Dịch màng bụng: " + buildAscitesTextSummary(r);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => {
      if (typeof showToast === "function") showToast("Đã sao chép tóm tắt Dịch màng bụng");
    }).catch(() => alert(txt));
  } else {
    alert(txt);
  }
}

function saveAscitesToPatient() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const r = computeAscitesAnalysis();
  if (!r.ready) return alert("Vui lòng nhập ít nhất một nhóm thông số dịch màng bụng.");

  const summary = buildAscitesTextSummary(r);
  const now = new Date();
  const ts = getLocalDateTimeStr(now);

  pushUndoSnapshot();
  pt.assessments = (pt.assessments || []).filter(a => a.toolId !== "gi_ascites_analysis_calc");
  pt.assessments.unshift({
    id: "ASM-" + Date.now(),
    toolId: "gi_ascites_analysis_calc",
    toolName: "Phân tích Dịch màng bụng",
    score: r.hasPmn ? Math.round(r.pmnEffective) : (r.hasSaag ? Number(r.saagGl.toFixed(1)) : r.runyonMet),
    maxScore: 0,
    scoreText: r.hasSaag ? `SAAG ${r.saagGl.toFixed(1)} g/L` : (r.hasPmn ? `PMN ${Math.round(r.pmnEffective)}/mm³` : `Runyon ${r.runyonMet}/${r.runyonChecks.length}`),
    isAbnormal: r.isAbnormal,
    riskText: summary,
    items: [
      ...(r.hasSaag ? [{ label: `SAAG ${r.saagGl.toFixed(1)} g/L (${r.saagHigh ? "Tăng áp cửa" : "Không tăng áp cửa"})`, points: 0 }] : []),
      ...(r.hasPmn ? [{ label: `PMN hiệu chỉnh ${Math.round(r.pmnEffective)}/mm³ (${r.sbpPositive ? "Đủ chuẩn SBP" : "Chưa đủ chuẩn SBP"})`, points: 0 }] : []),
      ...(r.runyonChecks.length > 0 ? [{ label: `Tiêu chuẩn Runyon ${r.runyonMet}/${r.runyonChecks.length}`, points: 0 }] : [])
    ],
    timestamp: ts
  });
  saveDatabase();
  closeModal();
  renderAll();
}

function openSofaModal() {
  const isScratchpad = !!uiState.isStandaloneToolsMode;
  const pt = isScratchpad ? null : getCurrentPatient();
  const latestV = pt && pt.vitals_history && pt.vitals_history[0];

  const pltLab = pt ? getPtLabVal(pt, "PLT") : NaN;
  const bilLab = pt ? getPtLabVal(pt, "BIL_T") : NaN;
  const crLab = pt ? getPtLabVal(pt, "CR") : NaN;
  const sbpVal = latestV && latestV.sbp ? Number(latestV.sbp) : NaN;
  const dbpVal = latestV && latestV.dbp ? Number(latestV.dbp) : NaN;
  const mapAuto = (!isNaN(sbpVal) && !isNaN(dbpVal) && sbpVal > 0 && dbpVal > 0) ? ((sbpVal + 2 * dbpVal) / 3) : NaN;

  let defCv = "0";
  if (!isNaN(mapAuto) && mapAuto < 70) defCv = "1";

  let defPlt = "";
  if (!isNaN(pltLab)) {
    if (pltLab < 20) defPlt = "4";
    else if (pltLab < 50) defPlt = "3";
    else if (pltLab < 100) defPlt = "2";
    else if (pltLab < 150) defPlt = "1";
    else defPlt = "0";
  }

  let defBil = "";
  if (!isNaN(bilLab)) {
    if (bilLab > 204) defBil = "4";
    else if (bilLab >= 102) defBil = "3";
    else if (bilLab >= 33) defBil = "2";
    else if (bilLab >= 20) defBil = "1";
    else defBil = "0";
  }

  let defCr = "";
  if (!isNaN(crLab)) {
    if (crLab > 440) defCr = "4";
    else if (crLab >= 300) defCr = "3";
    else if (crLab >= 171) defCr = "2";
    else if (crLab >= 110) defCr = "1";
    else defCr = "0";
  }

  const modal = document.getElementById("modalContent");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-header">
      <div>
        <strong>Thang điểm SOFA (Sepsis-3)</strong>
        <div class="muted">${isScratchpad ? "Chế độ tính nháp" : "Đánh giá suy đa tạng & tiêu chuẩn Nhiễm khuẩn huyết"}</div>
      </div>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>

    <div style="display:flex; flex-direction:column; gap:8px;">
      <div>
        <label>1. Hô hấp (PaO2/FiO2, mmHg)</label>
        <select id="sofaResp" onchange="recalcSofa()">
          <option value="0">≥ 400 (0đ)</option>
          <option value="1">&lt; 400 (1đ)</option>
          <option value="2">&lt; 300 (2đ)</option>
          <option value="3">&lt; 200 kèm hỗ trợ hô hấp (3đ)</option>
          <option value="4">&lt; 100 kèm hỗ trợ hô hấp (4đ)</option>
        </select>
      </div>
      <div>
        <label>2. Đông máu — Tiểu cầu (×10³/µL hoặc G/L) ${!isNaN(pltLab) ? `• HS: ${pltLab}` : ""}</label>
        <select id="sofaCoag" onchange="recalcSofa()">
          <option value="0" ${defPlt === "0" ? "selected" : ""}>≥ 150 (0đ)</option>
          <option value="1" ${defPlt === "1" ? "selected" : ""}>&lt; 150 (1đ)</option>
          <option value="2" ${defPlt === "2" ? "selected" : ""}>&lt; 100 (2đ)</option>
          <option value="3" ${defPlt === "3" ? "selected" : ""}>&lt; 50 (3đ)</option>
          <option value="4" ${defPlt === "4" ? "selected" : ""}>&lt; 20 (4đ)</option>
        </select>
      </div>
      <div>
        <label>3. Gan — Bilirubin toàn phần (µmol/L | mg/dL) ${!isNaN(bilLab) ? `• HS: ${bilLab}` : ""}</label>
        <select id="sofaLiver" onchange="recalcSofa()">
          <option value="0" ${defBil === "0" ? "selected" : ""}>&lt; 20 µmol/L (&lt; 1.2 mg/dL) (0đ)</option>
          <option value="1" ${defBil === "1" ? "selected" : ""}>20–32 µmol/L (1.2–1.9 mg/dL) (1đ)</option>
          <option value="2" ${defBil === "2" ? "selected" : ""}>33–101 µmol/L (2.0–5.9 mg/dL) (2đ)</option>
          <option value="3" ${defBil === "3" ? "selected" : ""}>102–204 µmol/L (6.0–11.9 mg/dL) (3đ)</option>
          <option value="4" ${defBil === "4" ? "selected" : ""}>&gt; 204 µmol/L (≥ 12.0 mg/dL) (4đ)</option>
        </select>
      </div>
      <div>
        <label>4. Tim mạch (MAP &amp; Vận mạch µg/kg/phút) ${!isNaN(mapAuto) ? `• MAP HS: ${mapAuto.toFixed(0)} mmHg` : ""}</label>
        <select id="sofaCv" onchange="recalcSofa()">
          <option value="0" ${defCv === "0" ? "selected" : ""}>MAP ≥ 70 mmHg (0đ)</option>
          <option value="1" ${defCv === "1" ? "selected" : ""}>MAP &lt; 70 mmHg (1đ)</option>
          <option value="2">Dopamine ≤ 5 hoặc Dobutamine bất kỳ liều (2đ)</option>
          <option value="3">Dopamine 5.1–15 hoặc Epinephrine ≤ 0.1 hoặc Norepinephrine ≤ 0.1 (3đ)</option>
          <option value="4">Dopamine &gt; 15 hoặc Epinephrine &gt; 0.1 hoặc Norepinephrine &gt; 0.1 (4đ)</option>
        </select>
      </div>
      <div>
        <label>5. Thần kinh — Thang điểm Glasgow (GCS)</label>
        <select id="sofaCns" onchange="recalcSofa()">
          <option value="0">15 điểm (0đ)</option>
          <option value="1">13–14 điểm (1đ)</option>
          <option value="2">10–12 điểm (2đ)</option>
          <option value="3">6–9 điểm (3đ)</option>
          <option value="4">&lt; 6 điểm (4đ)</option>
        </select>
      </div>
      <div>
        <label>6. Thận — Creatinin (µmol/L | mg/dL) hoặc Nước tiểu ${!isNaN(crLab) ? `• HS: ${crLab}` : ""}</label>
        <select id="sofaRenal" onchange="recalcSofa()">
          <option value="0" ${defCr === "0" ? "selected" : ""}>&lt; 110 µmol/L (&lt; 1.2 mg/dL) (0đ)</option>
          <option value="1" ${defCr === "1" ? "selected" : ""}>110–170 µmol/L (1.2–1.9 mg/dL) (1đ)</option>
          <option value="2" ${defCr === "2" ? "selected" : ""}>171–299 µmol/L (2.0–3.4 mg/dL) (2đ)</option>
          <option value="3" ${defCr === "3" ? "selected" : ""}>300–440 µmol/L (3.5–4.9) hoặc Nước tiểu &lt; 500 mL/24h (3đ)</option>
          <option value="4" ${defCr === "4" ? "selected" : ""}>&gt; 440 µmol/L (≥ 5.0) hoặc Nước tiểu &lt; 200 mL/24h (4đ)</option>
        </select>
      </div>
    </div>

    <div id="sofaCalcOutput" class="calc-result-box"></div>

    <div class="modal-footer-actions">
      ${isScratchpad
        ? `<button type="button" class="btn-primary" style="flex:1;" onclick="openStandaloneToolsModal()">← Quay lại Bộ công cụ nháp</button>`
        : (pt ? `<button type="button" class="btn-primary" style="flex:1;" onclick="saveSofaToPatient()">Lưu SOFA vào hồ sơ</button>` : "")}
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  recalcSofa();
}

function getSofaTotal() {
  const ids = ["sofaResp", "sofaCoag", "sofaLiver", "sofaCv", "sofaCns", "sofaRenal"];
  return ids.reduce((s, id) => s + Number(document.getElementById(id)?.value || 0), 0);
}

function recalcSofa() {
  const out = document.getElementById("sofaCalcOutput");
  if (!out) return;
  const total = getSofaTotal();
  const badge = total >= 2
    ? `<span class="badge badge-danger">SOFA ≥ 2 — Đủ tiêu chuẩn rối loạn tạng (Sepsis-3)</span>`
    : `<span class="badge badge-ok">SOFA &lt; 2</span>`;
  out.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
      <strong style="font-size:16px; color:#0b2545;">Tổng điểm SOFA: ${total} / 24 điểm</strong>
      ${badge}
    </div>
  `;
}

function saveSofaToPatient() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const total = getSofaTotal();
  const isAbnormal = total >= 2;
  const now = new Date();
  const ts = getLocalDateTimeStr(now);

  pushUndoSnapshot();
  pt.assessments = (pt.assessments || []).filter(a => a.toolId !== "icu_sofa_calc");
  pt.assessments.unshift({
    id: "ASM-" + Date.now(),
    toolId: "icu_sofa_calc",
    toolName: "SOFA Score (Sepsis-3)",
    score: total,
    maxScore: 24,
    scoreText: `${total}đ`,
    checkedIndices: [],
    isAbnormal,
    summary: `SOFA ${total}/24 điểm — ${isAbnormal ? "Rối loạn chức năng cơ quan (≥2)" : "Dưới ngưỡng Sepsis-3"}`,
    timestamp: ts
  });
  saveDb(pt.id);
  showToast(`Đã lưu SOFA (${total} điểm)`);
  closeModal();
  if (uiState.activeSection === "overview") renderOverviewSection(pt);
  if (uiState.activeSection === "tools") renderToolsSection(pt);
}

/* Infusion Pump & Diuretic Sub-tab */
const DEFAULT_DIURETIC_GUIDES = {
  naiveTitle: "Khởi trị lợi tiểu quai (Furosemide):",
  naiveDetail: "• Thường khởi đầu 20 – 40 mg tiêm tĩnh mạch chậm (TMC) (hoặc liều tương đương đường uống nếu nhẹ).\n• Đánh giá đáp ứng sau 2 giờ (Natri niệu) và 6 giờ (thể tích nước tiểu); nếu không đạt mục tiêu lợi tiểu, cân nhắc tăng gấp đôi liều hoặc truyền liên tục.",
  chronicTitle: "Đang dùng lợi tiểu mạn tính (liều uống nền {priorOral} mg/ngày):",
  chronicDetail: "• Liều Furosemide tĩnh mạch gợi ý ban đầu: tối thiểu {suggestedIv} – {suggestedIv2} mg/ngày (thường ≥ 1–2× tổng liều uống/ngày trước nhập viện).\n• Theo dõi sát K+, Na+, Creatinin/eGFR, cân nặng mỗi ngày & cân bằng dịch vào/ra."
};

function getDiureticGuidesConfig() {
  if (!rulePack.diureticGuides || typeof rulePack.diureticGuides !== "object") {
    rulePack.diureticGuides = { ...DEFAULT_DIURETIC_GUIDES };
  }
  return {
    naiveTitle: rulePack.diureticGuides.naiveTitle || DEFAULT_DIURETIC_GUIDES.naiveTitle,
    naiveDetail: rulePack.diureticGuides.naiveDetail || DEFAULT_DIURETIC_GUIDES.naiveDetail,
    chronicTitle: rulePack.diureticGuides.chronicTitle || DEFAULT_DIURETIC_GUIDES.chronicTitle,
    chronicDetail: rulePack.diureticGuides.chronicDetail || DEFAULT_DIURETIC_GUIDES.chronicDetail
  };
}

function escapeHtmlBasic(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderPumpAndDiureticSubTab(pt) {
  const box = document.getElementById("toolSubTabContent");
  if (!box) return;
  if (!Array.isArray(rulePack.vasopressorPresets) || !rulePack.vasopressorPresets.length) {
    rulePack.vasopressorPresets = JSON.parse(JSON.stringify(DEFAULT_RULE_PACK.vasopressorPresets));
  }
  const presets = rulePack.vasopressorPresets;
  const activePreset = presets.find(p => p.id === uiState.activePumpPresetId) || presets[0];
  uiState.activePumpPresetId = activePreset.id;
  const latestV = pt && pt.vitals_history && pt.vitals_history[0];
  const defaultWeight = latestV && latestV.weight ? latestV.weight : 60;

  box.innerHTML = `
    <div class="card" style="margin-bottom:12px; background:var(--surface-2);">
      <div class="card-title"><span>1. Tính liều &amp; Tốc độ bơm tiêm điện (ml/giờ)</span></div>
      <div class="grid-2">
        <div>
          <label>Chọn thuốc vận mạch / truyền tĩnh mạch</label>
          <select id="pumpPresetSelect" onchange="onChangePumpPreset()">
            ${presets.map(p => `<option value="${p.id}" ${p.id === activePreset.id ? "selected" : ""}>${escapeHtmlBasic(p.name)}</option>`).join("")}
          </select>
        </div>
        <div>
          <label>Cân nặng bệnh nhân (kg)</label>
          <input type="number" step="0.5" id="pumpWeightKg" value="${defaultWeight}" oninput="recalcInfusionPump()" />
        </div>
        <div>
          <label>Hàm lượng thuốc pha (mg)</label>
          <input type="number" step="0.1" id="pumpDrugMg" value="${activePreset.defaultDrugMg}" oninput="recalcInfusionPump()" />
        </div>
        <div>
          <label>Tổng thể tích bơm / chai dịch pha (ml)</label>
          <input type="number" step="1" id="pumpTotalVolMl" value="${activePreset.defaultVolMl}" oninput="recalcInfusionPump()" />
        </div>
      </div>

      <div class="grid-2" style="margin-top:8px;">
        <div>
          <label id="pumpDoseInputLabel">Liều mong muốn</label>
          <input type="number" step="0.01" id="pumpDesiredDose" value="0.05" oninput="recalcInfusionPump()" />
        </div>
        <div>
          <label>Hoặc nhập tốc độ máy (ml/giờ) để quy ra liều</label>
          <input type="number" step="0.1" id="pumpRateInput" placeholder="VD: 3.0" oninput="recalcDoseFromPumpRate()" />
        </div>
      </div>

      <div id="pumpCalcOutput" class="calc-result-box"></div>
      <div class="alert-box alert-info" style="margin-top:8px; margin-bottom:0; cursor:pointer; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none;" id="pumpGuidelineBox" title="Nhấn giữ để chỉnh sửa mô tả thuốc"></div>
      <div id="pumpPresetEditorBox" style="display:none; margin-top:10px; padding:10px; background:#fff; border:1px solid var(--border); border-radius:10px;"></div>
    </div>

    <div class="card" style="margin-bottom:0; background:var(--surface-2);">
      <div class="card-title"><span>2. Gợi ý chiến lược Lợi tiểu quai (Furosemide)</span></div>
      <div class="grid-2">
        <div>
          <label>Tình trạng dùng lợi tiểu trước đó</label>
          <select id="diureticNaiveSelect" onchange="recalcDiureticGuide()">
            <option value="naive">Chưa dùng lợi tiểu mạn / mới khởi trị</option>
            <option value="chronic">Đã dùng lợi tiểu mạn tính</option>
          </select>
        </div>
        <div>
          <label>Liều Furosemide uống/ngày trước đó (mg, nếu dùng mạn)</label>
          <input type="number" id="diureticPriorOralMg" value="40" oninput="recalcDiureticGuide()" />
        </div>
      </div>
      <div id="diureticGuideOutput" class="calc-result-box" style="cursor:pointer; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none;" title="Nhấn giữ để chỉnh sửa mô tả lợi tiểu"></div>
      <div id="diureticEditorBox" style="display:none; margin-top:10px; padding:10px; background:#fff; border:1px solid var(--border); border-radius:10px;"></div>
    </div>
  `;
  recalcInfusionPump();
  recalcDiureticGuide();
  bindLongPressEdit(document.getElementById("pumpGuidelineBox"), () => togglePumpPresetEditor(true));
  bindLongPressEdit(document.getElementById("diureticGuideOutput"), () => toggleDiureticGuideEditor(true));
  enhanceAllInputsWithClearAndSuggest(box);
}

function bindLongPressEdit(el, onTrigger) {
  if (!el || el.dataset.lpBound === "1") return;
  el.dataset.lpBound = "1";
  let timer = null;
  let startX = 0;
  let startY = 0;
  let touchHandled = false;

  const cancel = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  el.addEventListener("touchstart", (e) => {
    touchHandled = true;
    const t = e.touches && e.touches[0];
    startX = t ? t.clientX : 0;
    startY = t ? t.clientY : 0;
    cancel();
    timer = setTimeout(() => {
      timer = null;
      onTrigger();
    }, 500);
  }, { passive: true });

  el.addEventListener("touchmove", (e) => {
    if (!timer) return;
    const t = e.touches && e.touches[0];
    if (!t) return;
    if (Math.abs(t.clientX - startX) > 10 || Math.abs(t.clientY - startY) > 10) cancel();
  }, { passive: true });

  el.addEventListener("touchend", cancel);
  el.addEventListener("touchcancel", cancel);

  el.addEventListener("mousedown", (e) => {
    if (touchHandled) {
      touchHandled = false;
      return;
    }
    if (e.button !== 0) return;
    startX = e.clientX;
    startY = e.clientY;
    cancel();
    timer = setTimeout(() => {
      timer = null;
      onTrigger();
    }, 500);
  });

  el.addEventListener("mousemove", (e) => {
    if (!timer) return;
    if (Math.abs(e.clientX - startX) > 10 || Math.abs(e.clientY - startY) > 10) cancel();
  });

  el.addEventListener("mouseup", cancel);
  el.addEventListener("mouseleave", cancel);
}

function togglePumpPresetEditor(forceOpen) {
  const ed = document.getElementById("pumpPresetEditorBox");
  if (!ed) return;
  const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : ed.style.display === "none";
  if (!shouldOpen) {
    ed.style.display = "none";
    ed.innerHTML = "";
    return;
  }
  const presets = rulePack.vasopressorPresets || DEFAULT_RULE_PACK.vasopressorPresets;
  const p = presets.find(item => item.id === uiState.activePumpPresetId) || presets[0];
  const isDefaultPreset = (DEFAULT_RULE_PACK.vasopressorPresets || []).some(d => d.id === p.id);

  ed.style.display = "block";
  ed.innerHTML = `
    <div style="font-weight:700; font-size:13.5px; margin-bottom:8px; color:#0b2545;">Chỉnh sửa mô tả thuốc: ${escapeHtmlBasic(p.name)}</div>
    <div class="grid-2">
      <div style="grid-column:1/-1;">
        <label>Tên thuốc hiển thị</label>
        <input type="text" id="editPumpName" value="${escapeHtmlBasic(p.name)}" />
      </div>
      <div>
        <label>Hàm lượng mặc định (mg)</label>
        <input type="number" step="0.1" id="editPumpDefaultMg" value="${p.defaultDrugMg}" />
      </div>
      <div>
        <label>Thể tích pha mặc định (ml)</label>
        <input type="number" step="1" id="editPumpDefaultVol" value="${p.defaultVolMl}" />
      </div>
      <div style="grid-column:1/-1;">
        <label>Liều khởi đầu tham khảo</label>
        <input type="text" id="editPumpStartDose" value="${escapeHtmlBasic(p.startDose)}" />
      </div>
      <div style="grid-column:1/-1;">
        <label>Chuẩn độ liều</label>
        <input type="text" id="editPumpTitration" value="${escapeHtmlBasic(p.titrationStep)}" />
      </div>
      <div style="grid-column:1/-1;">
        <label>Lưu ý liều / giới hạn</label>
        <input type="text" id="editPumpMaxDose" value="${escapeHtmlBasic(p.maxDose)}" />
      </div>
      <div style="grid-column:1/-1;">
        <label>Mô tả chi tiết / Ghi chú thêm (cách pha, đường truyền, theo dõi...)</label>
        <textarea id="editPumpDetailNote" rows="3" placeholder="Nhập mô tả chi tiết hoặc hướng dẫn sử dụng tại khoa...">${escapeHtmlBasic(p.detailNote || "")}</textarea>
      </div>
    </div>
    <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
      <button type="button" class="btn-sm btn-primary" onclick="savePumpPresetDetails()">Lưu mô tả thuốc</button>
      ${isDefaultPreset ? `<button type="button" class="btn-sm" onclick="resetPumpPresetToDefault()">Khôi phục mặc định</button>` : ""}
      <button type="button" class="btn-sm" onclick="togglePumpPresetEditor(false)">Hủy</button>
    </div>
  `;
}

function savePumpPresetDetails() {
  if (!Array.isArray(rulePack.vasopressorPresets)) {
    rulePack.vasopressorPresets = JSON.parse(JSON.stringify(DEFAULT_RULE_PACK.vasopressorPresets));
  }
  const idx = rulePack.vasopressorPresets.findIndex(item => item.id === uiState.activePumpPresetId);
  if (idx < 0) return;

  const p = rulePack.vasopressorPresets[idx];
  const nextName = (document.getElementById("editPumpName")?.value || "").trim();
  const nextMg = parseFloat(document.getElementById("editPumpDefaultMg")?.value);
  const nextVol = parseFloat(document.getElementById("editPumpDefaultVol")?.value);

  pushUndoSnapshot();
  if (nextName) p.name = nextName;
  if (!isNaN(nextMg) && nextMg > 0) {
    p.defaultDrugMg = nextMg;
    const drugEl = document.getElementById("pumpDrugMg");
    if (drugEl) drugEl.value = nextMg;
  }
  if (!isNaN(nextVol) && nextVol > 0) {
    p.defaultVolMl = nextVol;
    const volEl = document.getElementById("pumpTotalVolMl");
    if (volEl) volEl.value = nextVol;
  }
  p.startDose = (document.getElementById("editPumpStartDose")?.value || "").trim();
  p.titrationStep = (document.getElementById("editPumpTitration")?.value || "").trim();
  p.maxDose = (document.getElementById("editPumpMaxDose")?.value || "").trim();
  p.detailNote = (document.getElementById("editPumpDetailNote")?.value || "").trim();

  saveDb(null, { syncSharedMeta: true });
  const sel = document.getElementById("pumpPresetSelect");
  if (sel && sel.options[sel.selectedIndex]) {
    sel.options[sel.selectedIndex].textContent = p.name;
  }
  togglePumpPresetEditor(false);
  recalcInfusionPump();
  showToast("Đã cập nhật mô tả thuốc bơm tiêm điện");
}

function resetPumpPresetToDefault() {
  const def = (DEFAULT_RULE_PACK.vasopressorPresets || []).find(d => d.id === uiState.activePumpPresetId);
  if (!def) return;
  const idx = (rulePack.vasopressorPresets || []).findIndex(item => item.id === uiState.activePumpPresetId);
  if (idx < 0) return;
  pushUndoSnapshot();
  rulePack.vasopressorPresets[idx] = JSON.parse(JSON.stringify(def));
  saveDb(null, { syncSharedMeta: true });
  const sel = document.getElementById("pumpPresetSelect");
  if (sel && sel.options[sel.selectedIndex]) sel.options[sel.selectedIndex].textContent = def.name;
  const drugEl = document.getElementById("pumpDrugMg");
  const volEl = document.getElementById("pumpTotalVolMl");
  if (drugEl) drugEl.value = def.defaultDrugMg;
  if (volEl) volEl.value = def.defaultVolMl;
  togglePumpPresetEditor(false);
  recalcInfusionPump();
  showToast("Đã khôi phục mặc định thuốc");
}

function toggleDiureticGuideEditor(forceOpen) {
  const ed = document.getElementById("diureticEditorBox");
  if (!ed) return;
  const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : ed.style.display === "none";
  if (!shouldOpen) {
    ed.style.display = "none";
    ed.innerHTML = "";
    return;
  }
  const cfg = getDiureticGuidesConfig();
  ed.style.display = "block";
  ed.innerHTML = `
    <div style="font-weight:700; font-size:13.5px; margin-bottom:6px; color:#0b2545;">Chỉnh sửa mô tả chi tiết Lợi tiểu quai (Furosemide)</div>
    <div class="muted" style="font-size:12px; margin-bottom:8px;">Có thể dùng biến động <code>{priorOral}</code>, <code>{suggestedIv}</code>, <code>{suggestedIv2}</code> để tự tính theo liều nền.</div>
    <div style="display:flex; flex-direction:column; gap:8px;">
      <div>
        <label>Tiêu đề — Chưa dùng lợi tiểu mạn</label>
        <input type="text" id="editDiuNaiveTitle" value="${escapeHtmlBasic(cfg.naiveTitle)}" />
      </div>
      <div>
        <label>Mô tả chi tiết — Chưa dùng lợi tiểu mạn</label>
        <textarea id="editDiuNaiveDetail" rows="4">${escapeHtmlBasic(cfg.naiveDetail)}</textarea>
      </div>
      <div>
        <label>Tiêu đề — Đã dùng lợi tiểu mạn tính</label>
        <input type="text" id="editDiuChronicTitle" value="${escapeHtmlBasic(cfg.chronicTitle)}" />
      </div>
      <div>
        <label>Mô tả chi tiết — Đã dùng lợi tiểu mạn tính</label>
        <textarea id="editDiuChronicDetail" rows="4">${escapeHtmlBasic(cfg.chronicDetail)}</textarea>
      </div>
    </div>
    <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
      <button type="button" class="btn-sm btn-primary" onclick="saveDiureticGuideDetails()">Lưu mô tả lợi tiểu</button>
      <button type="button" class="btn-sm" onclick="resetDiureticGuideToDefault()">Khôi phục mặc định</button>
      <button type="button" class="btn-sm" onclick="toggleDiureticGuideEditor(false)">Hủy</button>
    </div>
  `;
}

function saveDiureticGuideDetails() {
  pushUndoSnapshot();
  rulePack.diureticGuides = {
    naiveTitle: (document.getElementById("editDiuNaiveTitle")?.value || "").trim() || DEFAULT_DIURETIC_GUIDES.naiveTitle,
    naiveDetail: (document.getElementById("editDiuNaiveDetail")?.value || "").trim() || DEFAULT_DIURETIC_GUIDES.naiveDetail,
    chronicTitle: (document.getElementById("editDiuChronicTitle")?.value || "").trim() || DEFAULT_DIURETIC_GUIDES.chronicTitle,
    chronicDetail: (document.getElementById("editDiuChronicDetail")?.value || "").trim() || DEFAULT_DIURETIC_GUIDES.chronicDetail
  };
  saveDb(null, { syncSharedMeta: true });
  toggleDiureticGuideEditor(false);
  recalcDiureticGuide();
  showToast("Đã cập nhật mô tả lợi tiểu");
}

function resetDiureticGuideToDefault() {
  pushUndoSnapshot();
  rulePack.diureticGuides = { ...DEFAULT_DIURETIC_GUIDES };
  saveDb(null, { syncSharedMeta: true });
  toggleDiureticGuideEditor(false);
  recalcDiureticGuide();
  showToast("Đã khôi phục mặc định hướng dẫn lợi tiểu");
}

function onChangePumpPreset() {
  const id = document.getElementById("pumpPresetSelect").value;
  uiState.activePumpPresetId = id;
  const presets = rulePack.vasopressorPresets || DEFAULT_RULE_PACK.vasopressorPresets;
  const p = presets.find(item => item.id === id) || presets[0];
  document.getElementById("pumpDrugMg").value = p.defaultDrugMg;
  document.getElementById("pumpTotalVolMl").value = p.defaultVolMl;
  const doseEl = document.getElementById("pumpDesiredDose");
  if (p.unitType === "mcg_kg_min") doseEl.value = id === "dopamine" ? "5" : (id === "dobutamine" ? "3" : "0.05");
  else if (p.unitType === "units_min") doseEl.value = "0.02";
  else if (p.unitType === "mcg_min") doseEl.value = "15";
  else if (p.unitType === "mg_hr") doseEl.value = "5";
  const ed = document.getElementById("pumpPresetEditorBox");
  if (ed && ed.style.display !== "none") togglePumpPresetEditor(true);
  recalcInfusionPump();
}

function recalcInfusionPump() {
  const presets = rulePack.vasopressorPresets || DEFAULT_RULE_PACK.vasopressorPresets;
  const p = presets.find(item => item.id === uiState.activePumpPresetId) || presets[0];
  const wt = Math.max(1, Number(document.getElementById("pumpWeightKg")?.value || 60));
  const drugMg = Math.max(0.01, Number(document.getElementById("pumpDrugMg")?.value || 4));
  const volMl = Math.max(1, Number(document.getElementById("pumpTotalVolMl")?.value || 50));
  const desired = Math.max(0, Number(document.getElementById("pumpDesiredDose")?.value || 0));

  const concMcgPerMl = (drugMg * 1000) / volMl;
  const lblEl = document.getElementById("pumpDoseInputLabel");
  const outEl = document.getElementById("pumpCalcOutput");
  const guideEl = document.getElementById("pumpGuidelineBox");
  const rateInp = document.getElementById("pumpRateInput");
  if (!outEl || !guideEl) return;

  let mlPerHr = 0;
  let unitLabel = "";
  if (p.unitType === "mcg_kg_min") {
    unitLabel = "mcg/kg/phút";
    mlPerHr = (desired * wt * 60) / concMcgPerMl;
  } else if (p.unitType === "units_min") {
    unitLabel = "đơn vị/phút";
    const concUnitsPerMl = drugMg / volMl;
    mlPerHr = (desired * 60) / concUnitsPerMl;
  } else if (p.unitType === "mcg_min") {
    unitLabel = "mcg/phút";
    mlPerHr = (desired * 60) / concMcgPerMl;
  } else {
    unitLabel = "mg/giờ";
    const concMgPerMl = drugMg / volMl;
    mlPerHr = desired / concMgPerMl;
  }

  if (lblEl) lblEl.textContent = `Liều mong muốn (${unitLabel})`;
  if (rateInp && document.activeElement !== rateInp) {
    rateInp.value = mlPerHr ? mlPerHr.toFixed(2) : "";
  }

  const summaryStr = `${p.name}: pha ${drugMg}mg / ${volMl}ml (nồng độ ${concMcgPerMl.toFixed(1)} mcg/ml) → Liều ${desired} ${unitLabel} = ${mlPerHr.toFixed(2)} ml/giờ (CN ${wt}kg)`;
  uiState.lastPumpCalcText = summaryStr;

  outEl.innerHTML = `
    <div style="font-size:16px; font-weight:800; color:#0b2545;">Tốc độ bơm: ${mlPerHr.toFixed(2)} ml/giờ</div>
    <div class="muted" style="margin-top:3px;">Nồng độ dung dịch: <b>${concMcgPerMl.toFixed(1)} mcg/ml</b> (${drugMg} mg / ${volMl} ml) • Cân nặng tính liều: <b>${wt} kg</b></div>
  `;

  const detailHtml = p.detailNote
    ? `<div style="margin-top:6px; padding-top:6px; border-top:1px dashed #93c5fd; white-space:pre-line;">${escapeHtmlBasic(p.detailNote)}</div>`
    : "";

  guideEl.innerHTML = `
    <strong>${escapeHtmlBasic(p.name)}</strong><br/>
    • Liều khởi đầu tham khảo: ${escapeHtmlBasic(p.startDose)}<br/>
    • Chuẩn độ liều: ${escapeHtmlBasic(p.titrationStep)}<br/>
    • Lưu ý liều / giới hạn: ${escapeHtmlBasic(p.maxDose)}
    ${detailHtml}
  `;
}

function recalcDoseFromPumpRate() {
  const presets = rulePack.vasopressorPresets || DEFAULT_RULE_PACK.vasopressorPresets;
  const p = presets.find(item => item.id === uiState.activePumpPresetId) || presets[0];
  const wt = Math.max(1, Number(document.getElementById("pumpWeightKg")?.value || 60));
  const drugMg = Math.max(0.01, Number(document.getElementById("pumpDrugMg")?.value || 4));
  const volMl = Math.max(1, Number(document.getElementById("pumpTotalVolMl")?.value || 50));
  const rate = Math.max(0, Number(document.getElementById("pumpRateInput")?.value || 0));

  const concMcgPerMl = (drugMg * 1000) / volMl;
  const doseInp = document.getElementById("pumpDesiredDose");
  if (!doseInp) return;

  let doseVal = 0;
  if (p.unitType === "mcg_kg_min") doseVal = (rate * concMcgPerMl) / (wt * 60);
  else if (p.unitType === "units_min") doseVal = (rate * (drugMg / volMl)) / 60;
  else if (p.unitType === "mcg_min") doseVal = (rate * concMcgPerMl) / 60;
  else doseVal = rate * (drugMg / volMl);

  doseInp.value = doseVal ? Number(doseVal.toFixed(3)) : 0;
  recalcInfusionPump();
}

function recalcDiureticGuide() {
  const mode = document.getElementById("diureticNaiveSelect")?.value || "naive";
  const priorOral = Math.max(0, Number(document.getElementById("diureticPriorOralMg")?.value || 40));
  const out = document.getElementById("diureticGuideOutput");
  if (!out) return;

  const cfg = getDiureticGuidesConfig();
  const suggestedIv = Math.max(20, priorOral);
  const applyTokens = (txt) => escapeHtmlBasic(txt)
    .replace(/\{priorOral\}/g, String(priorOral))
    .replace(/\{suggestedIv\}/g, String(suggestedIv))
    .replace(/\{suggestedIv2\}/g, String(suggestedIv * 2));

  if (mode === "naive") {
    out.innerHTML = `
      <strong>${applyTokens(cfg.naiveTitle)}</strong>
      <div style="margin-top:4px; white-space:pre-line;">${applyTokens(cfg.naiveDetail)}</div>
    `;
  } else {
    out.innerHTML = `
      <strong>${applyTokens(cfg.chronicTitle)}</strong>
      <div style="margin-top:4px; white-space:pre-line;">${applyTokens(cfg.chronicDetail)}</div>
    `;
  }
}/* ==========================================================================
   14. SECTION 6: WARD ROUND (SPLIT SYMPTOMS + SYNCED FUNCTIONAL + ORGANS)
   ========================================================================== */
function getOrganDetailTextForPatient(pt, org) {
  if (!pt || !org) return "";
  pt.organ_notes = pt.organ_notes || {};
  const legacyFindings = (org.findings || [])
    .filter(f => ((pt.organ_exams && pt.organ_exams[org.system]) || []).includes(f.code))
    .map(f => f.label);
  const curNote = (pt.organ_notes[org.system] || "").trim();
  const extraLegacy = legacyFindings.filter(lf => !curNote.includes(lf));
  return [curNote, ...extraLegacy].filter(Boolean).join("\n");
}

function getAllOrganDetailsMapForPatient(pt) {
  const map = {};
  (rulePack.organSystems || []).forEach(org => {
    const txt = getOrganDetailTextForPatient(pt, org);
    if (txt) map[org.system] = txt;
  });
  return map;
}

function getInitialSymptomsFromIntake(pt) {
  if (!pt) return [];
  const ccFromIntake = (rulePack.chiefComplaints || [])
    .filter(c => (pt.chief_complaints || []).includes(c.code))
    .map(c => c.label);
  const customCc = (pt.custom_chief_complaint || "")
    .split(/[,;]+/)
    .map(s => s.trim())
    .filter(Boolean);
  const assocCc = ((pt.cc_7_attributes && pt.cc_7_attributes.associated) || "")
    .split(/[,;]+/)
    .map(s => s.trim())
    .filter(Boolean);
  const secSyms = (pt.symptoms_7 || [])
    .map(s => (s && s.name ? String(s.name).trim() : ""))
    .filter(Boolean);
  const merged = [...customCc, ...ccFromIntake, ...assocCc, ...secSyms];
  const seen = new Set();
  return merged.filter(item => {
    const k = item.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function ensureRoundState(pt) {
  const fb = ensureFunctionalFields(pt);
  pt.round_state = pt.round_state || {};
  const hasAnyRound = Array.isArray(pt.rounds) && pt.rounds.length > 0;

  pt.round_state.removedIntakeSymptoms = Array.isArray(pt.round_state.removedIntakeSymptoms)
    ? pt.round_state.removedIntakeSymptoms
    : [];
  const removedIntakeSet = new Set(
    pt.round_state.removedIntakeSymptoms.map(s => String(s || "").trim().toLowerCase()).filter(Boolean)
  );

  if (!hasAnyRound) {
    // Mục B (Diễn tiến triệu chứng & sinh hoạt): chỉ lấy từ phiếu đi buồng trước, KHÔNG kéo từ bệnh án nhập viện
    if (!Array.isArray(pt.round_state.admissionSymptoms)) {
      pt.round_state.admissionSymptoms = [];
    }
    if (!Array.isArray(pt.round_state.newSymptoms)) {
      pt.round_state.newSymptoms = [];
    }
    if (!pt.round_state.functional) {
      pt.round_state.functional = {
        appetiteText: "",
        stoolText: "",
        urineText: "",
        sleepText: ""
      };
    }
    if (!pt.round_state.organEditedInRound) {
      const intakeOrgMap = getAllOrganDetailsMapForPatient(pt);
      const curOrgMap = (pt.round_state.organDetails && typeof pt.round_state.organDetails === "object")
        ? { ...pt.round_state.organDetails }
        : {};
      Object.keys(intakeOrgMap).forEach(k => {
        if (!curOrgMap[k]) curOrgMap[k] = intakeOrgMap[k];
      });
      pt.round_state.organDetails = curOrgMap;
    }
    pt.round_state.seededFromIntake = true;
  } else {
    const latestR = pt.rounds[0] || {};
    if (!Array.isArray(pt.round_state.admissionSymptoms)) {
      pt.round_state.admissionSymptoms = [...(latestR.admissionSymptomsSnapshot || latestR.symptomsSnapshot || [])];
    }
    if (!Array.isArray(pt.round_state.newSymptoms)) {
      pt.round_state.newSymptoms = [...(latestR.newSymptomsSnapshot || [])];
    }
    if (!pt.round_state.functional) {
      const lfn = latestR.functionalSnapshot || {};
      pt.round_state.functional = {
        appetiteText: lfn.appetiteText || fb.appetiteText || "",
        stoolText: lfn.stoolText || fb.stoolText || "",
        urineText: lfn.urineText || fb.urineText || "",
        sleepText: lfn.sleepText || fb.sleepText || ""
      };
    }
    if (!pt.round_state.organDetails || typeof pt.round_state.organDetails !== "object") {
      pt.round_state.organDetails = (latestR.organNotesSnapshot && typeof latestR.organNotesSnapshot === "object")
        ? { ...latestR.organNotesSnapshot }
        : getAllOrganDetailsMapForPatient(pt);
    }
  }
  return pt.round_state;
}

function copyFunctionalFromIntakeToRound() {
  const pt = getCurrentPatient();
  if (!pt) return;
  pushUndoSnapshot();
  const fb = ensureFunctionalFields(pt);
  const rs = ensureRoundState(pt);
  rs.functional = {
    appetiteText: fb.appetiteText || "",
    stoolText: fb.stoolText || "",
    urineText: fb.urineText || "",
    sleepText: fb.sleepText || ""
  };
  rs.functionalEditedInRound = true;
  saveDb(pt.id);
  renderRoundSection(pt);
  enhanceAllInputsWithClearAndSuggest();
}

function toggleRoundHistoryExpand(rIdx) {
  uiState.expandedRoundIndices = uiState.expandedRoundIndices || new Set();
  if (uiState.expandedRoundIndices.has(rIdx)) {
    uiState.expandedRoundIndices.delete(rIdx);
  } else {
    uiState.expandedRoundIndices.add(rIdx);
  }
  const pt = getCurrentPatient();
  if (pt) {
    renderRoundSection(pt);
    enhanceAllInputsWithClearAndSuggest();
  }
}

function onRoundEntryDateTimeChanged() {
  const dEl = document.getElementById("roundEntryDateInput");
  const tEl = document.getElementById("roundEntryTimeInput");
  if (dEl) dEl.dataset.userEdited = "1";
  if (tEl) tEl.dataset.userEdited = "1";
  const d = (dEl?.value || getLocalDateStr()).trim();
  const t = (tEl?.value || getLocalTimeStr()).trim();
  const isEditing = typeof uiState.editingRoundIdx === "number";
  const lbl = document.getElementById("roundDateLabel");
  if (lbl) lbl.textContent = isEditing ? `Đang sửa phiếu: ${d} ${t}` : `Phiên đi buồng: ${d} ${t}`;
  const bannerTime = document.getElementById("roundEditingBannerTime");
  if (bannerTime && isEditing) bannerTime.textContent = `${d} ${t}`;
}

function resetRoundEntryDateTimeToNow() {
  const dEl = document.getElementById("roundEntryDateInput");
  const tEl = document.getElementById("roundEntryTimeInput");
  const d = getLocalDateStr();
  const t = getLocalTimeStr();
  if (dEl) { dEl.value = d; delete dEl.dataset.userEdited; }
  if (tEl) { tEl.value = t; delete tEl.dataset.userEdited; }
  const isEditing = typeof uiState.editingRoundIdx === "number";
  const lbl = document.getElementById("roundDateLabel");
  if (lbl) lbl.textContent = isEditing ? `Đang sửa phiếu: ${d} ${t}` : `Phiên đi buồng: ${d} ${t}`;
  const bannerTime = document.getElementById("roundEditingBannerTime");
  if (bannerTime && isEditing) bannerTime.textContent = `${d} ${t}`;
}

function renderRoundSection(pt) {
  ensureCurrentDiagnoses(pt);
  const rs = ensureRoundState(pt);
  const nowStr = getLocalDateTimeStr();
  document.getElementById("roundDateLabel").textContent = `Phiên đi buồng: ${nowStr}`;

  const rpContainer = document.getElementById("roundProblemsContainer");
  if (!pt.problems || pt.problems.length === 0) {
    rpContainer.innerHTML = `<div class="muted">Chưa có vấn đề lâm sàng. Bấm <b>+ Thêm vấn đề</b> để thêm.</div>`;
  } else {
    rpContainer.innerHTML = pt.problems.map((prb, idx) => `
      <div class="prob-item round-press-item" data-round-prob-idx="${idx}" style="background:#fff; cursor:pointer;" title="Ấn giữ để sửa hoặc xóa vấn đề">
        <div class="prob-top">
          <strong>${prb.title}</strong>
          <div style="display:flex; gap:5px; align-items:center;">
            <span class="muted" style="font-size:11px;">giữ để sửa/xóa</span>
            <select id="rndTrend_${idx}" style="width:auto; min-height:34px; font-size:13px;" onclick="event.stopPropagation()">
              <option value="Đỡ" ${prb.trend === "Đỡ" ? "selected" : ""}>Đỡ</option>
              <option value="Không đổi" ${prb.trend === "Không đổi" ? "selected" : ""}>Không đổi</option>
              <option value="Nặng hơn" ${prb.trend === "Nặng hơn" ? "selected" : ""}>Nặng hơn</option>
            </select>
          </div>
        </div>
        <div class="muted" style="margin:4px 0;">Mục tiêu: ${prb.target || "-"}</div>
        <input type="text" id="rndNote_${idx}" value="${prb.note || ""}" placeholder="Ghi chú diễn tiến hôm nay cho vấn đề này..." onclick="event.stopPropagation()" />
      </div>
    `).join("");

    rpContainer.querySelectorAll(".round-press-item").forEach(card => {
      bindLongPressToElement(card, () => {
        const idx = Number(card.dataset.roundProbIdx);
        openRoundProblemActionModal(idx);
      });
    });
  }

  const admSymList = document.getElementById("rndAdmissionSymptomsList");
  const newSymList = document.getElementById("rndNewSymptomsList");
  const parseSymParts = (raw) => {
    const str = String(raw || "").trim();
    const colonIdx = str.indexOf(":");
    if (colonIdx > 0) {
      return { name: str.slice(0, colonIdx).trim(), detail: str.slice(colonIdx + 1).trim() };
    }
    return { name: str, detail: "" };
  };
  const renderUnifiedSymptomRows = () => {
    const renderSymCard = (s, idx, type) => {
      const parsed = parseSymParts(s);
      const isNew = type === "new";
      const inpId = `rndSymInlineDetail_${type}_${idx}`;
      return `
        <div class="round-sym-row sym-press-item" data-sym-type="${type}" data-sym-idx="${idx}"
          style="flex-direction:column; align-items:stretch; gap:6px; cursor:pointer; ${isNew ? "background:#fffbeb; border-color:#fcd34d;" : ""}"
          title="Ấn giữ tiêu đề triệu chứng để sửa tên hoặc xóa">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <span style="flex:1; font-weight:700; color:${isNew ? "#78350f" : "#0b2545"};">
              ${isNew ? `<span class="badge badge-warn" style="margin-right:4px;">Mới</span>` : ""}${parsed.name}
            </span>
            <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
              <span class="muted" style="font-size:11px;">giữ để sửa</span>
              <button type="button" class="btn-xs btn-danger" onclick="event.stopPropagation(); removeRoundSymptomItem('${type}', ${idx})" title="Xóa triệu chứng">×</button>
            </div>
          </div>
          <div class="ac-wrap" onclick="event.stopPropagation()">
            <input type="text" id="${inpId}" value="${parsed.detail.replace(/"/g, "&quot;")}"
              placeholder="Nhập đánh giá chi tiết cho '${parsed.name.replace(/"/g, "&quot;")}' (VD: Giảm rõ so với hôm qua...) rồi ấn Enter..."
              onfocus="openSymptomDetailAc('${inpId}', '')"
              oninput="openSymptomDetailAc('${inpId}', '')"
              onchange="saveRoundSymptomInlineDetail('${type}', ${idx}, this.value)"
              onkeydown="if(event.key==='Enter'){event.preventDefault(); event.stopPropagation(); saveRoundSymptomInlineDetail('${type}', ${idx}, this.value, true);}" />
          </div>
        </div>
      `;
    };

    const admRows = (rs.admissionSymptoms || []).map((s, idx) => renderSymCard(s, idx, "admission")).join("");
    const newRows = (rs.newSymptoms || []).map((s, idx) => renderSymCard(s, idx, "new")).join("");
    if (admSymList) admSymList.innerHTML = admRows;
    if (newSymList) newSymList.innerHTML = newRows;
    if (admSymList && !admRows && !newRows) {
      admSymList.innerHTML = `<div class="muted">Chưa có triệu chứng. Nhập tên &amp; đánh giá phía dưới rồi bấm <b>Thêm</b> hoặc <b>Enter</b>.</div>`;
    }

    document.querySelectorAll(".sym-press-item").forEach(rowEl => {
      bindLongPressToElement(rowEl, () => {
        const type = rowEl.dataset.symType;
        const idx = Number(rowEl.dataset.symIdx);
        openRoundSymptomActionModal(type, idx);
      });
    });
  };
  renderUnifiedSymptomRows();

  const rf = rs.functional || {};
  if (document.getElementById("rndFuncAppetite")) document.getElementById("rndFuncAppetite").value = rf.appetiteText || "";
  if (document.getElementById("rndFuncStool")) document.getElementById("rndFuncStool").value = rf.stoolText || "";
  if (document.getElementById("rndFuncUrine")) document.getElementById("rndFuncUrine").value = rf.urineText || "";
  if (document.getElementById("rndFuncSleep")) document.getElementById("rndFuncSleep").value = rf.sleepText || "";

  const rndOrgBox = document.getElementById("roundOrganExamContainer");
  rs.organDetails = rs.organDetails || getAllOrganDetailsMapForPatient(pt);
  if (rndOrgBox) {
    rndOrgBox.innerHTML = `<div class="grid-2">` + (rulePack.organSystems || []).map(org => {
      const curNote = rs.organDetails[org.system] || "";
      return `
        <div class="prob-item" style="background:#fff; margin-bottom:0;">
          <label style="color:#0b2545; font-size:13.5px;">${org.label}</label>
          <form onsubmit="event.preventDefault(); handleOrganQuickSubmit('round', '${org.system}'); return false;" style="display:flex; gap:6px; align-items:center; margin-bottom:5px;">
            <div class="ac-wrap" style="flex:1; min-width:0;">
              <input type="text" id="rndOrganQuick_${org.system}" data-sug-ctx="organ_round_${org.system}" enterkeyhint="done"
                placeholder="Nhập tự do hoặc chọn gợi ý rồi ấn Enter..."
                onfocus="openFocusAc('rndOrganQuick_${org.system}', 'organ_round_${org.system}')"
                oninput="openFocusAc('rndOrganQuick_${org.system}', 'organ_round_${org.system}')"
                onkeydown="handleOrganQuickKeydown(event, 'round', '${org.system}')" />
            </div>

          </form>
          <textarea id="rndOrganNote_${org.system}" style="min-height:58px;" placeholder="Ghi nhận khám ${org.label.toLowerCase()} hôm nay...">${escapeHtml(curNote)}</textarea>
        </div>
      `;
    }).join("") + `</div>
      <div style="margin-top:8px;">
        <button type="button" class="btn-sm" style="width:100%; padding:10px; font-weight:700; border:1.5px dashed #94a3b8; background:#fff; color:#0b2545;" onclick="openPressureUlcerModal()">+ Thêm tổn thương tì đè</button>
      </div>`;
  }

  renderDynamicSchemaFields("roundDxDynamicFieldsBox", uiState.activeRoundDxSchema, "roundDxField");
  const rndDxBox = document.getElementById("roundDiagnosesContainer");
  const curDxs = getEffectiveCurrentDiagnoses(pt);
  if (rndDxBox) {
    if (!curDxs.length) {
      rndDxBox.innerHTML = `<div class="muted">Chưa có chẩn đoán hiện tại. Nhập vào ô phía trên và bấm <b>+ Thêm</b>.</div>`;
    } else {
      rndDxBox.innerHTML = `
        <div id="roundDxSortableList" class="dx-line-list">
          ${curDxs.map((dx, i) => `
            <div class="dx-line-item dblclick-edit-hint" data-dx-idx="${i}" ondblclick="openEditDiagnosisLineModal('current', ${i})" title="Double click để sửa • Ấn giữ ☰ và kéo để đổi thứ tự">
              <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
                <span class="dx-drag-handle" title="Ấn giữ và kéo để đổi thứ tự">☰</span>
                <span style="font-size:14px; font-weight:700; color:#0b2545;">${i + 1}. ${formatDiagnosisLineText(dx)}</span>
              </div>
              <div style="display:flex; gap:4px; flex-shrink:0;">
                <button type="button" class="btn-xs btn-danger" onclick="event.stopPropagation(); removeRoundDiagnosis(${i})" title="Xóa chẩn đoán">×</button>
              </div>
            </div>
          `).join("")}
        </div>
      `;
      bindDiagnosisReorderHandlers(
        document.getElementById("roundDxSortableList"),
        () => ensureCurrentDiagnoses(pt),
        () => { saveDb(pt.id); renderRoundSection(pt); renderWardList(); }
      );
    }
  }

  document.getElementById("rndHandoverInput").value = pt.handover_note || "";
  renderRoundTodayLabsPreview(pt);
  if (typeof renderRoundInpatientRiskPanel === "function") renderRoundInpatientRiskPanel(pt);
  renderRoundPressureUlcerEditor(pt);

  const editingIdx = (typeof uiState.editingRoundIdx === "number" && pt.rounds && pt.rounds[uiState.editingRoundIdx])
    ? uiState.editingRoundIdx
    : null;
  if (editingIdx === null) uiState.editingRoundIdx = null;
  const isFormOpen = Boolean(uiState.roundFormOpen || editingIdx !== null);
  const roundListCard = document.getElementById("roundListCard");
  const roundEntryFormCard = document.getElementById("roundEntryFormCard");
  if (roundListCard) roundListCard.style.display = isFormOpen ? "none" : "block";
  if (roundEntryFormCard) roundEntryFormCard.style.display = isFormOpen ? "block" : "none";
  const editBanner = document.getElementById("roundEditingBanner");
  const editBannerTime = document.getElementById("roundEditingBannerTime");
  const btnSaveMain = document.getElementById("btnSaveWardRoundMain");
  const btnDelBottom = document.getElementById("btnDeleteEditingRoundBottom");
  const btnCancelBottom = document.getElementById("btnCancelEditingRoundBottom");

  const roundDateInp = document.getElementById("roundEntryDateInput");
  const roundTimeInp = document.getElementById("roundEntryTimeInput");
  const roundTimeLbl = document.getElementById("roundEntryTimeLabel");
  if (roundTimeLbl) roundTimeLbl.style.display = editingIdx !== null ? "inline" : "none";

  if (editingIdx !== null) {
    const er = pt.rounds[editingIdx];
    const parts = String(er.timestamp || "").trim().split(" ");
    const dPart = parts[0] || getLocalDateStr();
    const tPart = (parts[1] || getLocalTimeStr()).slice(0, 5);
    if (roundDateInp) roundDateInp.value = dPart;
    if (roundTimeInp) roundTimeInp.value = tPart;
    const dispD = typeof formatDateDDMM === "function" ? formatDateDDMM(dPart, true) : dPart;
    document.getElementById("roundDateLabel").textContent = `Đang sửa phiếu: ${dispD} ${tPart}`;
    if (editBanner) editBanner.style.display = "flex";
    if (editBannerTime) editBannerTime.textContent = `${dispD} ${tPart}`;
    if (btnSaveMain) btnSaveMain.textContent = "Cập nhật phiếu đi buồng đang sửa";
    if (btnDelBottom) btnDelBottom.style.display = "inline-flex";
    if (btnCancelBottom) btnCancelBottom.style.display = "inline-flex";
  } else {
    if (roundDateInp && (!roundDateInp.dataset.userEdited || !roundDateInp.value)) {
      roundDateInp.value = getLocalDateStr();
    }
    if (roundTimeInp && (!roundTimeInp.dataset.userEdited || !roundTimeInp.value)) {
      roundTimeInp.value = getLocalTimeStr();
    }
    if (editBanner) editBanner.style.display = "none";
    if (btnSaveMain) btnSaveMain.textContent = "💾 Lưu phiếu đi buồng & Cập nhật Tổng quan";
    if (btnDelBottom) btnDelBottom.style.display = "none";
    if (btnCancelBottom) btnCancelBottom.style.display = "none";
  }

  const histEl = document.getElementById("roundHistoryList");
  const expandedSet = uiState.expandedRoundIndices || new Set();
  if (!pt.rounds || pt.rounds.length === 0) {
    histEl.innerHTML = `<div class="muted">Chưa có phiếu đi buồng nào được lưu.</div>`;
  } else {
    histEl.innerHTML = pt.rounds.map((r, rIdx) => {
      const admList = r.admissionSymptomsSnapshot || r.symptomsSnapshot || [];
      const newList = r.newSymptomsSnapshot || [];
      const fn = r.functionalSnapshot || {};
      const fnParts = [
        fn.appetiteText ? `Ăn uống: ${fn.appetiteText}` : "",
        fn.stoolText ? `Đại tiện: ${fn.stoolText}` : "",
        fn.urineText ? `Tiểu tiện: ${fn.urineText}` : "",
        fn.sleepText ? `Giấc ngủ/vận động: ${fn.sleepText}` : ""
      ].filter(Boolean);
      const isBeingEdited = editingIdx === rIdx;
      const isExpanded = expandedSet.has(rIdx);
      const organParas = (rulePack.organSystems || [])
        .map(o => (r.organNotesSnapshot && r.organNotesSnapshot[o.system]) ? String(r.organNotesSnapshot[o.system]).trim() : "")
        .filter(Boolean);

      return `
        <div class="round-list-compact-row round-hist-press-item ${isExpanded ? "is-expanded" : ""}" data-round-idx="${rIdx}" onclick="toggleRoundHistoryExpand(${rIdx})" ondblclick="event.stopPropagation(); loadRoundIntoEntryForm(${rIdx})" style="${isBeingEdited ? "outline:2px solid #d97706; background:#fffbeb;" : ""}" title="Chạm để xem chi tiết • Double click hoặc ấn giữ để đưa phiếu lên form sửa">
          <div class="prob-top">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <strong>Phiếu đi buồng: ${typeof formatDateTimeDDMMYYYY === "function" ? formatDateTimeDDMMYYYY(r.timestamp) : r.timestamp}</strong>
              ${isBeingEdited ? '<span class="badge badge-warn">Đang sửa</span>' : ''}
            </div>
            <div style="display:flex; align-items:center; gap:6px;" onclick="event.stopPropagation();">
              <button type="button" class="btn-xs" onclick="loadRoundIntoEntryForm(${rIdx})">Sửa phiếu</button>
              <span class="muted" style="font-size:12px; cursor:pointer;" onclick="toggleRoundHistoryExpand(${rIdx})">${isExpanded ? "▲ Thu gọn" : "▼ Xem chi tiết"}</span>
            </div>
          </div>
          ${isExpanded ? `
            <div style="margin-top:8px; padding-top:8px; border-top:1px dashed var(--border);" onclick="event.stopPropagation();">
              ${admList.length ? `<div class="round-summary-para"><b>Diễn tiến triệu chứng:</b> ${admList.join(" • ")}</div>` : ""}
              ${newList.length ? `<div class="round-summary-para new-sym-para"><b>Triệu chứng mới xuất hiện:</b> ${newList.join(" • ")}</div>` : ""}
              ${fnParts.length ? `<div class="round-summary-para"><b>Sinh hoạt:</b> ${fnParts.join(" • ")}</div>` : ""}
              ${(r.problemUpdates || []).map(u => `<div class="round-summary-para"><b>${u.title}</b> [${u.trend}]${u.note ? ` — ${u.note}` : ""}</div>`).join("")}
              ${organParas.length ? organParas.map(para => `<div class="round-organ-para">${para}</div>`).join("") : ""}
              ${(r.diagnosesSnapshot && r.diagnosesSnapshot.length) ? `<div class="round-summary-para"><b>Chẩn đoán tại phiếu:</b> ${r.diagnosesSnapshot.map((d, i) => `${i + 1}. ${formatDiagnosisLineText(d)}`).join("; ")}</div>` : ""}
              ${(r.nextLabs && r.nextLabs.length) ? `<div class="round-summary-para"><b>Đề nghị CLS tiếp theo:</b> ${r.nextLabs.join(", ")}</div>` : ""}
              ${r.handover ? `<div class="round-summary-para"><b>Bàn giao:</b> ${r.handover}</div>` : ""}
            </div>
          ` : ""}
        </div>
      `;
    }).join("");

    histEl.querySelectorAll(".round-hist-press-item").forEach(card => {
      bindLongPressToElement(card, () => {
        const idx = Number(card.dataset.roundIdx);
        loadRoundIntoEntryForm(idx);
      });
    });
  }
}

function openNewRoundForm() {
  const pt = getCurrentPatient();
  if (!pt) return;
  uiState.editingRoundIdx = null;
  uiState.roundFormOpen = true;
  const dEl = document.getElementById("roundEntryDateInput");
  const tEl = document.getElementById("roundEntryTimeInput");
  if (dEl) delete dEl.dataset.userEdited;
  if (tEl) delete tEl.dataset.userEdited;
  renderRoundSection(pt);
  if (typeof enhanceAllInputsWithClearAndSuggest === "function") enhanceAllInputsWithClearAndSuggest();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function closeRoundEntryForm() {
  const pt = getCurrentPatient();
  uiState.editingRoundIdx = null;
  uiState.roundFormOpen = false;
  if (pt) renderRoundSection(pt);
}

function saveRoundSymptomInlineDetail(type, idx, rawDetail, notify = false) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const rs = ensureRoundState(pt);
  const arr = type === "new" ? rs.newSymptoms : rs.admissionSymptoms;
  if (!arr || arr[idx] === undefined) return;
  const curStr = String(arr[idx] || "").trim();
  const colonIdx = curStr.indexOf(":");
  const baseName = colonIdx > 0 ? curStr.slice(0, colonIdx).trim() : curStr;
  const cleanDetail = (rawDetail || "").trim();
  const nextCombined = cleanDetail ? `${baseName}: ${cleanDetail}` : baseName;
  if (nextCombined === curStr) {
    if (notify) {
      hideMobileKeyboard(document.activeElement);
      showToast(`Đã lưu đánh giá: ${baseName}`);
    }
    return;
  }
  pushUndoSnapshot();
  arr[idx] = nextCombined;
  saveDb(pt.id);
  if (notify) {
    hideMobileKeyboard(document.activeElement);
    showToast(`Đã lưu đánh giá chi tiết: ${baseName}`);
  }
}

function addRoundSymptomItem(type) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const rs = ensureRoundState(pt);
  const nameInp = document.getElementById(type === "new" ? "rndNewSymInput" : "rndAdmSymInput");
  const detailInp = document.getElementById(type === "new" ? "rndNewSymDetailInput" : "rndAdmSymDetailInput");
  const nameVal = (nameInp?.value || "").trim();
  const detailVal = (detailInp?.value || "").trim();
  if (!nameVal && !detailVal) return;

  const combined = nameVal && detailVal ? `${nameVal}: ${detailVal}` : (nameVal || detailVal);

  pushUndoSnapshot();
  const targetArr = type === "new" ? rs.newSymptoms : rs.admissionSymptoms;
  if (!targetArr.includes(combined)) {
    targetArr.push(combined);
  }
  if (type !== "new" && nameVal && Array.isArray(rs.removedIntakeSymptoms)) {
    const lowerBase = nameVal.toLowerCase();
    rs.removedIntakeSymptoms = rs.removedIntakeSymptoms.filter(x => String(x || "").trim().toLowerCase() !== lowerBase);
  }
  if (nameVal) addCustomSuggestionToRulePack("rnd_symptom", nameVal);
  hideMobileKeyboard(detailInp || nameInp);
  if (nameInp) nameInp.value = "";
  if (detailInp) detailInp.value = "";
  saveDb(pt.id, { syncSharedMeta: Boolean(nameVal) });
  renderRoundSection(pt);
  enhanceAllInputsWithClearAndSuggest();
  showToast("Đã thêm & lưu triệu chứng đi buồng");
}

function removeRoundSymptomItem(type, idx) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const rs = ensureRoundState(pt);
  const arr = type === "new" ? rs.newSymptoms : rs.admissionSymptoms;
  if (!arr || arr[idx] === undefined) return;
  pushUndoSnapshot();
  const removedRaw = String(arr[idx] || "").trim();
  const colonIdx = removedRaw.indexOf(":");
  const baseName = (colonIdx > 0 ? removedRaw.slice(0, colonIdx) : removedRaw).trim().toLowerCase();
  if (type !== "new" && baseName) {
    rs.removedIntakeSymptoms = Array.isArray(rs.removedIntakeSymptoms) ? rs.removedIntakeSymptoms : [];
    if (!rs.removedIntakeSymptoms.includes(baseName)) {
      rs.removedIntakeSymptoms.push(baseName);
    }
  }
  arr.splice(idx, 1);
  saveDb(pt.id);
  renderRoundSection(pt);
  enhanceAllInputsWithClearAndSuggest();
  showToast("Đã xóa triệu chứng");
}

function addRoundSingleDiagnosis() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const inp = document.getElementById("roundSingleDxInput");
  const baseLabel = (inp?.value || "").trim();
  if (!baseLabel) return alert("Vui lòng nhập nội dung chẩn đoán trước khi bấm Thêm.");

  const schema = uiState.activeRoundDxSchema || findMatchingSchemaByLabel(rulePack.diagnosisRules, baseLabel);
  const subDetails = schema ? collectDynamicSchemaSummary(schema, "roundDxField") : "";
  const finalLabel = subDetails ? `${baseLabel} (${subDetails})` : baseLabel;

  pushUndoSnapshot();
  ensureCurrentDiagnoses(pt);
  pt.current_diagnoses.push({
    dxCode: (schema && schema.dxCode) || ("DX_" + Date.now()),
    label: finalLabel,
    description: ""
  });
  inp.value = "";
  uiState.activeRoundDxSchema = null;
  document.getElementById("roundDxDynamicFieldsBox").innerHTML = "";
  hideMobileKeyboard(inp);
  saveDb(pt.id);
  renderRoundSection(pt);
  renderWardList();
  enhanceAllInputsWithClearAndSuggest();
  showToast("Đã thêm & lưu chẩn đoán hiện tại");
}

function removeRoundDiagnosis(idx) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const curDxs = ensureCurrentDiagnoses(pt);
  const dx = curDxs[idx];
  if (!dx) return;
  askConfirm("Gỡ chẩn đoán hiện tại", `Gỡ chẩn đoán "${formatDiagnosisLineText(dx)}"?`, () => {
    pushUndoSnapshot();
    curDxs.splice(idx, 1);
    if (curDxs.length === 0) pt._clearedCurrentDx = true;
    saveDb(pt.id);
    renderRoundSection(pt);
    renderWardList();
    enhanceAllInputsWithClearAndSuggest();
  }, true);
}

function saveWardRound(silent = false) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const rs = ensureRoundState(pt);

  const appVal = (document.getElementById("rndFuncAppetite")?.value || "").trim();
  const stlVal = (document.getElementById("rndFuncStool")?.value || "").trim();
  const uriVal = (document.getElementById("rndFuncUrine")?.value || "").trim();
  const slpVal = (document.getElementById("rndFuncSleep")?.value || "").trim();

  const nextOrganNotes = { ...(rs.organDetails || {}) };
  (rulePack.organSystems || []).forEach(org => {
    const el = document.getElementById(`rndOrganNote_${org.system}`);
    if (el) nextOrganNotes[org.system] = el.value.trim();
  });

  const updates = [];
  (pt.problems || []).forEach((prb, idx) => {
    const tr = document.getElementById(`rndTrend_${idx}`)?.value || prb.trend;
    const nt = document.getElementById(`rndNote_${idx}`)?.value.trim() || "";
    updates.push({ title: prb.title, trend: tr, note: nt });
  });

  const nextLabs = [];
  const detailNext = (document.getElementById("rndNextLabsDetail")?.value || "").trim();
  const singleNext = (document.getElementById("rndNextLabsCustom")?.value || "").trim();
  const customNext = [detailNext, singleNext].filter(Boolean).join("\n");
  if (customNext) nextLabs.push(customNext);

  const handover = document.getElementById("rndHandoverInput").value.trim();
  const dateInpVal = (document.getElementById("roundEntryDateInput")?.value || "").trim();
  const timeInpVal = (document.getElementById("roundEntryTimeInput")?.value || "").trim();
  const dateStr = dateInpVal || getLocalDateStr();
  const timeStr = timeInpVal || getLocalTimeStr();
  const ts = `${dateStr} ${timeStr}`;

  const isEditingExisting = (typeof uiState.editingRoundIdx === "number" && pt.rounds && pt.rounds[uiState.editingRoundIdx]);
  const targetRound = isEditingExisting ? pt.rounds[uiState.editingRoundIdx] : null;
  const dispTs = typeof formatDateTimeDDMMYYYY === "function" ? formatDateTimeDDMMYYYY(ts) : ts;
  const confirmTitle = isEditingExisting ? "Cập nhật phiếu đi buồng" : "Lưu phiếu đi buồng";
  const confirmMsg = isEditingExisting
    ? `Lưu chỉnh sửa cho phiếu đi buồng (${dispTs})?`
    : `Lưu phiếu đi buồng (${dispTs}) và cập nhật diễn tiến lên Tổng quan?`;

  const commitSave = () => {
    pushUndoSnapshot();

    rs.functional = { appetiteText: appVal, stoolText: stlVal, urineText: uriVal, sleepText: slpVal };
    rs.functionalEditedInRound = true;
    rs.organDetails = { ...nextOrganNotes };
    rs.organEditedInRound = true;

    updates.forEach((u, idx) => {
      if (pt.problems[idx]) {
        pt.problems[idx].trend = u.trend;
        if (u.note) pt.problems[idx].note = u.note;
      }
    });

    const pendingDxInp = document.getElementById("roundSingleDxInput");
    const pendingDxLabel = (pendingDxInp?.value || "").trim();
    if (pendingDxLabel) {
      const schema = uiState.activeRoundDxSchema || findMatchingSchemaByLabel(rulePack.diagnosisRules, pendingDxLabel);
      const subDetails = schema ? collectDynamicSchemaSummary(schema, "roundDxField") : "";
      const finalLabel = subDetails ? `${pendingDxLabel} (${subDetails})` : pendingDxLabel;
      ensureCurrentDiagnoses(pt);
      pt.current_diagnoses.push({
        dxCode: (schema && schema.dxCode) || ("DX_" + Date.now()),
        label: finalLabel,
        description: ""
      });
      pt._clearedCurrentDx = false;
      pendingDxInp.value = "";
      uiState.activeRoundDxSchema = null;
      const dynBox = document.getElementById("roundDxDynamicFieldsBox");
      if (dynBox) dynBox.innerHTML = "";
    }

    if (handover) pt.handover_note = handover;

    const roundPayload = {
      id: isEditingExisting ? targetRound.id : ("RND-" + Date.now()),
      timestamp: ts,
      problemUpdates: updates,
      admissionSymptomsSnapshot: [...(rs.admissionSymptoms || [])],
      newSymptomsSnapshot: [...(rs.newSymptoms || [])],
      functionalSnapshot: { ...rs.functional },
      organNotesSnapshot: { ...nextOrganNotes },
      diagnosesSnapshot: JSON.parse(JSON.stringify(ensureCurrentDiagnoses(pt))),
      nextLabs,
      handover
    };

    pt.rounds = pt.rounds || [];
    if (isEditingExisting) {
      pt.rounds[uiState.editingRoundIdx] = roundPayload;
      uiState.editingRoundIdx = null;
    } else {
      pt.rounds.unshift(roundPayload);
    }
    pt.rounds.sort((a, b) => String(b.timestamp || "").localeCompare(String(a.timestamp || "")));
    const dEl = document.getElementById("roundEntryDateInput");
    const tEl = document.getElementById("roundEntryTimeInput");
    if (dEl) delete dEl.dataset.userEdited;
    if (tEl) delete tEl.dataset.userEdited;

    const latestR = pt.rounds[0];
    rs.admissionSymptoms = [...(latestR.admissionSymptomsSnapshot || latestR.symptomsSnapshot || [])];
    rs.newSymptoms = [...(latestR.newSymptomsSnapshot || [])];
    rs.functional = { ...(latestR.functionalSnapshot || rs.functional) };
    rs.organDetails = { ...(latestR.organNotesSnapshot || nextOrganNotes) };

    if (document.getElementById("rndNextLabsCustom")) document.getElementById("rndNextLabsCustom").value = "";
    if (document.getElementById("rndNextLabsDetail")) document.getElementById("rndNextLabsDetail").value = "";
    uiState.roundFormOpen = false;
    uiState.editingRoundIdx = null;
    saveDb(pt.id);
    renderWardList();
    renderRoundSection(pt);
    enhanceAllInputsWithClearAndSuggest();
    if (uiState.activeSection === "overview") renderOverviewSection(pt);
    showToast(silent ? "Đã tự động lưu phiếu đi buồng" : (isEditingExisting ? "Đã cập nhật phiếu đi buồng" : "Đã lưu phiếu đi buồng mới"));
  };

  if (silent) {
    commitSave();
  } else {
    askConfirm(confirmTitle, confirmMsg, commitSave);
  }
}/* ==========================================================================
   15. SECTION 7: KHO GỢI Ý (FULL CRUD FOR ALL SUGGESTION REPOSITORIES)
   ========================================================================== */
function openStandaloneRepositoryModal() {
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>📦 Kho gợi ý lâm sàng &amp; danh mục</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div id="standaloneRepoContainer"></div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  renderRepositoryIntoTarget(document.getElementById("standaloneRepoContainer"));
}

function renderRepositorySection() {
  const container = document.getElementById("repositoryWorkspaceContainer");
  if (!container) return;
  renderRepositoryIntoTarget(container);
}

function renderRepositoryIntoTarget(container) {
  if (!container) return;
  const sub = uiState.repoSubTab || "diagnoses";

  container.innerHTML = `
    <div class="card">
      <div class="card-title">
        <span>📦 Kho gợi ý (Chẩn đoán, Tiền sử, Lý do vào viện, Sinh hoạt, Thuốc, Khám cơ quan, CLS)</span>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="btn-sm" onclick="downloadCurrentRulePack()">⬇ Xuất JSON</button>
          <button type="button" class="btn-sm" onclick="openRuleImportModal()">⬆ Nạp JSON</button>
        </div>
      </div>

      <div class="inline-filter-row">
        <div class="search-box-wrap">
          <input type="text" id="repoSearchInput" class="search-highlight-input" value="${(uiState.repoSearchQuery || "").replace(/"/g, "&quot;")}"
            placeholder="Tìm trong kho..."
            oninput="uiState.repoSearchQuery = this.value; renderRepositoryBodyOnly();" />
        </div>
        <select id="repoCategorySelect" class="filter-select" onchange="switchRepoSubTab(this.value)">
          <option value="diagnoses" ${sub === "diagnoses" ? "selected" : ""}>Chẩn đoán</option>
          <option value="history" ${sub === "history" ? "selected" : ""}>Tiền sử</option>
          <option value="cc" ${sub === "cc" ? "selected" : ""}>Lý do vào viện</option>
          <option value="functional" ${sub === "functional" ? "selected" : ""}>Sinh hoạt</option>
          <option value="drugs" ${sub === "drugs" ? "selected" : ""}>Thuốc &amp; Liều</option>
          <option value="organs" ${sub === "organs" ? "selected" : ""}>Khám cơ quan</option>
          <option value="next_labs" ${sub === "next_labs" ? "selected" : ""}>CLS</option>
          <option value="tools" ${sub === "tools" ? "selected" : ""}>Thang điểm</option>
        </select>
      </div>

      <div id="repoTabBody"></div>
    </div>
  `;

  renderRepositoryBodyOnly(container);
  enhanceAllInputsWithClearAndSuggest(container);
}

function renderRepositoryBodyOnly(container) {
  const root = container || document.getElementById("standaloneRepoContainer") || document.getElementById("repositoryWorkspaceContainer");
  if (!root) return;
  const body = root.querySelector("#repoTabBody");
  if (!body) return;

  const sub = uiState.repoSubTab || "diagnoses";
  const q = (uiState.repoSearchQuery || "").toLowerCase().trim();

  if (sub === "diagnoses") renderRepoDiagnosesTab(body, q);
  else if (sub === "history") renderRepoHistoryTab(body, q);
  else if (sub === "cc") renderRepoCcTab(body, q);
  else if (sub === "functional") renderRepoFunctionalTab(body, q);
  else if (sub === "drugs") renderRepoDrugsTab(body, q);
  else if (sub === "organs") renderRepoOrgansTab(body, q);
  else if (sub === "next_labs") renderRepoNextLabsTab(body, q);
  else if (sub === "tools") renderRepoToolsTab(body, q);

  enhanceAllInputsWithClearAndSuggest(body);
}

function switchRepoSubTab(sub) {
  uiState.repoSubTab = sub;
  const target = document.getElementById("standaloneRepoContainer") || document.getElementById("repositoryWorkspaceContainer");
  if (target) renderRepositoryIntoTarget(target);
}

function rerenderActiveRepo() {
  const target = document.getElementById("standaloneRepoContainer") || document.getElementById("repositoryWorkspaceContainer");
  if (target) renderRepositoryIntoTarget(target);
}

function renderRepoDiagnosesTab(body, q) {
  const list = (rulePack.diagnosisRules || []).filter(d =>
    !q || (d.label || "").toLowerCase().includes(q)
    || (d.suggestedFields || []).some(f => (f.label || "").toLowerCase().includes(q))
  );

  body.innerHTML = `
    <div style="background:var(--surface-2); border:1px solid var(--border); border-radius:10px; padding:10px; margin-bottom:12px;">
      <strong style="display:block; margin-bottom:6px;">+ Thêm chẩn đoán gợi ý mới</strong>
      <div class="grid-2">
        <div>
          <label>Tên chẩn đoán</label>
          <input type="text" id="newRepoDxLabel" placeholder="VD: Suy thận cấp / Đợt cấp hen..." />
        </div>
        <div>
          <label>Các trường gợi ý đi kèm (phân tách bằng dấu phẩy)</label>
          <input type="text" id="newRepoDxFields" placeholder="VD: Thời gian, Mức độ, Nguyên nhân" />
        </div>
      </div>
      <div style="margin-top:8px;">
        <button type="button" class="btn-sm btn-primary" onclick="addRepoDiagnosisItem()">+ Lưu chẩn đoán vào Kho</button>
      </div>
    </div>

    ${list.map((d) => {
      const realIdx = rulePack.diagnosisRules.indexOf(d);
      const fields = Array.isArray(d.suggestedFields) ? d.suggestedFields : [];
      return `
        <div class="repo-item-card" style="cursor:pointer;" title="Chạm để sửa" onclick="openEditRepoSchemaModal('dx', ${realIdx})">
          <div class="prob-top">
            <strong>${d.label}</strong>
            <div style="display:flex; gap:5px;">
              <button type="button" class="btn-xs btn-danger" onclick="event.stopPropagation(); deleteRepoSchemaItem('dx', ${realIdx})">Xóa</button>
            </div>
          </div>
          <div style="margin-top:6px;">
            ${fields.length
              ? fields.map(f => `<span class="repo-field-chip">${f.label}${f.placeholder ? ` (${f.placeholder})` : ""}</span>`).join("")
              : `<span class="muted">Chưa có trường gợi ý phụ</span>`
            }
          </div>
        </div>
      `;
    }).join("")}
  `;
}

function addRepoDiagnosisItem() {
  const label = (document.getElementById("newRepoDxLabel")?.value || "").trim();
  if (!label) return alert("Nhập tên chẩn đoán.");
  const rawFields = (document.getElementById("newRepoDxFields")?.value || "").trim();
  const suggestedFields = rawFields
    ? rawFields.split(",").map((s, i) => ({ key: "f_" + i, label: s.trim(), placeholder: "" })).filter(f => f.label)
    : [];

  pushUndoSnapshot();
  rulePack.diagnosisRules = rulePack.diagnosisRules || [];
  rulePack.diagnosisRules.unshift({
    dxCode: "DX_" + Date.now(),
    label,
    suggestedFields
  });
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  rerenderActiveRepo();
}

function renderRepoHistoryTab(body, q) {
  const list = (rulePack.historyTagSchemas || []).filter(h =>
    !q || (h.label || "").toLowerCase().includes(q)
    || (h.suggestedFields || []).some(f => (f.label || "").toLowerCase().includes(q))
  );

  body.innerHTML = `
    <div style="background:var(--surface-2); border:1px solid var(--border); border-radius:10px; padding:10px; margin-bottom:12px;">
      <strong style="display:block; margin-bottom:6px;">+ Thêm bệnh tiền sử gợi ý mới</strong>
      <div class="grid-2">
        <div>
          <label>Tên bệnh tiền sử</label>
          <input type="text" id="newRepoHistLabel" placeholder="VD: Suy giáp / Loãng xương..." />
        </div>
        <div>
          <label>Các trường gợi ý đi kèm (phân tách bằng dấu phẩy)</label>
          <input type="text" id="newRepoHistFields" placeholder="VD: Thời gian mắc, TSH/FT4, Thuốc duy trì" />
        </div>
      </div>
      <div style="margin-top:8px;">
        <button type="button" class="btn-sm btn-primary" onclick="addRepoHistoryItem()">+ Lưu tiền sử vào Kho</button>
      </div>
    </div>

    ${list.map(h => {
      const realIdx = rulePack.historyTagSchemas.indexOf(h);
      const fields = Array.isArray(h.suggestedFields) ? h.suggestedFields : [];
      return `
        <div class="repo-item-card" style="cursor:pointer;" title="Chạm để sửa" onclick="openEditRepoSchemaModal('hist', ${realIdx})">
          <div class="prob-top">
            <strong>${h.label}</strong>
            <div style="display:flex; gap:5px;">
              <button type="button" class="btn-xs btn-danger" onclick="event.stopPropagation(); deleteRepoSchemaItem('hist', ${realIdx})">Xóa</button>
            </div>
          </div>
          <div style="margin-top:6px;">
            ${fields.length
              ? fields.map(f => `<span class="repo-field-chip">${f.label}${f.placeholder ? ` (${f.placeholder})` : ""}</span>`).join("")
              : `<span class="muted">Chưa có trường gợi ý phụ</span>`
            }
          </div>
        </div>
      `;
    }).join("")}
  `;
}

function addRepoHistoryItem() {
  const label = (document.getElementById("newRepoHistLabel")?.value || "").trim();
  if (!label) return alert("Nhập tên bệnh tiền sử.");
  const rawFields = (document.getElementById("newRepoHistFields")?.value || "").trim();
  const fallbackFields = (typeof DEFAULT_HISTORY_FIELDS !== "undefined")
    ? JSON.parse(JSON.stringify(DEFAULT_HISTORY_FIELDS))
    : [{ key: "duration", label: "Thời gian", placeholder: "VD: 5 năm" }, { key: "prior_treatment", label: "Điều trị đã làm", placeholder: "VD: Thuốc duy trì, phẫu thuật..." }];
  const suggestedFields = rawFields
    ? rawFields.split(",").map((s, i) => ({ key: "hf_" + i, label: s.trim(), placeholder: "" })).filter(f => f.label)
    : fallbackFields;

  pushUndoSnapshot();
  rulePack.historyTagSchemas = rulePack.historyTagSchemas || [];
  rulePack.historyTagSchemas.unshift({
    tagId: "HIST_" + Date.now(),
    label,
    suggestedFields
  });
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  rerenderActiveRepo();
}

function openEditRepoSchemaModal(kind, idx) {
  const arr = kind === "dx" ? rulePack.diagnosisRules : rulePack.historyTagSchemas;
  const item = arr[idx];
  if (!item) return;
  const fieldsText = (item.suggestedFields || []).map(f => f.label).join(", ");

  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Sửa mục gợi ý (${kind === "dx" ? "Chẩn đoán" : "Tiền sử"})</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <label>Tên hiển thị</label>
    <input type="text" id="edtRepoSchemaLabel" value="${(item.label || "").replace(/"/g, "&quot;")}" />
    <label style="margin-top:8px;">Các trường thông số gợi ý (phân tách bằng dấu phẩy)</label>
    <input type="text" id="edtRepoSchemaFields" value="${fieldsText.replace(/"/g, "&quot;")}" />
    <div style="margin-top:12px;">
      <button type="button" class="btn-primary" style="width:100%;" onclick="saveEditedRepoSchema('${kind}', ${idx})">Lưu thay đổi</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveEditedRepoSchema(kind, idx) {
  const arr = kind === "dx" ? rulePack.diagnosisRules : rulePack.historyTagSchemas;
  const item = arr[idx];
  const label = (document.getElementById("edtRepoSchemaLabel")?.value || "").trim();
  if (!item || !label) return;
  const rawFields = (document.getElementById("edtRepoSchemaFields")?.value || "").trim();
  const prevMap = new Map((item.suggestedFields || []).map(f => [f.label.toLowerCase(), f]));
  const suggestedFields = rawFields
    ? rawFields.split(",").map((s, i) => {
        const lbl = s.trim();
        const prev = prevMap.get(lbl.toLowerCase());
        return prev || { key: "f_" + i, label: lbl, placeholder: "" };
      }).filter(f => f.label)
    : [];

  pushUndoSnapshot();
  item.label = label;
  item.suggestedFields = suggestedFields;
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  closeModal();
  rerenderActiveRepo();
}

function deleteRepoSchemaItem(kind, idx) {
  const arr = kind === "dx" ? rulePack.diagnosisRules : rulePack.historyTagSchemas;
  const item = arr[idx];
  if (!item) return;
  askConfirm("Xóa khỏi Kho gợi ý", `Xóa "${item.label}" khỏi Kho gợi ý?`, () => {
    pushUndoSnapshot();
    arr.splice(idx, 1);
    saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
    rerenderActiveRepo();
  }, true);
}

const DEFAULT_ATTR_SUGGESTIONS = {
  attr_loc: ["Sau xương ức", "Ngực trái", "Thượng vị", "Hạ sườn phải", "Hố chậu phải", "Quanh rốn / Lan tỏa", "Toàn thân"],
  attr_rad: ["Không lan", "Lan vai trái và mặt trong cánh tay trái", "Lan lên cổ, hàm dưới", "Lan xuyên ra sau lưng", "Lan xuống hạ vị / bẹn"],
  attr_char: ["Đau âm ỉ liên tục", "Đau quặn từng cơn", "Đau tức nặng / đè ép", "Khó thở khi gắng sức nhẹ", "Khó thở phải ngồi / kê cao gối", "Mức độ vừa", "Mức độ nhiều / dữ dội"],
  attr_onset: ["Khởi phát đột ngột khi nghỉ ngơi", "Khởi phát đột ngột sau gắng sức", "Khởi phát từ từ, tăng dần", "Sau bữa ăn thịnh soạn / uống rượu"],
  attr_dur: ["Cách nhập viện vài giờ", "Cách nhập viện 1–2 ngày", "Cách nhập viện 3–5 ngày", "Kéo dài > 1 tuần, nặng hơn về đêm", "Liên tục không giảm"],
  attr_agg: ["Tăng khi nằm đầu thấp, đỡ khi ngồi dậy", "Tăng khi gắng sức / đi lại, đỡ khi nghỉ", "Tăng sau ăn, không giảm khi tự uống thuốc", "Không có tư thế giảm đau rõ"],
  attr_assoc: ["Phù mềm 2 chi dưới, tiểu ít", "Sốt, ớn lạnh, ho khạc đàm", "Vã mồ hôi, hồi hộp đánh trống ngực", "Buồn nôn, nôn ói, chán ăn", "Chóng mặt, mệt lả"]
};

const CC_ATTRIBUTE_REPO_GROUPS = [
  { key: "attr_loc", label: "1. Vị trí" },
  { key: "attr_rad", label: "2. Hướng lan" },
  { key: "attr_char", label: "3. Tính chất & Mức độ" },
  { key: "attr_onset", label: "4. Hoàn cảnh khởi phát" },
  { key: "attr_dur", label: "5. Thời gian & Tần suất" },
  { key: "attr_agg", label: "6. Yếu tố tăng / giảm" },
  { key: "attr_assoc", label: "7. Triệu chứng kèm theo" }
];

function ensureAttrSuggestionsInit() {
  rulePack.customSuggestions = rulePack.customSuggestions || {};
  Object.keys(DEFAULT_ATTR_SUGGESTIONS).forEach(k => {
    if (!Array.isArray(rulePack.customSuggestions[k]) || rulePack.customSuggestions[k].length === 0) {
      rulePack.customSuggestions[k] = [...DEFAULT_ATTR_SUGGESTIONS[k]];
    } else {
      const existingLower = new Set(rulePack.customSuggestions[k].map(x => String(x).toLowerCase()));
      DEFAULT_ATTR_SUGGESTIONS[k].forEach(defItem => {
        if (!existingLower.has(defItem.toLowerCase())) {
          rulePack.customSuggestions[k].push(defItem);
        }
      });
    }
  });
}

function renderRepoCcTab(body, q) {
  ensureAttrSuggestionsInit();
  const list = (rulePack.chiefComplaints || []).filter(c => !q || (c.label || "").toLowerCase().includes(q));

  const ccSectionHtml = `
    <div class="repo-item-card" style="margin-bottom:14px;">
      <div class="prob-top" style="margin-bottom:8px; gap:6px; flex-wrap:wrap;">
        <strong style="color:#0b2545;">Lý do vào viện thường gặp (${rulePack.chiefComplaints.length})</strong>
        <div style="display:flex; gap:5px; flex:1; min-width:220px; justify-content:flex-end;">
          <input type="text" id="newRepoCcLabel" placeholder="Thêm lý do vào viện gợi ý mới..." style="min-height:32px; font-size:13px;"
            onkeydown="if(event.key==='Enter'){event.preventDefault(); addRepoCcItem();}" />
          <button type="button" class="btn-xs btn-primary" onclick="addRepoCcItem()">+ Thêm</button>
        </div>
      </div>
      ${list.length === 0
        ? `<div class="muted" style="padding:4px 0;">Chưa có lý do vào viện phù hợp.</div>`
        : list.map(c => {
            const realIdx = rulePack.chiefComplaints.indexOf(c);
            return `
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:6px 4px; border-top:1px dashed #e2e8f0; font-size:13.5px; cursor:pointer;" title="Chạm để sửa" onclick="editSimpleRepoString('cc', ${realIdx})">
                <span style="flex:1;">• ${c.label}</span>
                <div style="display:flex; gap:4px; flex-shrink:0;">
                  <button type="button" class="btn-xs btn-danger" onclick="event.stopPropagation(); deleteSimpleRepoString('cc', ${realIdx})">×</button>
                </div>
              </div>
            `;
          }).join("")
      }
    </div>
  `;

  const attrSectionsHtml = CC_ATTRIBUTE_REPO_GROUPS.map(grp => {
    const arr = Array.isArray(rulePack.customSuggestions[grp.key]) ? rulePack.customSuggestions[grp.key] : [];
    const filtered = arr.filter(item => !q || item.toLowerCase().includes(q) || grp.label.toLowerCase().includes(q));
    return `
      <div class="repo-item-card">
        <div class="prob-top" style="margin-bottom:6px; gap:6px; flex-wrap:wrap;">
          <strong style="color:#0b2545;">Thuộc tính: ${grp.label} (${arr.length})</strong>
          <div style="display:flex; gap:5px; flex:1; min-width:220px; justify-content:flex-end;">
            <input type="text" id="newAttrSug_${grp.key}" placeholder="Thêm gợi ý ${grp.label.toLowerCase()}..." style="min-height:32px; font-size:13px;"
              onkeydown="if(event.key==='Enter'){event.preventDefault(); addRepoAttrItem('${grp.key}');}" />
            <button type="button" class="btn-xs btn-primary" onclick="addRepoAttrItem('${grp.key}')">+ Thêm</button>
          </div>
        </div>
        ${filtered.length === 0
          ? `<div class="muted" style="padding:4px 0;">Chưa có gợi ý nào.</div>`
          : filtered.map(val => {
              const realIdx = arr.indexOf(val);
              return `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:6px 4px; border-top:1px dashed #e2e8f0; font-size:13.5px; cursor:pointer;" title="Chạm để sửa" onclick="editRepoAttrItem('${grp.key}', ${realIdx})">
                  <span style="flex:1;">• ${val}</span>
                  <div style="display:flex; gap:4px; flex-shrink:0;">
                    <button type="button" class="btn-xs btn-danger" onclick="event.stopPropagation(); deleteRepoAttrItem('${grp.key}', ${realIdx})">×</button>
                  </div>
                </div>
              `;
            }).join("")
        }
      </div>
    `;
  }).join("");

  body.innerHTML = ccSectionHtml + attrSectionsHtml;
}

function addRepoAttrItem(attrKey) {
  const inp = document.getElementById(`newAttrSug_${attrKey}`);
  const val = (inp?.value || "").trim();
  if (!val) return;
  pushUndoSnapshot();
  addCustomSuggestionToRulePack(attrKey, val);
  hideMobileKeyboard(inp);
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  rerenderActiveRepo();
  showToast("Đã thêm gợi ý thuộc tính vào Kho");
}

function editRepoAttrItem(attrKey, idx) {
  const arr = rulePack.customSuggestions?.[attrKey] || [];
  const cur = arr[idx];
  if (cur === undefined) return;
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Sửa gợi ý thuộc tính triệu chứng</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <label>Nội dung gợi ý</label>
    <input type="text" id="edtRepoAttrVal" value="${cur.replace(/"/g, "&quot;")}"
      onkeydown="if(event.key==='Enter'){event.preventDefault(); saveEditedRepoAttrItem('${attrKey}', ${idx});}" />
    <div style="margin-top:12px;">
      <button type="button" class="btn-primary" style="width:100%;" onclick="saveEditedRepoAttrItem('${attrKey}', ${idx})">Lưu thay đổi</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveEditedRepoAttrItem(attrKey, idx) {
  const arr = rulePack.customSuggestions?.[attrKey] || [];
  const next = (document.getElementById("edtRepoAttrVal")?.value || "").trim();
  if (!next || arr[idx] === undefined) return;
  pushUndoSnapshot();
  arr[idx] = next;
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  closeModal();
  rerenderActiveRepo();
  showToast("Đã cập nhật gợi ý thuộc tính");
}

function deleteRepoAttrItem(attrKey, idx) {
  const arr = rulePack.customSuggestions?.[attrKey] || [];
  const cur = arr[idx];
  if (cur === undefined) return;
  askConfirm("Xóa gợi ý thuộc tính", `Xóa gợi ý "${cur}" khỏi Kho?`, () => {
    pushUndoSnapshot();
    arr.splice(idx, 1);
    saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
    rerenderActiveRepo();
    showToast("Đã xóa gợi ý thuộc tính");
  }, true);
}

function addRepoCcItem() {
  const lbl = (document.getElementById("newRepoCcLabel")?.value || "").trim();
  if (!lbl) return;
  pushUndoSnapshot();
  rulePack.chiefComplaints = rulePack.chiefComplaints || [];
  rulePack.chiefComplaints.unshift({ code: "CC_" + Date.now(), label: lbl });
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  rerenderActiveRepo();
}

const FUNCTIONAL_REPO_GROUPS = [
  { key: "func_appetite", label: "Ăn uống & Nuốt" },
  { key: "func_stool", label: "Đại tiện & Trung tiện" },
  { key: "func_urine", label: "Tiểu tiện" },
  { key: "func_sleep", label: "Giấc ngủ & Vận động" }
];

function renderRepoFunctionalTab(body, q) {
  ensureFunctionalSuggestionsInit();
  body.innerHTML = FUNCTIONAL_REPO_GROUPS.map((grp) => {
    const arr = rulePack.customSuggestions[grp.key] || [];
    const filtered = arr.filter(item => !q || item.toLowerCase().includes(q) || grp.label.toLowerCase().includes(q));
    return `
      <div class="repo-item-card">
        <div class="prob-top" style="margin-bottom:6px; gap:6px; flex-wrap:wrap;">
          <strong style="color:#0b2545;">${grp.label} (${arr.length})</strong>
          <div style="display:flex; gap:5px; flex:1; min-width:220px; justify-content:flex-end;">
            <input type="text" id="newFuncSug_${grp.key}" placeholder="Thêm gợi ý ${grp.label.toLowerCase()}..." style="min-height:32px; font-size:13px;"
              onkeydown="if(event.key==='Enter'){event.preventDefault(); addRepoFunctionalItem('${grp.key}');}" />
            <button type="button" class="btn-xs btn-primary" onclick="addRepoFunctionalItem('${grp.key}')">+ Thêm</button>
          </div>
        </div>
        ${filtered.length === 0
          ? `<div class="muted" style="padding:4px 0;">Chưa có gợi ý phù hợp.</div>`
          : filtered.map(val => {
              const realIdx = arr.indexOf(val);
              return `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:6px 4px; border-top:1px dashed #e2e8f0; font-size:13.5px; cursor:pointer;" title="Chạm để sửa" onclick="editRepoFunctionalItem('${grp.key}', ${realIdx})">
                  <span style="flex:1;">• ${val}</span>
                  <div style="display:flex; gap:4px; flex-shrink:0;">
                    <button type="button" class="btn-xs btn-danger" onclick="event.stopPropagation(); deleteRepoFunctionalItem('${grp.key}', ${realIdx})">×</button>
                  </div>
                </div>
              `;
            }).join("")
        }
      </div>
    `;
  }).join("");
}

function addRepoFunctionalItem(funcKey) {
  const inp = document.getElementById(`newFuncSug_${funcKey}`);
  const val = (inp?.value || "").trim();
  if (!val) return;
  pushUndoSnapshot();
  addCustomSuggestionToRulePack(funcKey, val);
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  rerenderActiveRepo();
  showToast("Đã thêm gợi ý Sinh hoạt vào Kho");
}

function editRepoFunctionalItem(funcKey, idx) {
  ensureFunctionalSuggestionsInit();
  const arr = rulePack.customSuggestions[funcKey] || [];
  const cur = arr[idx];
  if (cur === undefined) return;
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Sửa gợi ý Sinh hoạt</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <label>Nội dung gợi ý</label>
    <input type="text" id="edtRepoFuncVal" value="${cur.replace(/"/g, "&quot;")}"
      onkeydown="if(event.key==='Enter'){event.preventDefault(); saveEditedRepoFunctionalItem('${funcKey}', ${idx});}" />
    <div style="margin-top:12px;">
      <button type="button" class="btn-primary" style="width:100%;" onclick="saveEditedRepoFunctionalItem('${funcKey}', ${idx})">Lưu thay đổi</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveEditedRepoFunctionalItem(funcKey, idx) {
  const arr = rulePack.customSuggestions[funcKey] || [];
  const next = (document.getElementById("edtRepoFuncVal")?.value || "").trim();
  if (!next || arr[idx] === undefined) return;
  pushUndoSnapshot();
  arr[idx] = next;
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  closeModal();
  rerenderActiveRepo();
  showToast("Đã cập nhật gợi ý Sinh hoạt");
}

function deleteRepoFunctionalItem(funcKey, idx) {
  const arr = rulePack.customSuggestions[funcKey] || [];
  const cur = arr[idx];
  if (cur === undefined) return;
  askConfirm("Xóa gợi ý Sinh hoạt", `Xóa gợi ý "${cur}" khỏi Kho?`, () => {
    pushUndoSnapshot();
    arr.splice(idx, 1);
    saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
    rerenderActiveRepo();
    showToast("Đã xóa gợi ý Sinh hoạt");
  }, true);
}

const BULK_INTERNAL_MED_DRUGS_PRESET = [
  // Tim mạch - Huyết áp - Suy tim
  { name: "Bisoprolol 2.5mg", dose: "1 viên/ngày (sáng)", group: "Tim mạch" },
  { name: "Bisoprolol 5mg", dose: "1 viên/ngày (sáng)", group: "Tim mạch" },
  { name: "Carvedilol 6.25mg", dose: "1 viên x 2 lần/ngày (sáng - chiều)", group: "Tim mạch" },
  { name: "Metoprolol succinat 50mg", dose: "1 viên/ngày (sáng)", group: "Tim mạch" },
  { name: "Perindopril 5mg", dose: "1 viên/ngày (sáng)", group: "Tim mạch" },
  { name: "Enalapril 5mg", dose: "1 viên x 2 lần/ngày (sáng - chiều)", group: "Tim mạch" },
  { name: "Losartan 50mg", dose: "1 viên/ngày (sáng)", group: "Tim mạch" },
  { name: "Telmisartan 40mg", dose: "1 viên/ngày (sáng)", group: "Tim mạch" },
  { name: "Valsartan 80mg", dose: "1 viên/ngày (sáng)", group: "Tim mạch" },
  { name: "Sacubitril/Valsartan 50mg", dose: "1 viên x 2 lần/ngày (sáng - chiều)", group: "Tim mạch" },
  { name: "Amlodipin 5mg", dose: "1 viên/ngày (sáng)", group: "Tim mạch" },
  { name: "Spironolacton 25mg", dose: "1 viên/ngày (sáng)", group: "Tim mạch" },
  { name: "Furosemide 40mg", dose: "1 viên/ngày (8h sáng)", group: "Tim mạch" },
  { name: "Furosemide 20mg/2ml", dose: "1 ống x 2 lần/ngày (TMC)", group: "Tim mạch" },
  // Rối loạn lipid - Chống huyết khối
  { name: "Atorvastatin 20mg", dose: "1 viên/ngày (tối)", group: "Lipid & Huyết khối" },
  { name: "Rosuvastatin 10mg", dose: "1 viên/ngày (tối)", group: "Lipid & Huyết khối" },
  { name: "Rosuvastatin 20mg", dose: "1 viên/ngày (tối)", group: "Lipid & Huyết khối" },
  { name: "Aspirin 81mg", dose: "1 viên/ngày (sau ăn sáng)", group: "Lipid & Huyết khối" },
  { name: "Clopidogrel 75mg", dose: "1 viên/ngày (sáng)", group: "Lipid & Huyết khối" },
  { name: "Ticagrelor 90mg", dose: "1 viên x 2 lần/ngày (sáng - chiều)", group: "Lipid & Huyết khối" },
  { name: "Rivaroxaban 15mg", dose: "1 viên/ngày (cùng bữa ăn chiều)", group: "Lipid & Huyết khối" },
  { name: "Rivaroxaban 20mg", dose: "1 viên/ngày (cùng bữa ăn chiều)", group: "Lipid & Huyết khối" },
  { name: "Apixaban 5mg", dose: "1 viên x 2 lần/ngày (sáng - chiều)", group: "Lipid & Huyết khối" },
  { name: "Dabigatran 110mg", dose: "1 viên x 2 lần/ngày (sáng - chiều)", group: "Lipid & Huyết khối" },
  { name: "Enoxaparin 40mg/0.4ml", dose: "1 bơm tiêm/ngày (TDD bụng)", group: "Lipid & Huyết khối" },
  { name: "Acenocoumarol 4mg", dose: "1/4 - 1/2 viên/ngày (tối, chỉnh theo INR)", group: "Lipid & Huyết khối" },
  // Đái tháo đường - Gút
  { name: "Metformin 850mg", dose: "1 viên x 2 lần/ngày (sau ăn sáng - chiều)", group: "Nội tiết & Chuyển hóa" },
  { name: "Metformin 1000mg", dose: "1 viên/ngày (sau ăn tối)", group: "Nội tiết & Chuyển hóa" },
  { name: "Empagliflozin 10mg", dose: "1 viên/ngày (sáng)", group: "Nội tiết & Chuyển hóa" },
  { name: "Dapagliflozin 10mg", dose: "1 viên/ngày (sáng)", group: "Nội tiết & Chuyển hóa" },
  { name: "Sitagliptin 100mg", dose: "1 viên/ngày (sáng)", group: "Nội tiết & Chuyển hóa" },
  { name: "Linagliptin 5mg", dose: "1 viên/ngày (sáng)", group: "Nội tiết & Chuyển hóa" },
  { name: "Gliclazid MR 30mg", dose: "1 viên/ngày (trước ăn sáng)", group: "Nội tiết & Chuyển hóa" },
  { name: "Glimepirid 2mg", dose: "1 viên/ngày (trước ăn sáng)", group: "Nội tiết & Chuyển hóa" },
  { name: "Insulin glargine 100UI/ml", dose: "10 - 16 UI/ngày (TDD 21h)", group: "Nội tiết & Chuyển hóa" },
  { name: "Allopurinol 300mg", dose: "1 viên/ngày (sau ăn)", group: "Nội tiết & Chuyển hóa" },
  // Kháng sinh (bao gồm kháng sinh cần hội chẩn theo BHYT)
  { name: "Ceftriaxone 1g", dose: "1 lọ x 2 lần/ngày pha NaCl 0.9% 100ml TTM", group: "Kháng sinh" },
  { name: "Cefoperazone/Sulbactam 1g/1g", dose: "1 lọ x 2 lần/ngày pha NaCl 0.9% 100ml TTM", group: "Kháng sinh" },
  { name: "Amoxicillin/Clavulanat 1g", dose: "1 viên x 2 lần/ngày (sáng - chiều)", group: "Kháng sinh" },
  { name: "Levofloxacin 500mg", dose: "1 chai/ngày TTM XXX giọt/phút", group: "Kháng sinh" },
  { name: "Azithromycin 500mg", dose: "1 viên/ngày (trước ăn 1h)", group: "Kháng sinh" },
  { name: "Clarithromycin 500mg", dose: "1 viên x 2 lần/ngày (sáng - chiều)", group: "Kháng sinh" },
  { name: "Meropenem 1g", dose: "1 lọ x 3 lần/ngày pha NaCl 0.9% 100ml TTM (Hội chẩn)", group: "Kháng sinh" },
  { name: "Imipenem/Cilastatin 500mg", dose: "1 lọ x 3 lần/ngày pha NaCl 0.9% 100ml TTM (Hội chẩn)", group: "Kháng sinh" },
  { name: "Vancomycin 1g", dose: "1 lọ x 2 lần/ngày pha NaCl 0.9% 200ml TTM chậm (Hội chẩn)", group: "Kháng sinh" },
  { name: "Linezolid 600mg", dose: "1 túi x 2 lần/ngày TTM (Hội chẩn)", group: "Kháng sinh" },
  // Tiêu hóa - Hô hấp - Giảm đau - Khác
  { name: "Omeprazol 20mg", dose: "1 viên/ngày (trước ăn sáng 30p)", group: "Tiêu hóa - Hô hấp - Khác" },
  { name: "Esomeprazol 40mg", dose: "1 lọ/ngày (TMC)", group: "Tiêu hóa - Hô hấp - Khác" },
  { name: "Pantoprazol 40mg", dose: "1 viên/ngày (trước ăn sáng 30p)", group: "Tiêu hóa - Hô hấp - Khác" },
  { name: "Methylprednisolone 16mg", dose: "1 viên/ngày (8h sáng sau ăn)", group: "Tiêu hóa - Hô hấp - Khác" },
  { name: "Methylprednisolone 40mg", dose: "1 lọ/ngày (8h sáng TMC)", group: "Tiêu hóa - Hô hấp - Khác" },
  { name: "Meloxicam 7.5mg", dose: "1 viên/ngày (sau ăn)", group: "Tiêu hóa - Hô hấp - Khác" },
  { name: "Celecoxib 200mg", dose: "1 viên/ngày (sau ăn)", group: "Tiêu hóa - Hô hấp - Khác" },
  { name: "Paracetamol 500mg", dose: "1 viên khi sốt >= 38.5°C hoặc đau", group: "Tiêu hóa - Hô hấp - Khác" },
  { name: "Salbutamol 5mg/2.5ml", dose: "1 tép khí dung x 3 lần/ngày", group: "Tiêu hóa - Hô hấp - Khác" },
  { name: "Kalium clorid 600mg", dose: "1 viên x 2 lần/ngày (sau ăn)", group: "Tiêu hóa - Hô hấp - Khác" },
  { name: "Albumin 20% 100ml", dose: "1 chai/ngày TTM XX giọt/phút (Hội chẩn)", group: "Tiêu hóa - Hô hấp - Khác" }
];

function classifyRepoDrugGroup(drugName) {
  const raw = String(drugName || "").trim();
  const low = raw.toLowerCase();
  const norm = low.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const tag = (rulePack.drugAuditTags && rulePack.drugAuditTags[low]) ? String(rulePack.drugAuditTags[low]).toLowerCase() : "";

  if (
    /(^|\s)(bb|acei_arb|mra)(\s|$)/.test(tag) ||
    /(bisoprolol|concor|carvedilol|metoprolol|betaloc|nebivolol|atenolol|propranolol|sotalol|perindopril|coversyl|coveram|enalapril|lisinopril|ramipril|captopril|losartan|telmisartan|micardis|valsartan|diovan|exforge|twynsta|irbesartan|candesartan|olmesartan|azilsartan|sacubitril|entresto|amlodipin|nifedipin|lercanidipin|zanidip|felodipin|plendil|diltiazem|verapamil|methyldopa|dopegyt|doxazosin|spironolacton|aldactone|furosemid|lasix|torasemid|indapamid|hydrochlorothiazid|acetazolamid|mannitol|digoxin|amiodaron|ivabradin|isosorbid|nitroglycerin|glyceril trinitrat|trimetazidin|nicardipin|noradrenalin|adrenalin|dobutamin|dopamin|atropin|lidocain)/.test(norm)
  ) return "Tim mạch - Huyết áp - Suy tim";

  if (
    /(^|\s)(statin|antiplatelet|doac|anticoagulant)(\s|$)/.test(tag) ||
    /(atorvastatin|rosuvastatin|simvastatin|pravastatin|pitavastatin|livalo|lipitor|crestor|ezetimib|fenofibrat|lipanthyl|aspirin|clopidogrel|plavix|ticagrelor|brilinta|prasugrel|cilostazol|pletaal|rivaroxaban|xarelto|apixaban|eliquis|dabigatran|pradaxa|enoxaparin|lovenox|acenocoumarol|sintrom|warfarin|heparin|fondaparinux|arixtra|tranexamic|vitamin k1|etamsylat)/.test(norm)
  ) return "Lipid - Huyết khối - Cầm máu";

  if (
    /(^|\s)(metformin|sglt2i|dpp4i|dm_other|allopurinol)(\s|$)/.test(tag) ||
    /(metformin|glucophage|panfor|empagliflozin|jardiance|dapagliflozin|forxiga|xigduo|sitagliptin|januvia|janumet|vildagliptin|galvus|linagliptin|trajenta|saxagliptin|gliclazid|diamicron|glimepirid|amaryl|pioglitazon|acarbose|glucobay|insulin|lantus|novorapid|mixtard|levemir|tresiba|actrapid|insulatard|levothyrox|thiamazol|thyrozol|propylthiouracil|\bptu\b|allopurinol|zyloric|febuxostat|colchicin|alendronat|calcitriol|calci d3)/.test(norm)
  ) return "Đái tháo đường - Nội tiết - Gút";

  if (
    /(^|\s)hoi_chan_bhyt(\s|$)/.test(tag) && !/albumin/.test(norm) ||
    /(ampicillin|unasyn|ceftriaxon|cefotaxim|cefoperazon|ceftazidim|cefuroxim|zinnat|cefazolin|cefalexin|cefaclor|cefixim|cefpodoxim|cefepim|amoxicillin|augmentin|piperacillin|amikacin|gentamicin|levofloxacin|tavanic|moxifloxacin|avelox|ciprofloxacin|ofloxacin|azithromycin|clarithromycin|doxycyclin|clindamycin|metronidazol|meropenem|imipenem|ertapenem|doripenem|vancomycin|teicoplanin|linezolid|colistin|tigecyclin|sulfamethoxazol|biseptol|fosfomycin|rifaximin|fluconazol|itraconazol|voriconazol|caspofungin|micafungin|acyclovir|oseltamivir|tenofovir|entecavir)/.test(norm)
  ) return "Kháng sinh - Kháng nấm - Virus";

  if (
    /(^|\s)(ppi|ppi_eso_ome)(\s|$)/.test(tag) ||
    /(omeprazol|esomeprazol|nexium|pantoprazol|controloc|rabeprazol|pariet|lansoprazol|dexlansoprazol|famotidin|sucralfat|gaviscon|rebamipid|domperidon|metoclopramid|ondansetron|scopolamin|buscopan|drotaverin|no-spa|trimebutin|loperamid|diosmectit|smecta|oresol|macrogol|forlax|bisacodyl|lactulose|ornithin|ursodeoxycholic|silymarin|octreotid)/.test(norm)
  ) return "Tiêu hóa - Gan mật";

  if (
    /(salbutamol|ipratropium|berodual|budesonid|pulmicort|formoterol|fluticason|seretide|symbicort|tiotropium|spiriva|montelukast|singulair|acetylcystein|bromhexin|ambroxol|carbocistein|terpin|fexofenadin|cetirizin|loratadin|desloratadin|clorpheniramin|diphenhydramin|promethazin)/.test(norm)
  ) return "Hô hấp - Khí dung - Dị ứng";

  if (
    /(^|\s)(nsaid|steroid)(\s|$)/.test(tag) ||
    /(meloxicam|mobic|celecoxib|celebrex|etoricoxib|arcoxia|diclofenac|ibuprofen|piroxicam|ketorolac|naproxen|paracetamol|ultracet|tramadol|morphin|nefopam|methylprednisolon|medrol|prednisolon|prednison|dexamethason|hydrocortison|eperison|tolperison|diacerein|glucosamin|methotrexat)/.test(norm)
  ) return "Giảm đau - Xương khớp - Corticoid";

  if (
    /(piracetam|citicolin|cerebrolysin|betahistin|cinnarizin|flunarizin|gabapentin|pregabalin|lyrica|carbamazepin|levetiracetam|valproat|depakine|diazepam|seduxen|clonazepam|alprazolam|haloperidol|olanzapin|quetiapin|amitriptylin|sertralin)/.test(norm)
  ) return "Thần kinh - Tâm thần";

  if (
    /(^|\s)k_supp(\s|$)/.test(tag) ||
    /(kalium|kali|kaleorid|kcl|nacl|ringer|glucose|bicarbonat|calci clorid|magie sulfat|albumin|aminoleban|lipofundin|sat \(iii\)|sat sucrose|venofer|acid folic|vitamin b12|vitamin 3b|erythropoietin)/.test(norm)
  ) return "Dịch truyền - Điện giải - Huyết học";

  if (/(tamsulosin|alfuzosin|finasterid)/.test(norm)) {
    return "Tiết niệu - Khác";
  }

  return "Thuốc khác";
}

function toggleRepoDrugGroup(groupName) {
  uiState.openRepoDrugGroups = uiState.openRepoDrugGroups || {};
  uiState.openRepoDrugGroups[groupName] = !uiState.openRepoDrugGroups[groupName];
  renderRepositoryBodyOnly();
}

function toggleRepoDoseHistorySection() {
  uiState.openRepoDoseHistory = !uiState.openRepoDoseHistory;
  renderRepositoryBodyOnly();
}

function renderRepoDrugsTab(body, q) {
  const customDrugs = (rulePack.customDrugCatalog || [])
    .map(d => typeof d === "string" ? d : (d.name || d.drugName || ""))
    .filter(Boolean);
  const hiddenSet = new Set((rulePack.hiddenBaseDrugs || []).map(x => String(x).toLowerCase()));
  const visibleBase = BASE_DRUG_SUGGESTIONS.filter(d => !hiddenSet.has(String(d).toLowerCase()));
  const allDrugs = Array.from(new Set([...customDrugs, ...visibleBase]));
  const filteredDrugs = allDrugs.filter(d => !q || d.toLowerCase().includes(q) || classifyRepoDrugGroup(d).toLowerCase().includes(q));
  const doseKeys = Object.keys(doseHistoryMap || {}).filter(k => k !== "__all__" && (!q || k.toLowerCase().includes(q)));

  const groupOrder = [
    "Tim mạch - Huyết áp - Suy tim",
    "Lipid - Huyết khối - Cầm máu",
    "Đái tháo đường - Nội tiết - Gút",
    "Kháng sinh - Kháng nấm - Virus",
    "Tiêu hóa - Gan mật",
    "Hô hấp - Khí dung - Dị ứng",
    "Giảm đau - Xương khớp - Corticoid",
    "Thần kinh - Tâm thần",
    "Dịch truyền - Điện giải - Huyết học",
    "Tiết niệu - Khác",
    "Thuốc khác"
  ];
  const grouped = new Map();
  groupOrder.forEach(g => grouped.set(g, []));
  filteredDrugs.forEach(d => {
    const g = classifyRepoDrugGroup(d);
    if (!grouped.has(g)) grouped.set(g, []);
    grouped.get(g).push(d);
  });

  const openMap = uiState.openRepoDrugGroups || {};
  const isSearching = !!q;
  const openDose = isSearching || !!uiState.openRepoDoseHistory;

  const groupHtml = Array.from(grouped.entries())
    .filter(([, list]) => list.length > 0)
    .map(([gName, list]) => {
      const isOpen = isSearching || !!openMap[gName];
      const safeGroupAttr = escapeHtmlBasic(gName);
      return `
        <div class="repo-item-card" style="padding:8px 10px; margin-bottom:8px;">
          <div data-drug-group="${safeGroupAttr}" onclick="toggleRepoDrugGroup(this.dataset.drugGroup)"
            style="display:flex; justify-content:space-between; align-items:center; cursor:pointer; user-select:none;">
            <strong style="color:#0b2545; font-size:13.5px;">${isOpen ? "▾" : "▸"} ${escapeHtmlBasic(gName)}</strong>
            <span class="badge">${list.length} thuốc</span>
          </div>
          ${isOpen ? `
            <div class="tag-pool" style="margin-top:8px; padding-top:8px; border-top:1px dashed #e2e8f0;">
              ${list.map(d => {
                const safeDrug = escapeHtmlBasic(d);
                const hasTag = rulePack.drugAuditTags && rulePack.drugAuditTags[d.trim().toLowerCase()];
                return `
                  <span class="repo-field-chip" style="padding:6px 10px; font-size:13px; cursor:pointer;" data-drug-name="${safeDrug}" title="Chạm để sửa tên hoặc nhóm duyệt đơn" onclick="openEditRepoDrugModal(this.dataset.drugName)">
                    <span>${safeDrug}${hasTag ? ` <span style="opacity:.65; font-size:11px;">[${escapeHtmlBasic(hasTag)}]</span>` : ""}</span>
                    <button type="button" class="btn-xs btn-danger" style="min-height:20px; padding:0 5px; margin-left:4px;" onclick="event.stopPropagation(); deleteRepoDrug(this.parentElement.dataset.drugName)" title="Xóa khỏi kho">×</button>
                  </span>
                `;
              }).join("")}
            </div>
          ` : ""}
        </div>
      `;
    }).join("");

  body.innerHTML = `
    <div style="display:flex; gap:6px; margin-bottom:8px; flex-wrap:wrap;">
      <input type="text" id="newRepoDrugName" placeholder="Thêm tên thuốc mới vào kho gợi ý..." style="flex:1; min-width:190px;"
        onkeydown="if(event.key==='Enter'){event.preventDefault(); addRepoDrugItem();}" />
      <button type="button" class="btn-primary" onclick="addRepoDrugItem()">+ Thêm thuốc</button>
    </div>
    <div style="display:flex; gap:6px; margin-bottom:10px; flex-wrap:wrap;">
      <button type="button" class="btn-sm btn-primary" onclick="importAuditDrugsPreset()">⚡ Nạp gói thuốc Nội khoa (Duyệt đơn)</button>
      <button type="button" class="btn-sm" onclick="openBulkImportDrugsModal()">📋 Nhập hàng loạt thuốc</button>
    </div>

    <div style="margin-bottom:10px;">
      <div class="muted" style="font-size:12.5px; margin-bottom:6px;">
        Tổng ${filteredDrugs.length} thuốc được phân theo nhóm — bấm vào từng mục để mở xem hoặc gõ ô tìm kiếm phía trên.
      </div>
      ${groupHtml || `<div class="muted">Không tìm thấy thuốc phù hợp.</div>`}
    </div>

    <div class="repo-item-card" style="padding:8px 10px;">
      <div onclick="toggleRepoDoseHistorySection()" style="display:flex; justify-content:space-between; align-items:center; cursor:pointer; user-select:none;">
        <strong style="color:#0b2545; font-size:13.5px;">${openDose ? "▾" : "▸"} Lịch sử liều dùng theo thuốc</strong>
        <span class="badge">${doseKeys.length} mục</span>
      </div>
      ${openDose ? `
        <div style="margin-top:8px; padding-top:8px; border-top:1px dashed #e2e8f0;">
          ${doseKeys.length === 0 ? `<div class="muted">Chưa có liều dùng theo từng thuốc.</div>` : doseKeys.map(k => `
            <div style="padding:6px 4px; border-bottom:1px dashed #e2e8f0; cursor:pointer;" title="Chạm để sửa lịch sử liều" data-dose-key="${escapeHtmlBasic(k)}" onclick="openEditDoseHistoryModal(this.dataset.doseKey)">
              <div class="prob-top">
                <strong>${escapeHtmlBasic(k)}</strong>
                <div style="display:flex; gap:4px; flex-shrink:0;">
                  <button type="button" class="btn-xs btn-danger" onclick="event.stopPropagation(); deleteDoseHistoryEntry(this.closest('[data-dose-key]').dataset.doseKey)">×</button>
                </div>
              </div>
              <div class="muted" style="margin-top:3px;">${(doseHistoryMap[k] || []).map(x => escapeHtmlBasic(x)).join(" • ")}</div>
            </div>
          `).join("")}
        </div>
      ` : ""}
    </div>
  `;
}

function addRepoDrugItem() {
  const inp = document.getElementById("newRepoDrugName");
  const name = (inp?.value || "").trim();
  if (!name) return;
  pushUndoSnapshot();
  rulePack.customDrugCatalog = rulePack.customDrugCatalog || [];
  const exists = rulePack.customDrugCatalog.some(d => (typeof d === "string" ? d : (d.name || d.drugName || "")).toLowerCase() === name.toLowerCase());
  if (!exists) rulePack.customDrugCatalog.unshift(name);
  if (Array.isArray(rulePack.hiddenBaseDrugs)) {
    rulePack.hiddenBaseDrugs = rulePack.hiddenBaseDrugs.filter(x => String(x).toLowerCase() !== name.toLowerCase());
  }
  hideMobileKeyboard(inp);
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  rerenderActiveRepo();
  showToast("Đã thêm thuốc vào Kho gợi ý");
}

const AUDIT_DRUG_GROUP_OPTIONS = [
  { value: "", label: "-- Tự nhận diện theo tên thuốc --" },
  { value: "acei_arb", label: "ACEi / ARB / ARNI (Ức chế men chuyển / Thụ thể)" },
  { value: "bb", label: "Chẹn beta (Suy tim / Tim mạch)" },
  { value: "mra", label: "MRA (Kháng Aldosterone)" },
  { value: "sglt2i", label: "SGLT2i (Empagliflozin / Dapagliflozin)" },
  { value: "dpp4i", label: "DPP-4i (Cần lý do nếu đơn trị theo BHYT)" },
  { value: "metformin", label: "Metformin (Kiểm tra eGFR)" },
  { value: "dm_other", label: "Thuốc ĐTĐ khác (SU / Insulin)" },
  { value: "statin", label: "Statin (Cần Bilan Lipid / ICD tim mạch)" },
  { value: "antiplatelet", label: "Kháng kết tập tiểu cầu" },
  { value: "doac", label: "DOAC (Chống đông thế hệ mới - kiểm tra eGFR)" },
  { value: "anticoagulant", label: "Kháng đông (Warfarin / Heparin)" },
  { value: "nsaid", label: "NSAIDs (Beers / XHTH / Cần mã cơ xương khớp)" },
  { value: "steroid", label: "Corticoid" },
  { value: "ppi", label: "PPI (Pantoprazol/Rabeprazol - cần mã DD-TT hoặc dự phòng)" },
  { value: "ppi_eso_ome", label: "PPI Omeprazol / Esomeprazol (Tương tác Clopidogrel)" },
  { value: "allopurinol", label: "Allopurinol (Chỉnh liều theo eGFR)" },
  { value: "k_supp", label: "Bổ sung Kali" },
  { value: "hoi_chan_bhyt", label: "Thuốc bắt buộc Hội chẩn (TT 20/2022/TT-BYT)" }
];

function openEditRepoDrugModal(oldName) {
  if (!oldName) return;
  const curTag = (rulePack.drugAuditTags && rulePack.drugAuditTags[oldName.trim().toLowerCase()]) || "";
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Sửa thuốc trong Kho</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <label>Tên thuốc</label>
    <input type="text" id="edtRepoDrugName" value="${escapeHtmlBasic(oldName)}" data-old-name="${escapeHtmlBasic(oldName)}"
      onkeydown="if(event.key==='Enter'){event.preventDefault(); saveEditedRepoDrug();}" />
    <label style="margin-top:8px; display:block;">Nhóm Duyệt đơn BHYT (dùng khi tên biệt dược không chứa tên hoạt chất)</label>
    <select id="edtRepoDrugAuditTag">
      ${AUDIT_DRUG_GROUP_OPTIONS.map(opt => `<option value="${opt.value}" ${curTag === opt.value ? "selected" : ""}>${escapeHtmlBasic(opt.label)}</option>`).join("")}
    </select>
    <div style="margin-top:12px;">
      <button type="button" class="btn-primary" style="width:100%;" onclick="saveEditedRepoDrug()">Lưu thay đổi</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
  setTimeout(() => document.getElementById("edtRepoDrugName")?.focus(), 40);
}

function saveEditedRepoDrug() {
  const inp = document.getElementById("edtRepoDrugName");
  const oldName = (inp?.dataset.oldName || "").trim();
  const newName = (inp?.value || "").trim();
  if (!oldName || !newName) return;

  pushUndoSnapshot();
  rulePack.customDrugCatalog = rulePack.customDrugCatalog || [];
  const oldLower = oldName.toLowerCase();
  const newLower = newName.toLowerCase();

  let replaced = false;
  rulePack.customDrugCatalog = rulePack.customDrugCatalog.map(d => {
    const val = typeof d === "string" ? d : (d.name || d.drugName || "");
    if (val.toLowerCase() === oldLower) {
      replaced = true;
      return newName;
    }
    return d;
  });

  if (!replaced) {
    rulePack.hiddenBaseDrugs = rulePack.hiddenBaseDrugs || [];
    if (!rulePack.hiddenBaseDrugs.some(x => String(x).toLowerCase() === oldLower)) {
      rulePack.hiddenBaseDrugs.push(oldName);
    }
    if (!rulePack.customDrugCatalog.some(d => (typeof d === "string" ? d : (d.name || d.drugName || "")).toLowerCase() === newLower)) {
      rulePack.customDrugCatalog.unshift(newName);
    }
  }

  if (doseHistoryMap && doseHistoryMap[oldLower] && oldLower !== newLower) {
    const existingNew = Array.isArray(doseHistoryMap[newLower]) ? doseHistoryMap[newLower] : [];
    doseHistoryMap[newLower] = Array.from(new Set([...doseHistoryMap[oldLower], ...existingNew]));
    delete doseHistoryMap[oldLower];
  }

  const auditTag = (document.getElementById("edtRepoDrugAuditTag")?.value || "").trim();
  rulePack.drugAuditTags = rulePack.drugAuditTags || {};
  if (oldLower !== newLower && rulePack.drugAuditTags[oldLower]) {
    delete rulePack.drugAuditTags[oldLower];
  }
  if (auditTag) rulePack.drugAuditTags[newLower] = auditTag;
  else delete rulePack.drugAuditTags[newLower];

  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  closeModal();
  rerenderActiveRepo();
  showToast("Đã cập nhật tên thuốc trong Kho");
}

function deleteRepoDrug(name) {
  if (!name) return;
  askConfirm("Xóa thuốc khỏi Kho", `Xóa "${name}" khỏi Danh mục thuốc gợi ý?`, () => {
    pushUndoSnapshot();
    const targetLower = name.toLowerCase();
    rulePack.customDrugCatalog = (rulePack.customDrugCatalog || []).filter(d => {
      const val = typeof d === "string" ? d : (d.name || d.drugName || "");
      return val.toLowerCase() !== targetLower;
    });
    if (BASE_DRUG_SUGGESTIONS.some(d => String(d).toLowerCase() === targetLower)) {
      rulePack.hiddenBaseDrugs = rulePack.hiddenBaseDrugs || [];
      if (!rulePack.hiddenBaseDrugs.some(x => String(x).toLowerCase() === targetLower)) {
        rulePack.hiddenBaseDrugs.push(name);
      }
    }
    saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
    rerenderActiveRepo();
    showToast("Đã xóa thuốc khỏi Kho");
  }, true);
}

function deleteCustomDrug(name) {
  deleteRepoDrug(name);
}

function openEditDoseHistoryModal(drugKey) {
  if (!drugKey || !doseHistoryMap[drugKey]) return;
  const lines = (doseHistoryMap[drugKey] || []).join("\n");
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Sửa lịch sử liều — ${escapeHtmlBasic(drugKey)}</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <label>Danh sách liều gợi ý (mỗi dòng 1 liều)</label>
    <textarea id="edtDoseHistoryLines" rows="6" data-drug-key="${escapeHtmlBasic(drugKey)}">${escapeHtmlBasic(lines)}</textarea>
    <div style="margin-top:12px;">
      <button type="button" class="btn-primary" style="width:100%;" onclick="saveEditedDoseHistory()">Lưu thay đổi</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveEditedDoseHistory() {
  const ta = document.getElementById("edtDoseHistoryLines");
  const drugKey = ta?.dataset.drugKey || "";
  if (!drugKey) return;
  const items = (ta.value || "")
    .split(/\\r?\n/)
    .map(s => s.trim())
    .filter(Boolean);
  pushUndoSnapshot();
  if (items.length === 0) {
    delete doseHistoryMap[drugKey];
  } else {
    doseHistoryMap[drugKey] = Array.from(new Set(items));
  }
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  closeModal();
  rerenderActiveRepo();
  showToast("Đã cập nhật lịch sử liều dùng");
}

function deleteDoseHistoryEntry(drugKey) {
  if (!drugKey) return;
  askConfirm("Xóa lịch sử liều dùng", `Xóa toàn bộ gợi ý liều của "${drugKey}"?`, () => {
    pushUndoSnapshot();
    delete doseHistoryMap[drugKey];
    saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
    rerenderActiveRepo();
    showToast("Đã xóa lịch sử liều dùng");
  }, true);
}

function mergeBulkDrugsIntoRepo(entries) {
  if (!Array.isArray(entries) || entries.length === 0) return { added: 0, doseAdded: 0 };
  rulePack.customDrugCatalog = rulePack.customDrugCatalog || [];
  rulePack.hiddenBaseDrugs = rulePack.hiddenBaseDrugs || [];
  let added = 0;
  let doseAdded = 0;

  const existingLower = new Set(
    rulePack.customDrugCatalog.map(d => (typeof d === "string" ? d : (d.name || d.drugName || "")).trim().toLowerCase()).filter(Boolean)
  );
  BASE_DRUG_SUGGESTIONS.forEach(d => {
    const low = String(d).trim().toLowerCase();
    if (!rulePack.hiddenBaseDrugs.some(h => String(h).toLowerCase() === low)) {
      existingLower.add(low);
    }
  });

  rulePack.drugAuditTags = rulePack.drugAuditTags || {};
  entries.forEach(item => {
    const name = (typeof item === "string" ? item : (item?.name || "")).trim();
    const dose = (typeof item === "string" ? "" : (item?.dose || "")).trim();
    const auditTag = (typeof item === "string" ? "" : (item?.auditTag || item?.tag || "")).trim();
    if (!name) return;
    const low = name.toLowerCase();

    rulePack.hiddenBaseDrugs = rulePack.hiddenBaseDrugs.filter(x => String(x).toLowerCase() !== low);
    if (!existingLower.has(low)) {
      rulePack.customDrugCatalog.unshift(name);
      existingLower.add(low);
      added++;
    }
    if (dose) {
      doseHistoryMap[low] = doseHistoryMap[low] || [];
      if (!doseHistoryMap[low].some(x => x.toLowerCase() === dose.toLowerCase())) {
        doseHistoryMap[low].unshift(dose);
        doseAdded++;
      }
    }
    if (auditTag) {
      rulePack.drugAuditTags[low] = auditTag;
    }
  });

  return { added, doseAdded };
}

function importAuditDrugsPreset() {
  askConfirm(
    "Nạp gói thuốc Nội khoa (Duyệt đơn)",
    `Tự động thêm ${BULK_INTERNAL_MED_DRUGS_PRESET.length} thuốc thường dùng (chuẩn tên hoạt chất tương thích Duyệt đơn BHYT & kèm liều gợi ý) vào Kho? Thuốc đã có sẽ được giữ nguyên.`,
    () => {
      pushUndoSnapshot();
      const res = mergeBulkDrugsIntoRepo(BULK_INTERNAL_MED_DRUGS_PRESET);
      saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
      rerenderActiveRepo();
      showToast(`Đã nạp ${res.added} thuốc mới & ${res.doseAdded} liều gợi ý`);
    }
  );
}

function openBulkImportDrugsModal() {
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Nhập hàng loạt thuốc vào Kho</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div class="muted" style="margin-bottom:8px; line-height:1.45;">
      Nhập mỗi dòng 1 thuốc. Hỗ trợ định dạng:<br/>
      • Chỉ tên thuốc: <code>Atorvastatin 20mg</code><br/>
      • Kèm liều gợi ý: <code>Bisoprolol 2.5mg | 1 viên/ngày (sáng)</code><br/>
      • Kèm nhóm duyệt đơn (tùy chọn cho biệt dược): <code>Concor 2.5mg | 1 viên/ngày (sáng) | bb</code><br/>
      <span style="font-size:11.5px;">Mã nhóm: <code>acei_arb, bb, mra, sglt2i, dpp4i, metformin, dm_other, statin, antiplatelet, doac, anticoagulant, nsaid, steroid, ppi, ppi_eso_ome, allopurinol, k_supp, hoi_chan_bhyt</code></span>
    </div>
    <textarea id="bulkDrugsInput" rows="10" placeholder="Atorvastatin 20mg | 1 viên/ngày (tối)&#10;Metformin 850mg | 1 viên x 2 lần/ngày&#10;Empagliflozin 10mg | 1 viên/ngày (sáng)"></textarea>
    <div style="margin-top:12px;">
      <button type="button" class="btn-primary" style="width:100%;" onclick="applyBulkImportDrugs()">Nạp vào Kho thuốc</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  setTimeout(() => document.getElementById("bulkDrugsInput")?.focus(), 40);
}

function applyBulkImportDrugs() {
  const raw = (document.getElementById("bulkDrugsInput")?.value || "").trim();
  if (!raw) return alert("Vui lòng nhập danh sách thuốc.");
  let entries = [];
  if (raw.startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) entries = parsed;
    } catch (e) {
      return alert("JSON không hợp lệ: " + e.message);
    }
  } else {
    entries = raw.split(/\r?\n/).map(line => {
      const clean = line.replace(/^[-•*\d.)\s]+/, "").trim();
      if (!clean) return null;
      const parts = clean.split("|");
      return {
        name: (parts[0] || "").trim(),
        dose: (parts[1] || "").trim(),
        auditTag: (parts[2] || "").trim()
      };
    }).filter(x => x && x.name);
  }
  if (!entries.length) return alert("Không tìm thấy thuốc hợp lệ.");
  pushUndoSnapshot();
  const res = mergeBulkDrugsIntoRepo(entries);
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  closeModal();
  rerenderActiveRepo();
  showToast(`Đã nạp ${res.added} thuốc mới & ${res.doseAdded} liều gợi ý`);
}

const BULK_AUDIT_LAB_CATALOG_PRESET = [
  { code: "CRE", name: "Creatinin máu", unit: "µmol/L", group: "Thận - Điện giải", low: 44, high: 106, isNumeric: true },
  { code: "EGFR", name: "eGFR (Mức lọc cầu thận)", unit: "mL/phút/1.73m²", group: "Thận - Điện giải", low: 60, high: 150, isNumeric: true },
  { code: "URE", name: "Ure máu", unit: "mmol/L", group: "Thận - Điện giải", low: 2.5, high: 7.5, isNumeric: true },
  { code: "NA", name: "Natri (Na+)", unit: "mmol/L", group: "Thận - Điện giải", low: 135, high: 145, isNumeric: true },
  { code: "K", name: "Kali (K+)", unit: "mmol/L", group: "Thận - Điện giải", low: 3.5, high: 5.0, isNumeric: true },
  { code: "CL", name: "Clo (Cl-)", unit: "mmol/L", group: "Thận - Điện giải", low: 98, high: 106, isNumeric: true },
  { code: "AST", name: "AST (SGOT)", unit: "U/L", group: "Gan - Mật", low: 0, high: 40, isNumeric: true },
  { code: "ALT", name: "ALT (SGPT)", unit: "U/L", group: "Gan - Mật", low: 0, high: 40, isNumeric: true },
  { code: "HBA1C", name: "HbA1c", unit: "%", group: "Nội tiết - Chuyển hóa", low: 4.0, high: 6.4, isNumeric: true },
  { code: "GLU", name: "Glucose máu", unit: "mmol/L", group: "Nội tiết - Chuyển hóa", low: 3.9, high: 6.4, isNumeric: true },
  { code: "CHOL", name: "Cholesterol toàn phần", unit: "mmol/L", group: "Lipid máu", low: 0, high: 5.2, isNumeric: true },
  { code: "LDL", name: "LDL-Cholesterol", unit: "mmol/L", group: "Lipid máu", low: 0, high: 3.4, isNumeric: true },
  { code: "HDL", name: "HDL-Cholesterol", unit: "mmol/L", group: "Lipid máu", low: 1.0, high: 3.0, isNumeric: true },
  { code: "TG", name: "Triglycerid", unit: "mmol/L", group: "Lipid máu", low: 0, high: 1.7, isNumeric: true },
  { code: "INR", name: "INR", unit: "", group: "Đông máu", low: 0.8, high: 1.2, isNumeric: true },
  { code: "PT", name: "PT (%)", unit: "%", group: "Đông máu", low: 70, high: 140, isNumeric: true },
  { code: "WBC", name: "Bạch cầu (WBC)", unit: "G/L", group: "Huyết học", low: 4.0, high: 10.0, isNumeric: true },
  { code: "HGB", name: "Hemoglobin (Hb)", unit: "g/L", group: "Huyết học", low: 120, high: 170, isNumeric: true },
  { code: "PLT", name: "Tiểu cầu (PLT)", unit: "G/L", group: "Huyết học", low: 150, high: 450, isNumeric: true },
  { code: "CRP", name: "CRP định lượng", unit: "mg/L", group: "Viêm - Nhiễm trùng", low: 0, high: 5, isNumeric: true },
  { code: "PCT", name: "Procalcitonin (PCT)", unit: "ng/mL", group: "Viêm - Nhiễm trùng", low: 0, high: 0.5, isNumeric: true },
  { code: "NTPROBNP", name: "NT-proBNP", unit: "pg/mL", group: "Tim mạch", low: 0, high: 300, isNumeric: true },
  { code: "TROPONIN", name: "Troponin T hs", unit: "ng/L", group: "Tim mạch", low: 0, high: 14, isNumeric: true }
];

const BULK_NEXT_LABS_AUDIT_PRESET = [
  "Creatinin, eGFR (theo dõi chức năng thận trước/sau chỉnh liều)",
  "Ion đồ (Na+, K+, Cl-)",
  "Men gan AST, ALT",
  "HbA1c, Glucose máu đói",
  "Bilan Lipid máu (Cholesterol, LDL-C, HDL-C, Triglycerid)",
  "Đông máu toàn bộ (PT, INR, aPTT)",
  "Công thức máu, CRP / Procalcitonin",
  "NT-proBNP / Troponin T hs",
  "ECG 12 chuyển đạo",
  "X-quang ngực thẳng",
  "Siêu âm tim / Siêu âm bụng"
];

function toggleRepoLabGroup(groupName) {
  uiState.openRepoLabGroups = uiState.openRepoLabGroups || {};
  uiState.openRepoLabGroups[groupName] = !uiState.openRepoLabGroups[groupName];
  renderRepositoryBodyOnly();
}

function toggleRepoNextLabsListSection() {
  uiState.openRepoNextLabsList = !uiState.openRepoNextLabsList;
  renderRepositoryBodyOnly();
}

function renderRepoToolsTab(body, q) {
  const tools = (rulePack.clinicalTools || []).filter(t =>
    !q ||
    String(t.name || "").toLowerCase().includes(q) ||
    String(t.diseaseTag || "").toLowerCase().includes(q)
  );
  const typeLabel = (t) => {
    if (t.type === "stage_classification") return "Phân loại / Phân độ";
    if (t.type === "interactive_modal") return "Công cụ tính tương tác";
    if (t.type === "psi_port") return "Tính điểm & Phân tầng tự động";
    if (t.type === "domain_select" || t.type === "cirrhosis_child_pugh") return "Nhóm lựa chọn";
    return "Checklist điểm";
  };
  body.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
      <div class="muted" style="font-size:12.5px;">
        Tổng ${tools.length} thang điểm, phân loại &amp; phân độ lâm sàng (Admin chỉnh sửa sẽ đồng bộ lên Cloud).
      </div>
      <button type="button" class="btn-sm btn-primary" onclick="openCreateToolModal()">+ Thêm thang điểm / phân loại</button>
    </div>
    <div style="display:flex; flex-direction:column; gap:6px;">
      ${tools.length === 0 ? `<div class="muted">Không tìm thấy thang điểm phù hợp.</div>` : tools.map(t => `
        <div class="repo-item-card" style="padding:8px 10px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div style="flex:1; min-width:0; cursor:pointer;" onclick="openEditToolModal('${escapeHtmlBasic(t.id)}')">
            <div style="font-weight:700; color:#0b2545; font-size:13.5px;">${escapeHtmlBasic(t.name)}</div>
            <div class="muted" style="font-size:12px; margin-top:2px;">
              ${escapeHtmlBasic(t.diseaseTag || "Tổng quát")} • <span class="badge" style="font-size:10.5px;">${typeLabel(t)}</span>
            </div>
          </div>
          <div style="display:flex; gap:5px; flex-shrink:0;">
            <button type="button" class="btn-xs" onclick="openEditToolModal('${escapeHtmlBasic(t.id)}')">Sửa</button>
            <button type="button" class="btn-xs btn-danger" onclick="deleteToolWithConfirm('${escapeHtmlBasic(t.id)}')">×</button>
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

function renderRepoNextLabsTab(body, q) {
  if (typeof ensureNextLabsSuggestionsInit === "function") ensureNextLabsSuggestionsInit();
  const arr = (rulePack.customSuggestions && Array.isArray(rulePack.customSuggestions.rnd_next_labs))
    ? rulePack.customSuggestions.rnd_next_labs
    : [];
  const filteredNext = arr.filter(item => !q || String(item).toLowerCase().includes(q));

  const catalog = Array.isArray(rulePack.labCatalog) ? rulePack.labCatalog : [];
  const filteredCatalog = catalog.filter(c =>
    !q ||
    String(c.code || "").toLowerCase().includes(q) ||
    String(c.name || "").toLowerCase().includes(q) ||
    String(c.group || "").toLowerCase().includes(q)
  );

  const labGrouped = new Map();
  filteredCatalog.forEach(c => {
    const g = String(c.group || "Tùy chỉnh").trim() || "Tùy chỉnh";
    if (!labGrouped.has(g)) labGrouped.set(g, []);
    labGrouped.get(g).push(c);
  });

  const isSearching = !!q;
  const openLabMap = uiState.openRepoLabGroups || {};
  const openNextList = isSearching || !!uiState.openRepoNextLabsList;

  const labGroupsHtml = Array.from(labGrouped.entries()).map(([gName, items]) => {
    const isOpen = isSearching || !!openLabMap[gName];
    const safeGroupAttr = escapeHtmlBasic(gName);
    return `
      <div class="repo-item-card" style="padding:8px 10px; margin-bottom:8px;">
        <div data-lab-group="${safeGroupAttr}" onclick="toggleRepoLabGroup(this.dataset.labGroup)"
          style="display:flex; justify-content:space-between; align-items:center; cursor:pointer; user-select:none;">
          <strong style="color:#0b2545; font-size:13.5px;">${isOpen ? "▾" : "▸"} ${escapeHtmlBasic(gName)}</strong>
          <span class="badge">${items.length} XN</span>
        </div>
        ${isOpen ? `
          <div class="tag-pool" style="margin-top:8px; padding-top:8px; border-top:1px dashed #e2e8f0;">
            ${items.map(c => {
              const idx = catalog.indexOf(c);
              const codeUp = String(c.code || "").toUpperCase();
              const extra = (typeof EXTRA_LAB_RANGES !== "undefined" && c.isNumeric !== false) ? EXTRA_LAB_RANGES[codeUp] : null;
              const effLow = c.low !== undefined ? c.low : (extra ? extra[0] : undefined);
              const effHigh = c.high !== undefined ? c.high : (extra ? extra[1] : undefined);
              let rangeBadge = "";
              if (c.ref && String(c.ref).trim()) {
                rangeBadge = ` <span style="color:#0369a1; font-weight:600;">[BT: ${escapeHtmlBasic(c.ref)}]</span>`;
              } else if (effLow !== undefined || effHigh !== undefined) {
                const rStr = (effLow === 0 && effHigh !== undefined) ? `< ${effHigh}` : `${effLow ?? ""}–${effHigh ?? ""}`;
                rangeBadge = ` <span style="color:#0369a1; font-weight:600;">[BT: ${escapeHtmlBasic(rStr)}]</span>`;
              } else if (c.isNumeric !== false) {
                rangeBadge = ` <span class="muted" style="font-size:11px;">(chưa có ngưỡng)</span>`;
              }
              return `
                <span class="repo-field-chip" style="padding:5px 9px; font-size:12.5px; cursor:pointer;" title="Chạm để sửa thông số & ngưỡng bình thường" onclick="openEditRepoLabCatalogModal(${idx})">
                  <span><strong>${escapeHtmlBasic(c.code)}</strong> · ${escapeHtmlBasic(c.name)}${c.unit ? ` (${escapeHtmlBasic(c.unit)})` : ""}${rangeBadge}</span>
                  <button type="button" class="btn-xs btn-danger" style="min-height:18px; padding:0 5px; margin-left:4px;" onclick="event.stopPropagation(); deleteRepoLabCatalogItem(${idx})" title="Xóa khỏi danh mục">×</button>
                </span>
              `;
            }).join("")}
          </div>
        ` : ""}
      </div>
    `;
  }).join("");

  body.innerHTML = `
    <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:10px;">
      <button type="button" class="btn-sm btn-primary" onclick="importAuditLabCatalogPreset()">⚡ Nạp gói CLS Duyệt đơn</button>
      <button type="button" class="btn-sm" onclick="openBulkImportLabCatalogModal()">📋 Nhập hàng loạt CLS</button>
      <button type="button" class="btn-sm" onclick="openAddCustomLabModal()">+ Thêm 1 XN</button>
    </div>

    <div style="margin-bottom:12px;">
      <div class="muted" style="font-size:12.5px; margin-bottom:6px;">
        Danh mục Xét nghiệm / CLS (${filteredCatalog.length}) — bấm vào từng nhóm để mở xem, hoặc gõ ô tìm kiếm phía trên.
      </div>
      ${labGroupsHtml || `<div class="muted">Chưa có chỉ số CLS phù hợp.</div>`}
    </div>

    <div class="repo-item-card" style="padding:8px 10px;">
      <div onclick="toggleRepoNextLabsListSection()" style="display:flex; justify-content:space-between; align-items:center; cursor:pointer; user-select:none;">
        <strong style="color:#0b2545; font-size:13.5px;">${openNextList ? "▾" : "▸"} Đề nghị Cận lâm sàng tiếp theo (khi đi buồng)</strong>
        <span class="badge">${filteredNext.length} mẫu</span>
      </div>
      ${openNextList ? `
        <div style="margin-top:8px; padding-top:8px; border-top:1px dashed #e2e8f0;">
          <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:8px;">
            <input type="text" id="newRepoNextLabVal" placeholder="Thêm đề nghị CLS mới (VD: Troponin T hs, D-dimer...)" style="min-height:32px; font-size:13px; flex:1; min-width:160px;"
              onkeydown="if(event.key==='Enter'){event.preventDefault(); addRepoNextLabItem();}" />
            <button type="button" class="btn-xs btn-primary" onclick="addRepoNextLabItem()">+ Thêm</button>
            <button type="button" class="btn-xs" onclick="openBulkImportNextLabsModal()">📋 Hàng loạt</button>
          </div>
          ${filteredNext.length === 0
            ? `<div class="muted" style="padding:4px 0;">Chưa có đề nghị CLS phù hợp.</div>`
            : filteredNext.map(val => {
                const realIdx = arr.indexOf(val);
                return `
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:6px 4px; border-top:1px dashed #e2e8f0; font-size:13.5px; cursor:pointer;" title="Chạm để sửa" onclick="editRepoNextLabItem(${realIdx})">
                    <span style="flex:1;">• ${escapeHtmlBasic(val)}</span>
                    <div style="display:flex; gap:4px; flex-shrink:0;">
                      <button type="button" class="btn-xs btn-danger" onclick="event.stopPropagation(); deleteRepoNextLabItem(${realIdx})">×</button>
                    </div>
                  </div>
                `;
              }).join("")
          }
        </div>
      ` : ""}
    </div>
  `;
}

function addRepoNextLabItem() {
  const inp = document.getElementById("newRepoNextLabVal");
  const val = (inp?.value || "").trim();
  if (!val) return;
  pushUndoSnapshot();
  if (typeof ensureNextLabsSuggestionsInit === "function") ensureNextLabsSuggestionsInit();
  rulePack.customSuggestions = rulePack.customSuggestions || {};
  const arr = rulePack.customSuggestions.rnd_next_labs || [];
  if (!arr.some(x => String(x).toLowerCase() === val.toLowerCase())) {
    arr.unshift(val);
  }
  rulePack.customSuggestions.rnd_next_labs = arr;
  hideMobileKeyboard(inp);
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  rerenderActiveRepo();
  showToast("Đã thêm đề nghị CLS vào Kho");
}

function editRepoNextLabItem(idx) {
  if (typeof ensureNextLabsSuggestionsInit === "function") ensureNextLabsSuggestionsInit();
  const arr = rulePack.customSuggestions?.rnd_next_labs || [];
  const cur = arr[idx];
  if (cur === undefined) return;
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Sửa đề nghị Cận lâm sàng</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <label>Nội dung đề nghị CLS</label>
    <input type="text" id="edtRepoNextLabVal" value="${escapeHtmlBasic(cur)}"
      onkeydown="if(event.key==='Enter'){event.preventDefault(); saveEditedRepoNextLabItem(${idx});}" />
    <div style="margin-top:12px;">
      <button type="button" class="btn-primary" style="width:100%;" onclick="saveEditedRepoNextLabItem(${idx})">Lưu thay đổi</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
  setTimeout(() => document.getElementById("edtRepoNextLabVal")?.focus(), 40);
}

function saveEditedRepoNextLabItem(idx) {
  const arr = rulePack.customSuggestions?.rnd_next_labs || [];
  const next = (document.getElementById("edtRepoNextLabVal")?.value || "").trim();
  if (!next || arr[idx] === undefined) return;
  pushUndoSnapshot();
  arr[idx] = next;
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  closeModal();
  rerenderActiveRepo();
  showToast("Đã cập nhật đề nghị CLS");
}

function deleteRepoNextLabItem(idx) {
  const arr = rulePack.customSuggestions?.rnd_next_labs || [];
  const cur = arr[idx];
  if (cur === undefined) return;
  askConfirm("Xóa đề nghị CLS", `Xóa "${cur}" khỏi Kho gợi ý?`, () => {
    pushUndoSnapshot();
    arr.splice(idx, 1);
    saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
    rerenderActiveRepo();
    showToast("Đã xóa đề nghị CLS khỏi Kho");
  }, true);
}

function mergeBulkLabCatalog(items) {
  if (!Array.isArray(items) || !items.length) return { added: 0, updated: 0 };
  rulePack.labCatalog = rulePack.labCatalog || [];
  let added = 0;
  let updated = 0;
  items.forEach(it => {
    const name = String(it?.name || "").trim();
    if (!name) return;
    let code = String(it?.code || "").trim().toUpperCase().replace(/\s+/g, "_");
    if (!code) {
      code = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "").toUpperCase().slice(0, 14) || ("LAB_" + Date.now());
    }
    const unit = String(it?.unit ?? "").trim();
    const group = String(it?.group || "Tùy chỉnh").trim();
    const low = (it?.low !== undefined && it?.low !== "" && !isNaN(Number(it.low))) ? Number(it.low) : undefined;
    const high = (it?.high !== undefined && it?.high !== "" && !isNaN(Number(it.high))) ? Number(it.high) : undefined;
    const isNumeric = it?.isNumeric !== undefined ? !!it.isNumeric : (unit.toLowerCase() !== "mô tả");

    const idx = rulePack.labCatalog.findIndex(x => String(x.code || "").toUpperCase() === code);
    const record = { code, name, unit, group, isNumeric };
    if (low !== undefined) record.low = low;
    if (high !== undefined) record.high = high;

    if (idx >= 0) {
      rulePack.labCatalog[idx] = { ...rulePack.labCatalog[idx], ...record };
      updated++;
    } else {
      rulePack.labCatalog.push(record);
      added++;
    }
  });
  return { added, updated };
}

function importAuditLabCatalogPreset() {
  askConfirm(
    "Nạp gói CLS Duyệt đơn (Nội khoa)",
    `Tự động nạp ${BULK_AUDIT_LAB_CATALOG_PRESET.length} xét nghiệm thường dùng (eGFR, Creatinin, Ion đồ, AST/ALT, HbA1c, Lipid, Đông máu, CTM, CRP/PCT, NT-proBNP...) và bổ sung các đề nghị CLS tương ứng?`,
    () => {
      pushUndoSnapshot();
      const res = mergeBulkLabCatalog(BULK_AUDIT_LAB_CATALOG_PRESET);
      if (typeof ensureNextLabsSuggestionsInit === "function") ensureNextLabsSuggestionsInit();
      rulePack.customSuggestions = rulePack.customSuggestions || {};
      const nextArr = rulePack.customSuggestions.rnd_next_labs || [];
      BULK_NEXT_LABS_AUDIT_PRESET.forEach(s => {
        if (!nextArr.some(x => String(x).toLowerCase() === s.toLowerCase())) {
          nextArr.push(s);
        }
      });
      rulePack.customSuggestions.rnd_next_labs = nextArr;
      saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
      rerenderActiveRepo();
      showToast(`CLS: thêm mới ${res.added}, cập nhật ${res.updated}`);
    }
  );
}

function openBulkImportLabCatalogModal() {
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Nhập hàng loạt Danh mục CLS</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div class="muted" style="margin-bottom:8px; line-height:1.45;">
      Mỗi dòng 1 xét nghiệm theo dạng:<br/>
      <code>MÃ | Tên xét nghiệm | Đơn vị | Nhóm | Ngưỡng thấp | Ngưỡng cao</code><br/>
      Hoặc chỉ cần nhập <code>Tên xét nghiệm</code> (tự tạo mã).
    </div>
    <textarea id="bulkLabCatalogInput" rows="10" placeholder="CRE | Creatinin máu | µmol/L | Thận - Điện giải | 44 | 106&#10;K | Kali (K+) | mmol/L | Thận - Điện giải | 3.5 | 5.0&#10;HbA1c | HbA1c | % | Nội tiết | 4.0 | 6.4"></textarea>
    <div style="margin-top:12px;">
      <button type="button" class="btn-primary" style="width:100%;" onclick="applyBulkImportLabCatalog()">Nạp vào Danh mục CLS</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  setTimeout(() => document.getElementById("bulkLabCatalogInput")?.focus(), 40);
}

function applyBulkImportLabCatalog() {
  const raw = (document.getElementById("bulkLabCatalogInput")?.value || "").trim();
  if (!raw) return alert("Vui lòng nhập danh sách xét nghiệm.");
  let items = [];
  if (raw.startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) items = parsed;
    } catch (e) {
      return alert("JSON không hợp lệ: " + e.message);
    }
  } else {
    items = raw.split(/\r?\n/).map(line => {
      const clean = line.trim();
      if (!clean) return null;
      const parts = clean.split("|").map(s => s.trim());
      if (parts.length === 1) {
        return { name: parts[0], unit: "", group: "Tùy chỉnh" };
      }
      return {
        code: parts[0],
        name: parts[1] || parts[0],
        unit: parts[2] ?? "",
        group: parts[3] || "Tùy chỉnh",
        low: parts[4],
        high: parts[5]
      };
    }).filter(Boolean);
  }
  if (!items.length) return alert("Không tìm thấy xét nghiệm hợp lệ.");
  pushUndoSnapshot();
  const res = mergeBulkLabCatalog(items);
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  closeModal();
  rerenderActiveRepo();
  showToast(`CLS: thêm mới ${res.added}, cập nhật ${res.updated}`);
}

function openEditRepoLabCatalogModal(idx) {
  const item = (rulePack.labCatalog || [])[idx];
  if (!item) return;
  const extra = (typeof EXTRA_LAB_RANGES !== "undefined" && item.isNumeric !== false)
    ? EXTRA_LAB_RANGES[String(item.code || "").toUpperCase()]
    : null;
  const effLow = item.low !== undefined ? item.low : (extra ? extra[0] : "");
  const effHigh = item.high !== undefined ? item.high : (extra ? extra[1] : "");
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Sửa chỉ số CLS — ${escapeHtmlBasic(item.code)}</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
      <div><label>Mã viết tắt</label><input type="text" id="edtLabCatCode" value="${escapeHtmlBasic(item.code)}" /></div>
      <div><label>Nhóm</label><input type="text" id="edtLabCatGroup" value="${escapeHtmlBasic(item.group || "Tùy chỉnh")}" /></div>
      <div style="grid-column:1 / -1;"><label>Tên xét nghiệm</label><input type="text" id="edtLabCatName" value="${escapeHtmlBasic(item.name || "")}" /></div>
      <div><label>Đơn vị</label><input type="text" id="edtLabCatUnit" value="${escapeHtmlBasic(item.unit || "")}" /></div>
      <div><label>Kiểu giá trị</label>
        <select id="edtLabCatNumeric">
          <option value="1" ${item.isNumeric !== false ? "selected" : ""}>Số (có ngưỡng & biểu đồ)</option>
          <option value="0" ${item.isNumeric === false ? "selected" : ""}>Mô tả (chữ)</option>
        </select>
      </div>
      <div><label>Ngưỡng thấp</label><input type="number" step="any" id="edtLabCatLow" value="${effLow !== "" ? escapeHtmlBasic(String(effLow)) : ""}" placeholder="VD: 0 hoặc 3.5" /></div>
      <div><label>Ngưỡng cao</label><input type="number" step="any" id="edtLabCatHigh" value="${effHigh !== "" ? escapeHtmlBasic(String(effHigh)) : ""}" placeholder="VD: 17 hoặc 5.0" /></div>
      <div style="grid-column:1 / -1;"><label>Ngưỡng hiển thị / định tính (tùy chọn)</label><input type="text" id="edtLabCatRef" value="${escapeHtmlBasic(item.ref || "")}" placeholder="VD: Nam < 40; Nữ < 31 hoặc Âm tính (< 0.1)" /></div>
    </div>
    <div style="margin-top:12px;">
      <button type="button" class="btn-primary" style="width:100%;" onclick="saveEditedRepoLabCatalog(${idx})">Lưu thay đổi</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveEditedRepoLabCatalog(idx) {
  const item = (rulePack.labCatalog || [])[idx];
  if (!item) return;
  const code = (document.getElementById("edtLabCatCode")?.value || "").trim().toUpperCase().replace(/\s+/g, "_");
  const name = (document.getElementById("edtLabCatName")?.value || "").trim();
  const unit = (document.getElementById("edtLabCatUnit")?.value || "").trim();
  const group = (document.getElementById("edtLabCatGroup")?.value || "").trim() || "Tùy chỉnh";
  const isNumeric = document.getElementById("edtLabCatNumeric")?.value !== "0";
  const lowRaw = document.getElementById("edtLabCatLow")?.value;
  const highRaw = document.getElementById("edtLabCatHigh")?.value;
  const refRaw = (document.getElementById("edtLabCatRef")?.value || "").trim();
  if (!code || !name) return alert("Cần nhập mã và tên xét nghiệm.");

  pushUndoSnapshot();
  const next = { ...item, code, name, unit, group, isNumeric };
  if (lowRaw !== "" && !isNaN(Number(lowRaw))) next.low = Number(lowRaw);
  else delete next.low;
  if (highRaw !== "" && !isNaN(Number(highRaw))) next.high = Number(highRaw);
  else delete next.high;
  if (refRaw) next.ref = refRaw;
  else delete next.ref;
  rulePack.labCatalog[idx] = next;
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  closeModal();
  rerenderActiveRepo();
  if (getCurrentPatient() && typeof renderLabsSection === "function") renderLabsSection(getCurrentPatient());
  showToast("Đã cập nhật chỉ số CLS");
}

function deleteRepoLabCatalogItem(idx) {
  const item = (rulePack.labCatalog || [])[idx];
  if (!item) return;
  askConfirm("Xóa chỉ số CLS", `Xóa "${item.code} - ${item.name}" khỏi Danh mục CLS?`, () => {
    pushUndoSnapshot();
    rulePack.labCatalog.splice(idx, 1);
    saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
    rerenderActiveRepo();
    showToast("Đã xóa chỉ số CLS");
  }, true);
}

function openBulkImportNextLabsModal() {
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Nhập hàng loạt Đề nghị CLS</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div class="muted" style="margin-bottom:8px;">Mỗi dòng 1 đề nghị CLS (hệ thống tự lọc trùng):</div>
    <textarea id="bulkNextLabsInput" rows="8" placeholder="Creatinin, eGFR&#10;Ion đồ (Na+, K+, Cl-)&#10;Men gan AST, ALT"></textarea>
    <div style="margin-top:12px;">
      <button type="button" class="btn-primary" style="width:100%;" onclick="applyBulkImportNextLabs()">Nạp vào Đề nghị CLS</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  setTimeout(() => document.getElementById("bulkNextLabsInput")?.focus(), 40);
}

function applyBulkImportNextLabs() {
  const raw = (document.getElementById("bulkNextLabsInput")?.value || "").trim();
  if (!raw) return alert("Vui lòng nhập danh sách đề nghị CLS.");
  const lines = raw.split(/\r?\n/).map(s => s.replace(/^[-•*\d.)\s]+/, "").trim()).filter(Boolean);
  if (!lines.length) return;
  pushUndoSnapshot();
  if (typeof ensureNextLabsSuggestionsInit === "function") ensureNextLabsSuggestionsInit();
  rulePack.customSuggestions = rulePack.customSuggestions || {};
  const arr = rulePack.customSuggestions.rnd_next_labs || [];
  let added = 0;
  lines.forEach(val => {
    if (!arr.some(x => String(x).toLowerCase() === val.toLowerCase())) {
      arr.push(val);
      added++;
    }
  });
  rulePack.customSuggestions.rnd_next_labs = arr;
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  closeModal();
  rerenderActiveRepo();
  showToast(`Đã nạp ${added} đề nghị CLS mới`);
}

function renderRepoOrgansTab(body, q) {
  body.innerHTML = (rulePack.organSystems || []).map((org, orgIdx) => {
    const findings = (org.findings || []).filter(f => !q || (f.label || "").toLowerCase().includes(q) || (org.label || "").toLowerCase().includes(q));
    return `
      <div class="repo-item-card">
        <div class="prob-top" style="margin-bottom:6px;">
          <strong style="color:#0b2545;">${org.label}</strong>
          <div style="display:flex; gap:5px;">
            <input type="text" id="newOrganFinding_${orgIdx}" placeholder="Thêm câu gợi ý khám ${org.label.toLowerCase()}..." style="width:220px; min-height:32px; font-size:13px;"
              onkeydown="if(event.key==='Enter'){event.preventDefault(); addOrganFinding(${orgIdx});}" />
            <button type="button" class="btn-xs btn-primary" onclick="addOrganFinding(${orgIdx})">+ Thêm</button>
          </div>
        </div>
        ${findings.map(f => {
          const fIdx = org.findings.indexOf(f);
          return `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:6px 4px; border-top:1px dashed #e2e8f0; font-size:13.5px; cursor:pointer;" title="Chạm để sửa" onclick="editOrganFinding(${orgIdx}, ${fIdx})">
              <span style="flex:1;">• ${f.label}</span>
              <div style="display:flex; gap:4px; flex-shrink:0;">
                <button type="button" class="btn-xs btn-danger" onclick="event.stopPropagation(); deleteOrganFinding(${orgIdx}, ${fIdx})">×</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }).join("");
}

function addOrganFinding(orgIdx) {
  const inp = document.getElementById(`newOrganFinding_${orgIdx}`);
  const val = (inp?.value || "").trim();
  if (!val || !rulePack.organSystems[orgIdx]) return;
  pushUndoSnapshot();
  rulePack.organSystems[orgIdx].findings = rulePack.organSystems[orgIdx].findings || [];
  if (!rulePack.organSystems[orgIdx].findings.some(f => (f.label || "").trim().toLowerCase() === val.toLowerCase())) {
    rulePack.organSystems[orgIdx].findings.unshift({ code: "F_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5), label: val });
  }
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  rerenderActiveRepo();
}

function editOrganFinding(orgIdx, fIdx) {
  const f = rulePack.organSystems[orgIdx]?.findings?.[fIdx];
  if (!f) return;
  const next = prompt("Sửa nội dung gợi ý khám cơ quan:", f.label);
  if (!next || !next.trim()) return;
  pushUndoSnapshot();
  f.label = next.trim();
  saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
  rerenderActiveRepo();
}

function deleteOrganFinding(orgIdx, fIdx) {
  const org = rulePack.organSystems[orgIdx];
  if (!org || !org.findings[fIdx]) return;
  askConfirm("Xóa gợi ý khám cơ quan", `Xóa "${org.findings[fIdx].label}"?`, () => {
    pushUndoSnapshot();
    org.findings.splice(fIdx, 1);
    saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
    rerenderActiveRepo();
  }, true);
}

function editSimpleRepoString(kind, idx) {
  if (kind === "cc") {
    const item = rulePack.chiefComplaints[idx];
    if (!item) return;
    const next = prompt("Sửa lý do vào viện gợi ý:", item.label);
    if (!next || !next.trim()) return;
    pushUndoSnapshot();
    item.label = next.trim();
    saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
    rerenderActiveRepo();
  }
}

function deleteSimpleRepoString(kind, idx) {
  if (kind === "cc") {
    const item = rulePack.chiefComplaints[idx];
    if (!item) return;
    askConfirm("Xóa lý do vào viện gợi ý", `Xóa "${item.label}"?`, () => {
      pushUndoSnapshot();
      rulePack.chiefComplaints.splice(idx, 1);
      saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
      rerenderActiveRepo();
    }, true);
  }
}

/* ==========================================================================
   16. PATIENT ADMISSION, ARCHIVE, DELETE & HANDOVER MODALS
   ========================================================================== */
function openEditPatientInfoModal() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Sửa thông tin bệnh nhân</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div class="grid-2">
      <div><label>Mã hồ sơ</label><input type="text" id="epCode" value="${escapeHtml(pt.code || pt.id || "")}" /></div>
      <div><label>Buồng / Giường</label><input type="text" id="epRoom" value="${escapeHtml(pt.room_bed || "")}" placeholder="VD: P.405 - G.02" /></div>
      <div><label>Họ tên / Viết tắt</label><input type="text" id="epName" value="${escapeHtml(pt.display_name || "")}" placeholder="VD: Nguyễn Văn A" /></div>
      <div><label>Tuổi</label><input type="number" id="epAge" value="${escapeHtml(pt.age ?? "")}" /></div>
      <div>
        <label>Giới tính</label>
        <select id="epSex">
          <option value="Nam" ${pt.sex === "Nam" ? "selected" : ""}>Nam</option>
          <option value="Nữ" ${pt.sex === "Nữ" ? "selected" : ""}>Nữ</option>
        </select>
      </div>
      <div>
        <label>Mức độ theo dõi</label>
        <select id="epAcuity">
          <option value="low" ${pt.acuity_level === "low" ? "selected" : ""}>Ổn định</option>
          <option value="medium" ${pt.acuity_level === "medium" ? "selected" : ""}>Cần lưu ý</option>
          <option value="high" ${pt.acuity_level === "high" ? "selected" : ""}>Theo dõi sát</option>
        </select>
      </div>
      <div><label>Thời gian nhập viện</label><input type="date" id="epAdmDate" value="${escapeHtml(pt.admission_date || "")}" /></div>
      <div><label>Dị ứng (phân tách bằng dấu phẩy)</label><input type="text" id="epAllergy" value="${escapeHtml((pt.allergies || []).join(", "))}" placeholder="VD: Penicillin, NSAID" /></div>
    </div>
    <div style="margin-top:14px;"><button class="btn-primary" style="width:100%;" onclick="saveEditedPatientInfo()">Lưu thông tin bệnh nhân</button></div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveEditedPatientInfo() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const name = (document.getElementById("epName")?.value || "").trim();
  if (!name) return alert("Vui lòng nhập họ tên hoặc viết tắt bệnh nhân.");

  const allergyRaw = (document.getElementById("epAllergy")?.value || "").trim();
  const allergies = allergyRaw ? allergyRaw.split(",").map(s => s.trim()).filter(Boolean) : [];

  pushUndoSnapshot();
  pt.code = (document.getElementById("epCode")?.value || "").trim() || pt.code || pt.id;
  pt.room_bed = (document.getElementById("epRoom")?.value || "").trim() || "Chưa xếp buồng";
  pt.display_name = name;
  const ageVal = Number(document.getElementById("epAge")?.value);
  if (!isNaN(ageVal) && ageVal > 0) pt.age = ageVal;
  pt.sex = document.getElementById("epSex")?.value || pt.sex;
  pt.acuity_level = document.getElementById("epAcuity")?.value || pt.acuity_level;
  pt.admission_date = (document.getElementById("epAdmDate")?.value || "").trim() || pt.admission_date;
  pt.allergies = allergies;

  saveDb(pt.id);
  closeModal();
  renderWardList();
  renderPatientWorkspace();
  showToast("Đã cập nhật thông tin bệnh nhân");
}

function openNewPatientModal() {
  const today = getLocalDateStr();
  const nextNum = db.patients.length + 1;
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Tiếp nhận bệnh nhân nội trú mới</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div class="grid-2">
      <div><label>Mã hồ sơ</label><input type="text" id="npCode" value="BN-${String(nextNum).padStart(2, "0")}" /></div>
      <div><label>Buồng / Giường</label><input type="text" id="npRoom" placeholder="VD: P.405 - G.02" /></div>
      <div><label>Tên / Viết tắt bệnh nhân</label><input type="text" id="npName" placeholder="VD: N.T.B" /></div>
      <div><label>Tuổi</label><input type="number" id="npAge" value="68" /></div>
      <div>
        <label>Giới tính</label>
        <select id="npSex"><option value="Nam">Nam</option><option value="Nữ">Nữ</option></select>
      </div>
      <div>
        <label>Mức độ theo dõi</label>
        <select id="npAcuity">
          <option value="low">Ổn định</option>
          <option value="medium" selected>Cần lưu ý</option>
          <option value="high">Theo dõi sát</option>
        </select>
      </div>
      <div><label>Ngày nhập viện</label><input type="date" id="npAdmDate" value="${today}" /></div>
      <div><label>Dị ứng (phân tách bằng dấu phẩy)</label><input type="text" id="npAllergy" placeholder="VD: Penicillin, NSAID" /></div>
    </div>
    <div style="margin-top:10px;"><label>Chẩn đoán ban đầu (mỗi dòng 1 chẩn đoán)</label><textarea id="npDx" placeholder="VD: Suy tim cấp mất bù / Đợt cấp COPD..."></textarea></div>
    <div class="grid-3" style="margin-top:8px;">
      <div><label>Mạch (ck/ph)</label><input type="number" id="npHr" value="84" /></div>
      <div><label>HA tâm thu</label><input type="number" id="npSbp" value="125" /></div>
      <div><label>HA tâm trương</label><input type="number" id="npDbp" value="78" /></div>
      <div><label>Nhịp thở</label><input type="number" id="npRr" value="18" /></div>
      <div><label>SpO2 (%)</label><input type="number" id="npSpo2" value="97" /></div>
      <div><label>Nhiệt độ (°C)</label><input type="number" step="0.1" id="npTemp" value="36.8" /></div>
    </div>
    <div style="margin-top:14px;"><button class="btn-primary" style="width:100%;" onclick="createNewPatient()">Lưu hồ sơ bệnh nhân</button></div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function createNewPatient() {
  const name = document.getElementById("npName").value.trim();
  if (!name) return alert("Vui lòng nhập tên hoặc viết tắt bệnh nhân.");

  const now = new Date().toISOString();
  const tsNow = getLocalDateTimeStr();
  const rawDxLines = (document.getElementById("npDx").value || "")
    .split(/\r?\n|;/)
    .map(s => s.trim())
    .filter(Boolean);
  const dxList = rawDxLines.map((line, i) => ({
    dxCode: "DX_INIT_" + i,
    label: line,
    description: ""
  }));
  const allergyRaw = document.getElementById("npAllergy").value.trim();
  const allergies = allergyRaw ? allergyRaw.split(",").map(s => s.trim()).filter(Boolean) : [];

  const newPt = {
    id: "PT-" + Date.now(),
    code: document.getElementById("npCode").value.trim() || ("BN-" + (db.patients.length + 1)),
    display_name: name,
    age: Number(document.getElementById("npAge").value) || 65,
    sex: document.getElementById("npSex").value,
    room_bed: document.getElementById("npRoom").value.trim() || "Chưa xếp buồng",
    admission_date: document.getElementById("npAdmDate").value || getLocalDateStr(),
    status: "active",
    acuity_level: document.getElementById("npAcuity").value,
    allergies,
    chief_complaints: [],
    custom_chief_complaint: "",
    cc_7_attributes: {},
    detailed_hpi: "",
    functional_baseline: { appetiteText: "", stoolText: "", urineText: "", sleepText: "" },
    symptoms_7: [],
    history_tags: [],
    other_history_text: "",
    prior_treatments_text: "",
    organ_exams: {},
    organ_notes: {},
    diagnoses: dxList,
    current_diagnoses: JSON.parse(JSON.stringify(dxList)),
    vitals_history: [{
      timestamp: tsNow,
      hr: Number(document.getElementById("npHr").value) || 80,
      sbp: Number(document.getElementById("npSbp").value) || 120,
      dbp: Number(document.getElementById("npDbp").value) || 75,
      rr: Number(document.getElementById("npRr").value) || 18,
      spo2: Number(document.getElementById("npSpo2").value) || 97,
      temp: Number(document.getElementById("npTemp").value) || 36.8,
      weight: "", fluidIn: 0, fluidOut: 0
    }],
    lab_results: [],
    problems: dxList.map((d, idx) => ({
      id: "PRB-" + Date.now() + "-" + idx,
      title: d.label,
      status: "Đang xử trí",
      trend: "Không đổi",
      target: "Ổn định lâm sàng",
      note: ""
    })),
    orders: [],
    assessments: [],
    round_state: {
      admissionSymptoms: [],
      newSymptoms: [],
      functional: { appetiteText: "", stoolText: "", urineText: "", sleepText: "" }
    },
    rounds: [],
    handover_note: "",
    createdBy: (typeof getCurrentUserUid === "function" ? getCurrentUserUid() : "") || "",
    archive_summary: null,
    sync_meta: { updated_at: now, version: 1, sync_status: "pending" }
  };

  pushUndoSnapshot();
  db.patients.unshift(newPt);
  uiState.selectedPatientId = newPt.id;
  uiState.wardTab = "active";
  document.getElementById("tabActiveWard").classList.add("active");
  document.getElementById("tabArchiveWard").classList.remove("active");
  document.getElementById("appShell").classList.add("detail-open");
  saveDb(newPt.id);
  closeModal();
  renderWardList();
  renderPatientWorkspace();
}

function openVitalsModal(editIdx = null) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const isEditing = typeof editIdx === "number" && pt.vitals_history && pt.vitals_history[editIdx];
  const last = isEditing ? pt.vitals_history[editIdx] : ((pt.vitals_history && pt.vitals_history[0]) || {});
  const nowStr = getLocalDateTimeStr();
  const timeVal = isEditing ? (last.timestamp || nowStr) : nowStr;

  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>${isEditing ? "Sửa Sinh hiệu &amp; Cân bằng dịch" : "Cập nhật Sinh hiệu &amp; Cân bằng dịch"} — ${pt.display_name}</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div class="grid-3">
      <div><label>Thời điểm</label><input type="text" id="vtTime" value="${escapeHtml(timeVal)}" /></div>
      <div><label>Mạch (ck/ph)</label><input type="number" id="vtHr" value="${last.hr ?? 80}" /></div>
      <div><label>SpO2 (%)</label><input type="number" id="vtSpo2" value="${last.spo2 ?? 97}" /></div>
      <div><label>HA tâm thu</label><input type="number" id="vtSbp" value="${last.sbp ?? 120}" /></div>
      <div><label>HA tâm trương</label><input type="number" id="vtDbp" value="${last.dbp ?? 75}" /></div>
      <div><label>Nhịp thở</label><input type="number" id="vtRr" value="${last.rr ?? 18}" /></div>
      <div><label>Nhiệt độ (°C)</label><input type="number" step="0.1" id="vtTemp" value="${last.temp ?? 36.8}" /></div>
      <div><label>Cân nặng (kg)</label><input type="number" step="0.1" id="vtWeight" value="${last.weight ?? ""}" /></div>
      <div><label>Dịch vào 24h (ml)</label><input type="number" id="vtIn" value="${last.fluidIn ?? 0}" /></div>
      <div><label>Dịch ra 24h (ml)</label><input type="number" id="vtOut" value="${last.fluidOut ?? 0}" /></div>
    </div>
    <div style="margin-top:14px; display:flex; gap:8px;">
      <button class="btn-primary" style="flex:1;" onclick="saveVitalsEntry(${isEditing ? editIdx : "null"})">${isEditing ? "Lưu chỉnh sửa" : "Lưu sinh hiệu"}</button>
      ${isEditing ? `<button class="btn-danger" onclick="deleteVitalsEntry(${editIdx})">🗑 Xóa</button>` : ""}
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveVitalsEntry(editIdx = null) {
  const pt = getCurrentPatient();
  if (!pt) return;
  pushUndoSnapshot();
  pt.vitals_history = pt.vitals_history || [];
  const entry = {
    timestamp: document.getElementById("vtTime").value.trim(),
    hr: Number(document.getElementById("vtHr").value) || 0,
    sbp: Number(document.getElementById("vtSbp").value) || 0,
    dbp: Number(document.getElementById("vtDbp").value) || 0,
    rr: Number(document.getElementById("vtRr").value) || 0,
    spo2: Number(document.getElementById("vtSpo2").value) || 0,
    temp: Number(document.getElementById("vtTemp").value) || 36.5,
    weight: document.getElementById("vtWeight").value ? Number(document.getElementById("vtWeight").value) : "",
    fluidIn: Number(document.getElementById("vtIn").value) || 0,
    fluidOut: Number(document.getElementById("vtOut").value) || 0
  };
  if (typeof editIdx === "number" && pt.vitals_history[editIdx]) {
    pt.vitals_history[editIdx] = entry;
  } else {
    pt.vitals_history.unshift(entry);
  }
  saveDb(pt.id);
  closeModal();
  renderWardList();
  renderPatientWorkspace();
  showToast(typeof editIdx === "number" ? "Đã cập nhật sinh hiệu" : "Đã lưu sinh hiệu mới");
}

function deleteVitalsEntry(editIdx) {
  const pt = getCurrentPatient();
  if (!pt || !pt.vitals_history || !pt.vitals_history[editIdx]) return;
  askConfirm("Xóa mốc sinh hiệu", `Xóa dữ liệu sinh hiệu lúc ${typeof formatDateTimeDDMMYYYY === "function" ? formatDateTimeDDMMYYYY(pt.vitals_history[editIdx].timestamp) : (pt.vitals_history[editIdx].timestamp || "-")}?`, () => {
    pushUndoSnapshot();
    pt.vitals_history.splice(editIdx, 1);
    saveDb(pt.id);
    closeModal();
    renderWardList();
    renderPatientWorkspace();
    showToast("Đã xóa mốc sinh hiệu");
  }, true);
}

function openAddProblemModal() {
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header"><strong>Thêm vấn đề lâm sàng</strong><button class="btn-sm" onclick="closeModal()">Đóng</button></div>
    <label>Tên vấn đề</label>
    <input type="text" id="prbTitle" placeholder="VD: Hạ Natri máu / Nhiễm trùng tiểu..." />
    <div class="grid-2" style="margin-top:8px;">
      <div><label>Trạng thái</label><select id="prbStatus"><option>Đang xử trí</option><option>Theo dõi sát</option><option>Ổn định</option></select></div>
      <div><label>Diễn tiến</label><select id="prbTrend"><option>Không đổi</option><option>Đỡ</option><option>Nặng hơn</option></select></div>
    </div>
    <div style="margin-top:8px;"><label>Mục tiêu điều trị</label><input type="text" id="prbTarget" placeholder="VD: Na+ > 132 mmol/L" /></div>
    <div style="margin-top:12px;"><button class="btn-primary" style="width:100%;" onclick="saveNewProblem()">Lưu vấn đề</button></div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveNewProblem() {
  const title = document.getElementById("prbTitle").value.trim();
  if (!title) return alert("Nhập tên vấn đề.");
  const pt = getCurrentPatient();
  pushUndoSnapshot();
  pt.problems = pt.problems || [];
  pt.problems.push({
    id: "PRB-" + Date.now(),
    title,
    status: document.getElementById("prbStatus").value,
    trend: document.getElementById("prbTrend").value,
    target: document.getElementById("prbTarget").value.trim(),
    note: ""
  });
  saveDb(pt.id);
  closeModal();
  renderPatientWorkspace();
}

function openEditProblemModal(idx) {
  const pt = getCurrentPatient();
  const prb = pt.problems[idx];
  if (!prb) return;
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header"><strong>Sửa vấn đề lâm sàng</strong><button class="btn-sm" onclick="closeModal()">Đóng</button></div>
    <label>Tên vấn đề</label><input type="text" id="edtPrbTitle" value="${prb.title}" />
    <div class="grid-2" style="margin-top:8px;">
      <div><label>Trạng thái</label><select id="edtPrbStatus"><option ${prb.status==="Đang xử trí"?"selected":""}>Đang xử trí</option><option ${prb.status==="Theo dõi sát"?"selected":""}>Theo dõi sát</option><option ${prb.status==="Ổn định"?"selected":""}>Ổn định</option></select></div>
      <div><label>Diễn tiến</label><select id="edtPrbTrend"><option ${prb.trend==="Đỡ"?"selected":""}>Đỡ</option><option ${prb.trend==="Không đổi"?"selected":""}>Không đổi</option><option ${prb.trend==="Nặng hơn"?"selected":""}>Nặng hơn</option></select></div>
    </div>
    <div style="margin-top:8px;"><label>Mục tiêu</label><input type="text" id="edtPrbTarget" value="${prb.target || ""}" /></div>
    <div style="margin-top:8px;"><label>Ghi chú</label><input type="text" id="edtPrbNote" value="${prb.note || ""}" /></div>
    <div style="margin-top:12px;"><button class="btn-primary" style="width:100%;" onclick="saveEditedProblem(${idx})">Lưu thay đổi</button></div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveEditedProblem(idx) {
  const pt = getCurrentPatient();
  const prb = pt.problems[idx];
  if (!prb) return;
  const title = document.getElementById("edtPrbTitle").value.trim();
  if (!title) return alert("Nhập tên vấn đề.");
  askConfirm("Lưu thay đổi vấn đề", `Cập nhật vấn đề "${title}"?`, () => {
    pushUndoSnapshot();
    prb.title = title;
    prb.status = document.getElementById("edtPrbStatus").value;
    prb.trend = document.getElementById("edtPrbTrend").value;
    prb.target = document.getElementById("edtPrbTarget").value.trim();
    prb.note = document.getElementById("edtPrbNote").value.trim();
    saveDb(pt.id);
    closeModal();
    renderPatientWorkspace();
  });
}

function deleteProblemWithConfirm(idx) {
  const pt = getCurrentPatient();
  const prb = pt.problems[idx];
  if (!prb) return;
  askConfirm("Xóa vấn đề lâm sàng", `Xóa vấn đề "${prb.title}" khỏi hồ sơ?`, () => {
    pushUndoSnapshot();
    pt.problems.splice(idx, 1);
    saveDb(pt.id);
    renderPatientWorkspace();
  }, true);
}

function editHandoverNote() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header"><strong>Bàn giao ca &amp; Mục tiêu</strong><button class="btn-sm" onclick="closeModal()">Đóng</button></div>
    <textarea id="edtHandoverTa">${pt.handover_note || ""}</textarea>
    <div style="margin-top:12px;"><button class="btn-primary" style="width:100%;" onclick="saveHandoverNote()">Lưu bàn giao</button></div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveHandoverNote() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const val = document.getElementById("edtHandoverTa").value.trim();
  askConfirm("Lưu ghi chú bàn giao ca", "Cập nhật nội dung bàn giao ca & mục tiêu?", () => {
    pushUndoSnapshot();
    pt.handover_note = val;
    saveDb(pt.id);
    closeModal();
    renderOverviewSection(pt);
  });
}

function openArchiveModal() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const today = getLocalDateStr();
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header"><strong>Kết hồ sơ / Chuyển lưu trữ — ${pt.display_name}</strong><button class="btn-sm" onclick="closeModal()">Đóng</button></div>
    <div class="grid-2">
      <div><label>Ngày kết thúc</label><input type="date" id="arcDate" value="${today}" /></div>
      <div>
        <label>Tình trạng ra viện / kết thúc</label>
        <select id="arcOutcome">
          <option value="Ổn định / Ra viện">Ổn định / Ra viện</option>
          <option value="Chuyển viện / Chuyển khoa">Chuyển viện / Chuyển khoa</option>
          <option value="Xin về / Chăm sóc giảm nhẹ">Xin về / Chăm sóc giảm nhẹ</option>
          <option value="Tử vong">Tử vong</option>
        </select>
      </div>
    </div>
    <div style="margin-top:8px;"><label>Tóm tắt diễn tiến &amp; dặn dò</label><textarea id="arcNote"></textarea></div>
    <div style="margin-top:12px;"><button class="btn-danger" style="width:100%;" onclick="confirmArchivePatient()">Xác nhận kết hồ sơ</button></div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function confirmArchivePatient() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const endDate = document.getElementById("arcDate").value;
  const outcome = document.getElementById("arcOutcome").value;
  const summaryNote = document.getElementById("arcNote").value.trim();

  askConfirm("Xác nhận kết hồ sơ bệnh nhân", `Chuyển hồ sơ của ${pt.display_name} (${outcome}) sang mục Lưu trữ?`, () => {
    pushUndoSnapshot();
    pt.status = "archived";
    pt.archive_summary = { endDate, outcome, summaryNote };
    saveDb(pt.id);
    closeModal();
    renderWardList();
    renderPatientWorkspace();
  }, true);
}

function reopenArchivedPatient(ptId) {
  const pt = db.patients.find(p => p.id === ptId);
  if (!pt) return;
  askConfirm("Mở lại hồ sơ điều trị", `Đưa hồ sơ của ${pt.display_name} trở lại danh sách Đang điều trị?`, () => {
    pushUndoSnapshot();
    pt.status = "active";
    saveDb(pt.id);
    renderWardList();
    renderPatientWorkspace();
  });
}

function deleteCurrentPatientWithConfirm() {
  const pt = getCurrentPatient();
  if (!pt) return;
  askConfirm(
    "Xóa vĩnh viễn hồ sơ bệnh nhân",
    `Bạn có chắc chắn muốn xóa hồ sơ của ${pt.display_name} (${pt.code || pt.id}, ${pt.room_bed || ""})? Bạn có thể bấm Undo ngay sau nếu cần.`,
    () => {
      pushUndoSnapshot();
      recordDeletedPatientTombstone(pt.id);
      deletePatientDocumentFromFirestore(pt.id);
      db.patients = db.patients.filter(p => p.id !== pt.id);
      if (uiState.selectedPatientId === pt.id) {
        uiState.selectedPatientId = db.patients[0]?.id || null;
      }
      saveDb();
      closeModal();
      renderWardList();
      renderPatientWorkspace();
    },
    true
  );
}

function deleteAllPatientsWithConfirm() {
  if (!db.patients || db.patients.length === 0) {
    return alert("Hiện không có hồ sơ bệnh nhân nào để xóa.");
  }
  askConfirm(
    "Xóa toàn bộ hồ sơ bệnh nhân",
    `Cảnh báo: Thao tác này sẽ xóa toàn bộ ${db.patients.length} hồ sơ bệnh nhân hiện có. Tiếp tục?`,
    () => {
      pushUndoSnapshot();
      (db.patients || []).forEach(p => {
        if (p && p.id) {
          recordDeletedPatientTombstone(p.id);
          deletePatientDocumentFromFirestore(p.id);
        }
      });
      db.patients = [];
      uiState.selectedPatientId = null;
      saveDb();
      renderWardList();
      renderPatientWorkspace();
    },
    true
  );
}

function closeModal() {
  closeAllFocusAc();
  const wasStandaloneTools = !!uiState.isStandaloneToolsMode;
  uiState.isStandaloneToolsMode = false;
  const backdrop = document.getElementById("modalBackdrop");
  if (backdrop) backdrop.classList.remove("open");
  const modalContent = document.getElementById("modalContent");
  if (modalContent) modalContent.innerHTML = "";
  if (wasStandaloneTools && uiState.activeSection === "tools") {
    const pt = getCurrentPatient();
    if (pt) renderToolsSection(pt);
  }
}


/* ==========================================================================
   17. TABLET/DESKTOP WARD PANE COLLAPSE TOGGLE
   ========================================================================== */
function applyWardPaneCollapsedState(collapsed) {
  document.documentElement.setAttribute("data-ward-collapsed", collapsed ? "1" : "0");
  const shell = document.getElementById("appShell");
  const btn = document.getElementById("btnToggleWardPane");
  if (shell) shell.classList.toggle("ward-collapsed", !!collapsed);
  if (btn) {
    btn.textContent = collapsed ? "☰ Hiện DS" : "☰ Ẩn DS";
    btn.title = collapsed ? "Hiện danh sách bệnh nhân" : "Ẩn danh sách bệnh nhân";
  }
}

function toggleWardPane(forceState) {
  const shell = document.getElementById("appShell");
  if (!shell) return;
  const next = typeof forceState === "boolean"
    ? forceState
    : !shell.classList.contains("ward-collapsed");
  applyWardPaneCollapsedState(next);
  try { localStorage.setItem("ward_pane_collapsed", next ? "1" : "0"); } catch (_) {}
}

document.addEventListener("DOMContentLoaded", () => {
  try {
    if (localStorage.getItem("ward_pane_collapsed") === "1") {
      applyWardPaneCollapsedState(true);
    }
  } catch (_) {}
});

/* =====================================================================
 * NGUY CƠ NỘI VIỆN TRONG PHIẾU ĐI BUỒNG (6 MỤC + MODULE NHIỄM TRÙNG)
 * ===================================================================== */
function getToolScoreBadgeHtml(pt, toolId, fallbackLabel = "Chưa chấm") {
  if (!pt) return `<span class="badge">${fallbackLabel}</span>`;
  const asm = getLatestAssessmentForTool(pt, toolId);
  if (!asm) return `<span class="badge">${fallbackLabel}</span>`;
  const txt = escapeHtmlBasic(asm.scoreText || `${asm.score ?? ""}đ`);
  return `<span class="badge ${asm.isAbnormal ? "badge-danger" : "badge-ok"}">${txt}</span>`;
}

function openDualRiskToolPicker(title, options) {
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>${escapeHtmlBasic(title)}</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div style="display:flex; flex-direction:column; gap:8px; padding:4px 0;">
      ${options.map(o => `
        <button type="button" class="btn-sm" style="text-align:left; padding:12px; display:flex; justify-content:space-between; align-items:center; width:100%;" onclick="${o.action}">
          <div>
            <div style="font-weight:700; font-size:14px; color:#0b2545;">${escapeHtmlBasic(o.label)}</div>
            ${o.desc ? `<div class="muted" style="font-size:12px; font-weight:400; margin-top:2px;">${escapeHtmlBasic(o.desc)}</div>` : ""}
          </div>
          <span style="color:#64748b; font-size:16px; font-weight:700;">›</span>
        </button>
      `).join("")}
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function addRoundNextLabToDetail() {
  const inp = document.getElementById("rndNextLabsCustom");
  const area = document.getElementById("rndNextLabsDetail");
  if (!inp || !area) return;
  const val = (inp.value || "").trim();
  if (!val) return;
  const cur = (area.value || "").trim();
  area.value = cur ? `${cur}\n${val}` : val;
  inp.value = "";
  if (typeof hideMobileKeyboard === "function") hideMobileKeyboard(inp);
  showToast("Đã đẩy CLS xuống ô chi tiết");
}

function renderRoundInpatientRiskPanel(pt) {
  const box = document.getElementById("roundInpatientRiskBox");
  if (!box) return;
  const infSaved = pt && pt.last_infection_summary
    ? `<span class="badge badge-warn">${escapeHtmlBasic(pt.last_infection_summary)}</span>`
    : `<span class="muted" style="font-size:12px;">Chưa đánh giá</span>`;
  const puCount = pt && Array.isArray(pt.pressure_ulcers) ? pt.pressure_ulcers.length : 0;
  const puBadge = puCount > 0 ? `<span class="badge badge-danger">${puCount} vị trí</span>` : "";

  box.innerHTML = `
    <div class="risk-flat-list">
      <div class="risk-flat-row" onclick="openDualRiskToolPicker('1. Tổn thương tì đè — Chọn công cụ', [{label:'Thang điểm BRADEN', desc:'Chấm điểm nguy cơ loét tì đè (6–23 điểm)', action:&quot;openToolEvaluatorModal('ger_braden_scale')&quot;}, {label:'Mô tả tổn thương tì đè', desc:'Xem, thêm vị trí & cập nhật tiến triển loét', action:&quot;openPressureUlcerModal()&quot;}])">
        <span class="risk-flat-title">1. Tổn thương tì đè</span>
        <div class="risk-flat-right">
          ${getToolScoreBadgeHtml(pt, "ger_braden_scale", "Chưa Braden")}${puBadge}
          <span class="risk-flat-chevron">›</span>
        </div>
      </div>

      <div class="risk-flat-row" onclick="openInfectionProtocolModal()">
        <span class="risk-flat-title">2. Nhiễm trùng</span>
        <div class="risk-flat-right">
          ${infSaved}
          <span class="risk-flat-chevron">›</span>
        </div>
      </div>

      <div class="risk-flat-row" onclick="openToolEvaluatorModal('ger_mna_sf')">
        <span class="risk-flat-title">3. Suy dinh dưỡng (MNA-SF)</span>
        <div class="risk-flat-right">
          ${getToolScoreBadgeHtml(pt, "ger_mna_sf", "Chưa chấm")}
          <span class="risk-flat-chevron">›</span>
        </div>
      </div>

      <div class="risk-flat-row" onclick="openDualRiskToolPicker('4. Té ngã — Chọn công cụ', [{label:'Johns Hopkins FRAT (chuẩn 2007)', desc:'Đánh giá nguy cơ té ngã nội trú (0–5 thấp, 6–13 TB, ≥14 cao)', action:&quot;openToolEvaluatorModal('ger_jh_frat_standard')&quot;}, {label:'Nghiệm pháp TUG (Timed Up and Go)', desc:'Đứng dậy đi 3m, quay lại ngồi (≥12 giây: tăng nguy cơ)', action:&quot;openToolEvaluatorModal('ger_tug_test')&quot;}])">
        <span class="risk-flat-title">4. Té ngã (FRAT / TUG)</span>
        <div class="risk-flat-right">
          ${getToolScoreBadgeHtml(pt, "ger_jh_frat_standard", "FRAT:–")}${getToolScoreBadgeHtml(pt, "ger_tug_test", "TUG:–")}
          <span class="risk-flat-chevron">›</span>
        </div>
      </div>

      <div class="risk-flat-row" onclick="openDualRiskToolPicker('5. Thuyên tắc & Xuất huyết — Chọn công cụ', [{label:'Thang điểm PADUA', desc:'Đánh giá nguy cơ huyết khối tĩnh mạch nội khoa (VTE)', action:&quot;openToolEvaluatorModal('vte_padua_score')&quot;}, {label:'Thang điểm IMPROVE', desc:'Đánh giá nguy cơ chảy máu khi dự phòng VTE', action:&quot;openToolEvaluatorModal('vte_improve_bleed_score')&quot;}])">
        <span class="risk-flat-title">5. Thuyên tắc và xuất huyết</span>
        <div class="risk-flat-right">
          ${getToolScoreBadgeHtml(pt, "vte_padua_score", "P:–")}${getToolScoreBadgeHtml(pt, "vte_improve_bleed_score", "I:–")}
          <span class="risk-flat-chevron">›</span>
        </div>
      </div>

      <div class="risk-flat-row" onclick="openDualRiskToolPicker('6. Tiên lượng sống — Chọn công cụ', [{label:'Thang điểm PPSv2 (0–100%)', desc:'Tiên lượng sống theo tuần–tháng (ung bướu / giảm nhẹ)', action:&quot;openToolEvaluatorModal('onco_pps_scale')&quot;}, {label:'Dấu hiệu Sắp tử vong (Hui 2014–2015)', desc:'Mạch quay, thở hàm dưới, không nhắm kín mắt (24–72 giờ)', action:&quot;openToolEvaluatorModal('onco_hui_impending_death')&quot;}])">
        <span class="risk-flat-title">6. Tiên lượng sống (PPS / Hui)</span>
        <div class="risk-flat-right">
          ${getToolScoreBadgeHtml(pt, "onco_pps_scale", "PPS:–")}${getToolScoreBadgeHtml(pt, "onco_hui_impending_death", "Hui:–")}
          <span class="risk-flat-chevron">›</span>
        </div>
      </div>
    </div>
  `;
}

function openPressureUlcerModal() {
  const pt = getCurrentPatient();
  if (!pt) return alert("Vui lòng chọn bệnh nhân trước.");
  if (!Array.isArray(pt.pressure_ulcers)) pt.pressure_ulcers = [];
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Mô tả tổn thương tì đè (${pt.pressure_ulcers.length} vị trí)</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px; flex-wrap:wrap;">
      <span class="muted" style="font-size:12px;">Đồng bộ trực tiếp với Bệnh án &amp; Phiếu đi buồng.</span>
      <div style="display:flex; gap:6px;">
        <button type="button" class="btn-xs" onclick="ptAddPuAndRefreshModal()">+ Thêm vị trí</button>
        <button type="button" class="btn-xs btn-primary" onclick="savePressureUlcerAssessment(false); closeModal(); renderRoundPressureUlcerEditor(getCurrentPatient()); renderRoundInpatientRiskPanel(getCurrentPatient());">Lưu &amp; Đóng</button>
      </div>
    </div>
    <div id="modalPuListWrap">
      ${pt.pressure_ulcers.length ? renderPressureUlcerCardsHtml(pt.pressure_ulcers, "rnd_pu") : `<div class="muted">Chưa có tổn thương tì đè. Bấm <b>+ Thêm vị trí</b> để bắt đầu mô tả.</div>`}
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function ptAddPuAndRefreshModal() {
  const pt = getCurrentPatient();
  if (!pt) return;
  pt.has_pressure_ulcer = true;
  if (typeof addPressureUlcerSite === "function") addPressureUlcerSite();
  openPressureUlcerModal();
}

function openInfectionProtocolModal(siteIdArg, subtypeIdArg) {
  const pack = (typeof DEFAULT_INFECTION_PROTOCOLS !== "undefined" && DEFAULT_INFECTION_PROTOCOLS?.infection_sites)
    ? DEFAULT_INFECTION_PROTOCOLS
    : { infection_sites: [] };
  const sites = pack.infection_sites || [];
  if (!sites.length) return alert("Chưa có dữ liệu phác đồ nhiễm trùng.");

  const curSiteId = siteIdArg || uiState.activeInfectionSiteId || sites[0].site_id;
  uiState.activeInfectionSiteId = curSiteId;
  const site = sites.find(s => s.site_id === curSiteId) || sites[0];

  const subtypes = site.subtypes || [];
  const curSubId = (subtypeIdArg && subtypes.some(st => st.subtype_id === subtypeIdArg))
    ? subtypeIdArg
    : (subtypes[0]?.subtype_id || "");
  const subtype = subtypes.find(st => st.subtype_id === curSubId) || subtypes[0];

  const renderRegimens = (list, title, bg) => `
    <div style="background:${bg}; border:1px solid var(--border); border-radius:9px; padding:8px;">
      <div style="font-weight:700; font-size:12.5px; color:#0b2545; margin-bottom:6px;">${title}</div>
      ${(list || []).map(r => `
        <div style="background:#fff; border:1px solid var(--border); border-radius:8px; padding:7px; margin-bottom:6px;">
          <div style="font-weight:700; font-size:12.5px; color:#0f172a;">
            ${r.preferred ? `<span class="badge badge-ok" style="margin-right:4px;">Ưu tiên</span>` : ""}${escapeHtmlBasic(r.label)}
          </div>
          <ul style="margin:4px 0 4px 16px; padding:0; font-size:12px;">
            ${(r.drugs || []).map(d => `<li><strong>${escapeHtmlBasic(d.name)}</strong>: ${escapeHtmlBasic(d.dose)} (${escapeHtmlBasic(d.route)}, ${escapeHtmlBasic(d.frequency)})</li>`).join("")}
          </ul>
          <div class="muted" style="font-size:11.5px;"><strong>Thời gian:</strong> ${escapeHtmlBasic(r.duration || "Theo lâm sàng")}</div>
          ${r.notes ? `<div class="muted" style="font-size:11.5px; margin-top:2px;">${escapeHtmlBasic(r.notes)}</div>` : ""}
        </div>
      `).join("")}
    </div>
  `;

  const scoreBtns = (site.recommended_scores || []).map(sc => {
    const toolObj = (rulePack.clinicalTools || []).find(x => x.id === sc.tool_id);
    const clickJs = toolObj && toolObj.type === "interactive_modal" && toolObj.modalFn
      ? toolObj.modalFn
      : `openToolEvaluatorModal('${escapeHtmlBasic(sc.tool_id)}')`;
    return `<button type="button" class="btn-xs" onclick="${clickJs}" title="${escapeHtmlBasic(sc.purpose || "")}">${escapeHtmlBasic(sc.label)}</button>`;
  }).join("");

  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Đánh giá Nhiễm trùng &amp; Kháng sinh kinh nghiệm (BYT &amp; Quốc tế)</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>

    <div class="grid-2" style="margin-bottom:8px;">
      <div>
        <label>1. Chọn vị trí nhiễm trùng</label>
        <select id="infSiteSelect" onchange="openInfectionProtocolModal(this.value, '')">
          ${sites.map(s => `<option value="${escapeHtmlBasic(s.site_id)}" ${s.site_id === site.site_id ? "selected" : ""}>${escapeHtmlBasic(s.label)}</option>`).join("")}
        </select>
      </div>
      <div>
        <label>2. Chọn bệnh cảnh / phân độ</label>
        <select id="infSubtypeSelect" onchange="openInfectionProtocolModal('${escapeHtmlBasic(site.site_id)}', this.value)">
          ${subtypes.map(st => `<option value="${escapeHtmlBasic(st.subtype_id)}" ${st.subtype_id === subtype?.subtype_id ? "selected" : ""}>${escapeHtmlBasic(st.label)}</option>`).join("")}
        </select>
      </div>
    </div>

    <div style="margin-bottom:8px; padding:8px; background:#eff6ff; border:1px solid #bfdbfe; border-radius:9px;">
      <div style="font-weight:700; font-size:12.5px; color:#1e40af; margin-bottom:5px;">3. Thang điểm gợi ý (bấm để mở chấm trực tiếp)</div>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">${scoreBtns}</div>
    </div>

    <div style="margin-bottom:8px; padding:8px; background:#fffbeb; border:1px solid #fde68a; border-radius:9px;">
      <div style="font-weight:700; font-size:12.5px; color:#92400e; margin-bottom:5px;">4. Yếu tố nguy cơ vi khuẩn đa kháng (MDR) theo Bộ Y tế</div>
      <div style="display:flex; flex-direction:column; gap:4px;">
        ${(site.mdr_risk_factors_byt || []).map((f, i) => `
          <label style="display:flex; gap:6px; align-items:flex-start; font-size:12px; margin:0; cursor:pointer;">
            <input type="checkbox" class="inf-mdr-chk" data-target="${escapeHtmlBasic(f.target || "")}" style="width:auto; min-height:auto; margin-top:2px;" />
            <span>${escapeHtmlBasic(f.label)} <span class="badge" style="font-size:10px;">${escapeHtmlBasic(f.target || "MDR")}</span></span>
          </label>
        `).join("")}
      </div>
    </div>

    ${subtype ? `
      <div class="inf-grid-2" style="margin-bottom:8px;">
        ${renderRegimens(subtype.empiric_antibiotics_byt, "5A. Kháng sinh theo phác đồ Bộ Y tế (liều chuẩn người lớn)", "#f0fdf4")}
        ${renderRegimens(subtype.empiric_antibiotics_international, "5B. Kháng sinh theo phác đồ Quốc tế (liều chuẩn người lớn)", "#f8fafc")}
      </div>
    ` : ""}

    ${site.key_differences_note ? `<div class="muted" style="font-size:11.5px; padding:6px 8px; background:#f1f5f9; border-radius:8px; margin-bottom:8px;"><strong>Lưu ý lâm sàng:</strong> ${escapeHtmlBasic(site.key_differences_note)}</div>` : ""}

    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
      <span class="muted" style="font-size:11px;">Liều chuẩn người lớn, chưa chỉnh liều suy thận/suy gan.</span>
      <button type="button" class="btn-sm btn-primary" onclick="insertInfectionSummaryToRound('${escapeHtmlBasic(site.site_id)}', '${escapeHtmlBasic(subtype?.subtype_id || "")}')">+ Lưu &amp; Chèn vào Kế hoạch bàn giao</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function insertInfectionSummaryToRound(siteId, subtypeId) {
  const pt = getCurrentPatient();
  const pack = (typeof DEFAULT_INFECTION_PROTOCOLS !== "undefined" && DEFAULT_INFECTION_PROTOCOLS?.infection_sites)
    ? DEFAULT_INFECTION_PROTOCOLS
    : { infection_sites: [] };
  const site = (pack.infection_sites || []).find(s => s.site_id === siteId);
  const subtype = site ? (site.subtypes || []).find(st => st.subtype_id === subtypeId) : null;
  if (!site) return;

  const mdrChecked = Array.from(document.querySelectorAll(".inf-mdr-chk:checked")).length;
  const line = `[Nhiễm trùng] ${site.label}${subtype ? " — " + subtype.label : ""} | Nguy cơ MDR: ${mdrChecked > 0 ? mdrChecked + " yếu tố" : "Chưa ghi nhận"}`;
  if (pt) {
    pt.last_infection_summary = `${site.label.split("(")[0].trim()}${mdrChecked > 0 ? ` (MDR: ${mdrChecked})` : ""}`;
    const handoverEl = document.getElementById("rndHandoverInput");
    if (handoverEl) {
      handoverEl.value = handoverEl.value.trim() ? `${handoverEl.value.trim()}
${line}` : line;
    }
    saveDb(pt.id);
    renderRoundInpatientRiskPanel(pt);
  }
  closeModal();
  showToast("Đã lưu đánh giá nhiễm trùng & chèn vào bàn giao");
}
