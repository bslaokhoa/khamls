/* ==========================================================================
   9. RENDERING: PATIENT WORKSPACE & OVERVIEW
   ========================================================================== */
function renderPatientWorkspace() {
  const pt = getCurrentPatient();
  if (!pt) {
    document.getElementById("emptyDetailState").style.display = "block";
    document.getElementById("patientWorkspace").style.display = "none";
    enhanceAllInputsWithClearAndSuggest();
    return;
  }
  ensureCurrentDiagnoses(pt);
  document.getElementById("emptyDetailState").style.display = "none";
  document.getElementById("patientWorkspace").style.display = "block";
  const hdrActions = document.getElementById("overviewOnlyHeaderActions");
  if (hdrActions) hdrActions.style.display = (uiState.activeSection === "overview") ? "" : "none";

  document.getElementById("ptRoomBadge").textContent = pt.room_bed || "Nội trú";
  document.getElementById("ptTitleName").textContent = `${pt.display_name} (${pt.age}T - ${pt.sex})`;

  const acMap = {
    high: ["Theo dõi sát", "badge-danger"],
    medium: ["Cần lưu ý", "badge-warn"],
    low: ["Ổn định", "badge-ok"]
  };
  const [acText, acClass] = acMap[pt.acuity_level] || ["Theo dõi", "badge"];
  const acEl = document.getElementById("ptAcuityBadge");
  acEl.textContent = acText;
  acEl.className = `badge ${acClass}`;

  const allergyEl = document.getElementById("ptAllergyBanner");
  allergyEl.innerHTML = (pt.allergies && pt.allergies.length)
    ? `<span class="badge badge-danger">DỊ ỨNG: ${escapeHtml(pt.allergies.join(", "))}</span>`
    : `<span class="muted">Dị ứng: Chưa ghi nhận</span>`;

  const btnArch = document.getElementById("btnArchivePatient");
  if (pt.status === "archived") {
    btnArch.textContent = "Mở lại";
    btnArch.className = "btn-primary btn-sm";
    btnArch.onclick = () => reopenArchivedPatient(pt.id);
  } else {
    btnArch.textContent = "Kết hồ sơ";
    btnArch.className = "btn-danger btn-sm";
    btnArch.onclick = () => openArchiveModal();
  }

  if (uiState.activeSection === "overview") renderOverviewSection(pt);
  if (uiState.activeSection === "intake") renderIntakeSection(pt);
  if (uiState.activeSection === "labs") renderLabsSection(pt);
  if (uiState.activeSection === "orders") renderOrdersSection(pt);
  if (uiState.activeSection === "tools") renderToolsSection(pt);
  if (uiState.activeSection === "round") renderRoundSection(pt);
  if (uiState.activeSection === "repository") renderRepositorySection();

  enhanceAllInputsWithClearAndSuggest();
}

/* --- SECTION 1: OVERVIEW --- */
function renderOverviewSection(pt) {
  const dxBox = document.getElementById("overviewDiagnosisBox");
  const curDxs = getEffectiveCurrentDiagnoses(pt);
  if (dxBox) {
    if (!curDxs.length) {
      dxBox.innerHTML = `<div class="muted">Chưa có chẩn đoán hiện tại. Bấm <b>+ Cập nhật chẩn đoán</b> để thêm chẩn đoán.</div>`;
    } else {
      dxBox.innerHTML = `
        <div id="overviewDxSortableList" class="dx-line-list">
          ${curDxs.map((d, i) => `
            <div class="dx-line-item" data-dx-idx="${i}">
              <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
                <span class="dx-drag-handle" title="Ấn giữ và kéo để đổi thứ tự">☰</span>
                <span style="font-size:14.5px; font-weight:700; color:#0b2545;">${i + 1}. ${escapeHtml(formatDiagnosisLineText(d))}</span>
              </div>
            </div>
          `).join("")}
        </div>
      `;
      bindDiagnosisReorderHandlers(
        document.getElementById("overviewDxSortableList"),
        () => ensureCurrentDiagnoses(pt),
        () => { saveDb(pt.id); renderWardList(); renderPatientWorkspace(); }
      );
    }
  }

  const v = (pt.vitals_history && pt.vitals_history[0]) || null;
  const vGrid = document.getElementById("overviewVitalsGrid");
  if (!v) {
    vGrid.innerHTML = `<div class="muted" style="grid-column:1/-1;">Chưa có dữ liệu sinh hiệu.</div>`;
  } else {
    const netIo = (Number(v.fluidIn || 0) - Number(v.fluidOut || 0));
    const items = [
      { key: "hr", label: "Mạch", val: v.hr, unit: "ck/ph", abn: v.hr > 100 || v.hr < 55 },
      { key: "bp", label: "Huyết áp", val: `${v.sbp}/${v.dbp}`, unit: "mmHg", abn: v.sbp >= 140 || v.sbp < 90 },
      { key: "spo2", label: "SpO2", val: `${v.spo2}%`, unit: "", abn: v.spo2 < 94 },
      { key: "rr", label: "Nhịp thở", val: v.rr, unit: "l/ph", abn: v.rr > 22 },
      { key: "temp", label: "Nhiệt độ", val: `${v.temp}°C`, unit: "", abn: v.temp >= 38.0 },
      { key: "weight", label: "Cân nặng", val: v.weight || "-", unit: "kg", abn: false },
      { key: "io", label: "Dịch Vào/Ra", val: `${v.fluidIn || 0}/${v.fluidOut || 0}`, unit: `(${netIo >= 0 ? "+" : ""}${netIo}ml)`, abn: false }
    ];
    vGrid.innerHTML = `
      <div class="muted" style="grid-column:1/-1; font-size:12px;">Ghi nhận lúc: <b>${typeof formatDateTimeDDMMYYYY === "function" ? formatDateTimeDDMMYYYY(v.timestamp) : (v.timestamp || "-")}</b></div>
      ${items.map(it => `
        <div class="vital-box ${it.abn ? "abnormal" : ""}" data-vital-key="${it.key}" style="cursor:pointer; user-select:none;" title="Chạm để xem biểu đồ • Ấn giữ để sửa sinh hiệu">
          <div class="vital-label"><span>${it.label}</span><span style="font-size:10px; opacity:0.7;">📊</span></div>
          <div class="vital-val">${it.val} <span class="vital-unit">${it.unit}</span></div>
        </div>
      `).join("")}
    `;
    vGrid.querySelectorAll("[data-vital-key]").forEach(el => {
      const key = el.dataset.vitalKey;
      let timer = null;
      let longPressed = false;
      let moved = false;
      let startX = 0;
      let startY = 0;

      const clearTimer = () => {
        el.classList.remove("pressing");
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      };

      el.addEventListener("pointerdown", (e) => {
        if (e.button && e.button !== 0) return;
        longPressed = false;
        moved = false;
        startX = e.clientX || 0;
        startY = e.clientY || 0;
        el.classList.add("pressing");
        timer = setTimeout(() => {
          longPressed = true;
          el.classList.remove("pressing");
          if (navigator.vibrate) navigator.vibrate(25);
          openVitalsModal(0);
        }, 450);
      });

      el.addEventListener("pointermove", (e) => {
        if (!timer) return;
        if (Math.abs((e.clientX || 0) - startX) > 10 || Math.abs((e.clientY || 0) - startY) > 10) {
          moved = true;
          clearTimer();
        }
      });

      el.addEventListener("pointerup", () => {
        clearTimer();
        if (!longPressed && !moved) {
          openVitalTrendModal(key);
        }
      });

      el.addEventListener("pointerleave", clearTimer);
      el.addEventListener("pointercancel", clearTimer);
      el.addEventListener("contextmenu", e => e.preventDefault());
    });
  }

  const latestMap = getLatestLabMap(pt);
  const latestList = Object.values(latestMap);
  const selectedOvCodes = uiState.selectedOverviewLabCodes instanceof Set ? uiState.selectedOverviewLabCodes : new Set();
  const pinnedLabs = Array.from(selectedOvCodes).map(code => latestMap[code]).filter(Boolean);
  const pinnedCodeSet = new Set(pinnedLabs.map(x => x.code));
  const CBC_PRIMARY_ONLY = new Set(["WBC", "HGB", "PLT"]);
  const isSecondaryCbcItem = (it) => {
    const c = String(it?.code || "").toUpperCase();
    if (CBC_PRIMARY_ONLY.has(c)) return false;
    if (typeof CBC_CODES_ORDER !== "undefined" && CBC_CODES_ORDER.includes(c)) return true;
    const grp = typeof getNormalizedLabGroup === "function" ? getNormalizedLabGroup(it) : (it?.group || "");
    return grp === "Công thức máu";
  };
  const isSecondaryUrineItem = (it) => {
    const grp = typeof getNormalizedLabGroup === "function" ? getNormalizedLabGroup(it) : (it?.group || "");
    if (grp !== "Nước tiểu") return false;
    if (typeof getUrinePrimarySlotIndex === "function") return getUrinePrimarySlotIndex(it) === -1;
    return false;
  };
  const abnormalLabs = latestList.filter(item => isLabAbnormal(item) && !pinnedCodeSet.has(item.code) && !isSecondaryCbcItem(item) && !isSecondaryUrineItem(item));
  const topAbnormalLabs = abnormalLabs.slice(0, 5);
  const labsStrip = document.getElementById("overviewLabsStrip");

  const renderOvLabCard = (item, isPinned = false) => {
    const abn = isLabAbnormal(item);
    const meta = (rulePack.labCatalog || []).find(c => c.code === item.code);
    const num = parseFloat(String(item.value).replace(",", "."));
    let dirBadge = abn ? "!" : "BT";
    if (abn && meta && meta.isNumeric && !isNaN(num)) {
      if (meta.high !== undefined && num > meta.high) dirBadge = "↑ Cao";
      else if (meta.low !== undefined && num < meta.low) dirBadge = "↓ Thấp";
    }
    const refTxt = (meta && meta.isNumeric && meta.low !== undefined && meta.high !== undefined && meta.high < 900)
      ? `BT: ${meta.low}–${meta.high}` : (item.ref ? `BT: ${escapeHtml(item.ref)}` : "");
    const unitTxt = item.unit && item.unit !== "mô tả" ? escapeHtml(item.unit) : "";
    const cardStyle = abn
      ? ""
      : "background:#f8fafc; border-color:var(--border);";
    const badgeCls = abn ? "badge-danger" : "badge-ok";
    return `
      <div class="ov-abn-card" data-longpress-key="${escapeHtml(item.code)}" style="${cardStyle} cursor:pointer;" onclick="openSingleLabTrendModal('${escapeHtml(item.code)}')">
        <div class="ov-abn-top">
          <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:${abn ? "#991b1b" : "#0b2545"};">
            ${isPinned ? "📌 " : ""}${escapeHtml(item.name)}
          </span>
          <span class="badge ${badgeCls}" style="font-size:10px; padding:1px 5px; flex-shrink:0;">${dirBadge}</span>
        </div>
        <div class="ov-abn-val" style="color:${abn ? "" : "#0f172a"};">${escapeHtml(item.value)} <span style="font-size:11.5px; font-weight:500; color:var(--muted);">${unitTxt}</span></div>
        <div class="ov-abn-meta">
          <span>${refTxt}</span>
          <span>${escapeHtml(typeof formatDateDDMM === "function" ? formatDateDDMM(item.date) : (item.date || "").slice(5))}</span>
        </div>
      </div>
    `;
  };

  if (latestList.length === 0) {
    labsStrip.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <span class="muted">Chưa có kết quả CLS. <a href="javascript:void(0)" onclick="switchDetailSection('labs')">Nhập CLS</a></span>
        <button type="button" class="btn-xs" onclick="openOverviewLabPickerModal()">⚙ Chọn chỉ số</button>
      </div>
    `;
  } else if (pinnedLabs.length === 0 && abnormalLabs.length === 0) {
    labsStrip.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <span class="muted">CLS gần nhất: Chưa ghi nhận chỉ số bất thường (${latestList.length} chỉ số đã nhập).</span>
        <div style="display:flex; gap:6px; align-items:center;">
          <button type="button" class="btn-xs" onclick="openOverviewLabPickerModal()">⚙ Chọn chỉ số</button>
          <button class="btn-sm" onclick="switchDetailSection('labs')">Mở tab CLS</button>
        </div>
      </div>
    `;
  } else {
    const headerTitle = pinnedLabs.length > 0 && topAbnormalLabs.length > 0
      ? `📌 CLS theo dõi (${pinnedLabs.length}) &amp; ⚠ Bất thường (${topAbnormalLabs.length})`
      : (pinnedLabs.length > 0
        ? `📌 CLS theo dõi (${pinnedLabs.length} chỉ số đã chọn)`
        : `⚠ CLS bất thường (${topAbnormalLabs.length}/${abnormalLabs.length} chỉ số)`);
    const headerColor = topAbnormalLabs.length > 0 ? "#991b1b" : "#0b2545";
    labsStrip.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:8px; flex-wrap:wrap;">
        <span style="font-size:13px; font-weight:700; color:${headerColor};">
          ${headerTitle}
          <span class="muted" style="font-weight:400; font-size:12px;">• chạm xem biểu đồ</span>
        </span>
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          <button type="button" class="btn-xs" onclick="openOverviewLabPickerModal()">⚙ Chọn chỉ số${selectedOvCodes.size ? ` (${selectedOvCodes.size})` : ""}</button>
          <button class="btn-sm" onclick="switchDetailSection('labs')">Mở tab CLS</button>
        </div>
      </div>
      <div class="ov-abn-grid">
        ${pinnedLabs.map(item => renderOvLabCard(item, true)).join("")}
        ${topAbnormalLabs.map(item => renderOvLabCard(item, false)).join("")}
      </div>
    `;
    bindLongPressHandlers(labsStrip, openSingleLabTrendModal);
  }

  const abnToolsBox = document.getElementById("overviewAbnormalToolsBox");
  const abnormalAssessments = (pt.assessments || []).filter(a => a.isAbnormal);
  if (abnToolsBox) {
    if (abnormalAssessments.length === 0) {
      abnToolsBox.innerHTML = `<div class="muted">Chưa có kết quả bất thường nào được gắn từ Bộ công cụ.</div>`;
    } else {
      abnToolsBox.innerHTML = abnormalAssessments.map(a => `
        <div class="alert-box alert-danger" style="margin-bottom:6px; display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
          <div>
            <strong>${a.toolName}</strong> <span class="badge badge-danger">Bất thường</span>
            <div style="margin-top:3px;">${a.summary}</div>
            <div class="muted" style="font-size:11.5px; margin-top:2px;">Thời điểm: ${typeof formatDateTimeDDMMYYYY === "function" ? formatDateTimeDDMMYYYY(a.timestamp) : a.timestamp}</div>
          </div>
          <button class="btn-xs" onclick="detachAssessmentFromOverview('${a.id}')">Gỡ</button>
        </div>
      `).join("");
    }
  }

  const probContainer = document.getElementById("overviewProblemsTable");
  if (!pt.problems || pt.problems.length === 0) {
    probContainer.innerHTML = `<div class="muted">Chưa có vấn đề nào được lập.</div>`;
  } else {
    probContainer.innerHTML = pt.problems.map((prb, idx) => {
      const trBadge = prb.trend === "Nặng hơn" ? "badge-danger" : (prb.trend === "Đỡ" ? "badge-ok" : "badge-warn");
      return `
        <div class="prob-item">
          <div class="prob-top">
            <strong>${prb.title}</strong>
            <div style="display:flex; gap:5px; align-items:center;">
              <span class="badge ${trBadge}">${prb.trend}</span>
              <button class="btn-xs" onclick="openEditProblemModal(${idx})">Sửa</button>
              <button class="btn-xs" onclick="deleteProblemWithConfirm(${idx})">Xóa</button>
            </div>
          </div>
          <div style="margin-top:4px; font-size:13px;"><b>Mục tiêu:</b> ${prb.target || "-"}</div>
          ${prb.note ? `<div class="muted" style="margin-top:2px;">${prb.note}</div>` : ""}
        </div>
      `;
    }).join("");
  }

  const rs = ensureRoundState(pt);
  const symSummary = [
    ...(rs.admissionSymptoms || []),
    ...(rs.newSymptoms || []).map(s => `Mới: ${s}`)
  ];
  const fnObj = rs.functional || {};
  const fnSummary = [
    fnObj.appetiteText ? `Ăn uống: ${fnObj.appetiteText}` : "",
    fnObj.stoolText ? `Đại tiện: ${fnObj.stoolText}` : "",
    fnObj.urineText ? `Tiểu tiện: ${fnObj.urineText}` : "",
    fnObj.sleepText ? `Giấc ngủ/vận động: ${fnObj.sleepText}` : ""
  ].filter(Boolean);
  const organSummary = (rulePack.organSystems || [])
    .map(org => (rs.organDetails && rs.organDetails[org.system]) ? String(rs.organDetails[org.system]).trim() : "")
    .filter(Boolean);

  const hoEl = document.getElementById("overviewHandoverBox");
  const curStatusHtml = `
    <div style="margin-bottom:8px;">
      <strong>Triệu chứng hiện tại:</strong> ${symSummary.length ? symSummary.join(" • ") : `<span class="muted">Chưa ghi nhận</span>`}
    </div>
    ${fnSummary.length ? `<div style="margin-bottom:8px;"><strong>Sinh hoạt hiện tại:</strong> ${fnSummary.join(" • ")}</div>` : ""}
    ${organSummary.length ? `<div style="margin-bottom:8px;"><strong>Khám thực thể hiện tại:</strong><br/>${organSummary.map(p => `<div class="round-organ-para" style="margin-top:4px; margin-bottom:4px;">${p}</div>`).join("")}</div>` : ""}
    <div><strong>Bàn giao ca:</strong> ${pt.handover_note || "Chưa có ghi chú bàn giao ca."}</div>
  `;
  hoEl.innerHTML = curStatusHtml;
  if (pt.status === "archived" && pt.archive_summary) {
    hoEl.innerHTML = `
      <strong>Tóm tắt kết hồ sơ (${pt.archive_summary.endDate}):</strong> ${pt.archive_summary.outcome}<br/>
      <span class="muted">${pt.archive_summary.summaryNote || ""}</span>
    `;
  }
}

function detachAssessmentFromOverview(asmId) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const asm = (pt.assessments || []).find(a => a.id === asmId);
  if (!asm) return;
  askConfirm("Gỡ kết quả bất thường khỏi Tổng quan", `Gỡ kết quả "${asm.toolName}" khỏi Tổng quan?`, () => {
    pushUndoSnapshot();
    asm.isAbnormal = false;
    saveDb(pt.id);
    renderOverviewSection(pt);
    renderToolsSection(pt);
  });
}

/* ==========================================================================
   10. SECTION 2: MEDICAL RECORD
   ========================================================================== */
function setMedicalRecordMode(mode, sectionKey = null) {
  const nextMode = mode === "edit" ? "edit" : "view";
  if (uiState.medicalRecordMode === "edit" && nextMode === "view") {
    saveAllIntakeExamSilently(null, "");
  }
  uiState.medicalRecordMode = nextMode;
  uiState.medicalRecordEditSection = nextMode === "edit" ? (sectionKey || null) : null;
  const pt = getCurrentPatient();
  if (pt) {
    renderIntakeSection(pt);
    enhanceAllInputsWithClearAndSuggest();
  }
}

function ensureFunctionalFields(pt) {
  if (!pt) return {};
  pt.functional_baseline = pt.functional_baseline || {};
  const fb = pt.functional_baseline;
  if (fb.appetiteText === undefined) {
    if (Array.isArray(fb.items)) {
      const findByTitle = (kw) => fb.items.find(x => (x.title || "").toLowerCase().includes(kw));
      const fApp = findByTitle("ăn");
      const fStl = findByTitle("tiêu") || findByTitle("đại");
      const fUri = findByTitle("tiểu");
      const fSlp = findByTitle("ngủ");
      fb.appetiteText = fApp ? [...(fApp.selectedTags || []), fApp.detailNote].filter(Boolean).join(" — ") : "";
      fb.stoolText = fStl ? [...(fStl.selectedTags || []), fStl.detailNote].filter(Boolean).join(" — ") : "";
      fb.urineText = fUri ? [...(fUri.selectedTags || []), fUri.detailNote].filter(Boolean).join(" — ") : "";
      fb.sleepText = fSlp ? [...(fSlp.selectedTags || []), fSlp.detailNote].filter(Boolean).join(" — ") : "";
    } else {
      fb.appetiteText = [fb.appetite, fb.appetiteDetail].filter(Boolean).join(" — ");
      fb.stoolText = [...(fb.stoolChars || []), fb.flatus].filter(Boolean).join(" — ");
      fb.urineText = "";
      fb.sleepText = "";
    }
  }
  return fb;
}

function renderFunctionalItemsEditor(pt) {
  const container = document.getElementById("functionalItemsContainer");
  if (!container || !pt) return;
  const fb = ensureFunctionalFields(pt);

  container.innerHTML = `
    <div class="grid-2">
      <div>
        <label>Ăn uống &amp; Nuốt</label>
        <div class="ac-wrap">
          <input type="text" id="funcAppetiteInput" data-sug-ctx="func_appetite" value="${(fb.appetiteText || "").replace(/"/g, "&quot;")}" placeholder="VD: Ăn uống được, không sặc, không buồn nôn..."
            onfocus="openFocusAc('funcAppetiteInput', 'func_appetite')"
            oninput="openFocusAc('funcAppetiteInput', 'func_appetite')" />
        </div>
      </div>

      <div>
        <label>Đại tiện &amp; Trung tiện</label>
        <div class="ac-wrap">
          <input type="text" id="funcStoolInput" data-sug-ctx="func_stool" value="${(fb.stoolText || "").replace(/"/g, "&quot;")}" placeholder="VD: Phân vàng đóng khuôn, có trung tiện..."
            onfocus="openFocusAc('funcStoolInput', 'func_stool')"
            oninput="openFocusAc('funcStoolInput', 'func_stool')" />
        </div>
      </div>

      <div>
        <label>Tiểu tiện</label>
        <div class="ac-wrap">
          <input type="text" id="funcUrineInput" data-sug-ctx="func_urine" value="${(fb.urineText || "").replace(/"/g, "&quot;")}" placeholder="VD: Tiểu bình thường, nước tiểu vàng trong..."
            onfocus="openFocusAc('funcUrineInput', 'func_urine')"
            oninput="openFocusAc('funcUrineInput', 'func_urine')" />
        </div>
      </div>

      <div>
        <label>Giấc ngủ &amp; Vận động</label>
        <div class="ac-wrap">
          <input type="text" id="funcSleepInput" data-sug-ctx="func_sleep" value="${(fb.sleepText || "").replace(/"/g, "&quot;")}" placeholder="VD: Ngủ được, tự đi lại sinh hoạt..."
            onfocus="openFocusAc('funcSleepInput', 'func_sleep')"
            oninput="openFocusAc('funcSleepInput', 'func_sleep')" />
        </div>
      </div>
    </div>
  `;
  enhanceAllInputsWithClearAndSuggest(container);
  bindHistoryReorderHandlers(container, pt);
}

function bindHistoryReorderHandlers(containerEl, pt) {
  if (!containerEl || !pt) return;
  const items = Array.from(containerEl.querySelectorAll(".hist-item-card"));
  if (items.length < 2) return;

  items.forEach(itemEl => {
    const header = itemEl.querySelector(".hist-item-header") || itemEl;
    let holdTimer = null;
    let isDragging = false;
    let startIdx = Number(itemEl.dataset.histIdx);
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
      const allCards = Array.from(containerEl.querySelectorAll(".hist-item-card"));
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
      Array.from(containerEl.querySelectorAll(".hist-item-card")).forEach(c => {
        c.style.borderTop = "";
        c.style.borderBottom = "";
      });
      cleanup();
      if (wasDragging) {
        itemEl.dataset.justDragged = "1";
        setTimeout(() => { delete itemEl.dataset.justDragged; }, 80);
      }
      if (wasDragging && from !== to && !isNaN(from) && !isNaN(to)) {
        const ta = document.getElementById("txtOtherHistory");
        if (!ta) return;
        const lines = parseHistoryLinesList(ta.value);
        if (lines[from] !== undefined) {
          pushUndoSnapshot();
          const [moved] = lines.splice(from, 1);
          lines.splice(to, 0, moved);
          const joined = lines.join("\n");
          ta.value = joined;
          pt.history_tags = [];
          pt.other_history_text = joined;
          uiState.expandedHistoryIdx = null;
          saveDb(pt.id);
          renderHistoryItemsList(pt);
          renderMedicalRecordViewMode(pt);
          showToast("Đã cập nhật thứ tự tiền sử");
        }
      }
    };

    header.addEventListener("pointerdown", (e) => {
      if (e.target && e.target.closest("button, input, textarea, .hist-item-editor")) return;
      startIdx = Number(itemEl.dataset.histIdx);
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
      window.addEventListener("pointercancel", () => { if (!isDragging) cleanup(); }, { once: true });
    });
  });
}

function saveFunctionalBaseline() {
  const pt = getCurrentPatient();
  if (!pt) return;
  pushUndoSnapshot();
  const fb = ensureFunctionalFields(pt);
  fb.appetiteText = (document.getElementById("funcAppetiteInput")?.value || "").trim();
  fb.stoolText = (document.getElementById("funcStoolInput")?.value || "").trim();
  fb.urineText = (document.getElementById("funcUrineInput")?.value || "").trim();
  fb.sleepText = (document.getElementById("funcSleepInput")?.value || "").trim();
  saveDb(pt.id);
}

function buildCoherentMedicalRecordText(pt) {
  const lines = [];
  lines.push(`BỆNH ÁN LÚC NHẬP VIỆN — ${pt.display_name} (${pt.age} tuổi, ${pt.sex})`);
  lines.push(`Mã HS: ${pt.code || pt.id} | Buồng/Giường: ${pt.room_bed || "-"} | Ngày vào viện: ${typeof formatDateDDMM === "function" ? formatDateDDMM(pt.admission_date, true) : (pt.admission_date || "-")}`);
  const ccLabels = (rulePack.chiefComplaints || []).filter(c => (pt.chief_complaints || []).includes(c.code)).map(c => c.label);
  if (pt.custom_chief_complaint) ccLabels.push(pt.custom_chief_complaint);
  lines.push(`I. LÝ DO VÀO VIỆN: ${ccLabels.join("; ") || "Chưa ghi nhận"}`);
  if (pt.detailed_hpi) lines.push(`- Bệnh sử: ${pt.detailed_hpi}`);
  const histCombined = [
    ...(pt.history_tags || []).map(h => h.label),
    pt.other_history_text
  ].filter(Boolean).join("\n");
  if (histCombined) lines.push(`II. TIỀN SỬ:\n${histCombined}`);
  if (pt.diagnoses && pt.diagnoses.length) {
    lines.push("III. CHẨN ĐOÁN NHẬP VIỆN:");
    pt.diagnoses.forEach((d, i) => lines.push(`  ${i + 1}. ${formatDiagnosisLineText(d)}`));
  }
  return lines.join("\n");
}

function copyMedicalRecordSummary() {
  const pt = getCurrentPatient();
  if (!pt) return;
  copyTextToClipboard(buildCoherentMedicalRecordText(pt), "Đã sao chép tóm tắt bệnh án!");
}

function renderMedicalRecordViewMode(pt) {
  const viewBox = document.getElementById("intakeViewModeContainer");
  if (!viewBox || !pt) return;
  const ccList = (rulePack.chiefComplaints || []).filter(cc => (pt.chief_complaints || []).includes(cc.code)).map(c => c.label);
  if (pt.custom_chief_complaint) ccList.push(pt.custom_chief_complaint);
  const ccSummary = ccList.length ? ccList.join(" • ") : "Chưa ghi nhận lý do vào viện";

  const a7 = pt.cc_7_attributes || {};
  const attrPairs = [
    ["Vị trí", a7.location], ["Hướng lan", a7.radiation], ["Tính chất & Mức độ", a7.character],
    ["Hoàn cảnh khởi phát", a7.onset], ["Thời gian & Tần suất", a7.duration],
    ["Yếu tố tăng / giảm", a7.aggravatingRelieving], ["Triệu chứng kèm theo", a7.associated]
  ].filter(p => p[1] && String(p[1]).trim());

  const fb = ensureFunctionalFields(pt);
  const funcPairs = [
    ["Ăn uống & Nuốt", fb.appetiteText],
    ["Đại tiện & Trung tiện", fb.stoolText],
    ["Tiểu tiện", fb.urineText],
    ["Giấc ngủ & Vận động", fb.sleepText]
  ].filter(p => p[1] && String(p[1]).trim());

  const rawHist = [
    ...(pt.history_tags || []).map(ht => ht.label),
    pt.other_history_text
  ].filter(Boolean).join("\n");
  const histHtml = formatHistoryLinesHtml(rawHist);

  const organsHtml = (rulePack.organSystems || []).map(org => {
    const codes = (pt.organ_exams && pt.organ_exams[org.system]) || [];
    const findingsText = (org.findings || []).filter(f => codes.includes(f.code)).map(f => f.label).join(", ");
    const note = (pt.organ_notes && pt.organ_notes[org.system]) || "";
    const combined = [findingsText, note].filter(Boolean).join("\n").replace(/\n/g, "<br/>");
    return `<div class="mr-view-kv"><div class="mr-view-k">${org.label}:</div><div class="mr-view-v">${combined || `<span class="muted">Chưa ghi nhận</span>`}</div></div>`;
  }).join("");

  const dxHtml = (pt.diagnoses && pt.diagnoses.length)
    ? pt.diagnoses.map((dx, i) => `<div style="margin-bottom:4px; font-weight:700;">${i + 1}. ${escapeHtml(formatDiagnosisLineText(dx))}</div>`).join("")
    : `<div class="muted">Chưa chốt chẩn đoán lúc nhập viện.</div>`;

  viewBox.innerHTML = `
    <div class="mr-view-sheet">
      <div class="mr-view-header">
        <div style="flex:1; min-width:0;">
          <div style="font-size:16px; font-weight:800; color:#0b2545;">BỆNH ÁN LÚC NHẬP VIỆN — ${escapeHtml(pt.display_name)} (${pt.age}T • ${pt.sex})</div>
          <div class="muted">Mã HS: <b>${escapeHtml(pt.code || pt.id)}</b> • Buồng/Giường: <b>${escapeHtml(pt.room_bed || "-")}</b> • Ngày vào viện: <b>${escapeHtml(typeof formatDateDDMM === "function" ? formatDateDDMM(pt.admission_date, true) : (pt.admission_date || "-"))}</b></div>
        </div>
        <button type="button" class="btn-xs" onclick="openEditPatientInfoModal()" title="Sửa thông tin bệnh nhân">Sửa TT</button>
      </div>
      <div class="mr-view-section">
        <div class="mr-view-sec-title"><span>I. Lý do vào viện &amp; Bệnh sử</span><button type="button" class="btn-xs" onclick="setMedicalRecordMode('edit', 'hpi')">Sửa</button></div>
        <div class="mr-view-kv"><div class="mr-view-k">Lý do vào viện:</div><div class="mr-view-v"><strong>${escapeHtml(ccSummary)}</strong></div></div>
        ${attrPairs.map(([k, v]) => `<div class="mr-view-kv"><div class="mr-view-k">${k}:</div><div class="mr-view-v">${escapeHtml(v)}</div></div>`).join("")}
        ${pt.detailed_hpi ? `<div class="mr-view-narrative">${escapeHtml(pt.detailed_hpi)}</div>` : ""}
      </div>
      <div class="mr-view-section">
        <div class="mr-view-sec-title"><span>II. Sinh hoạt</span><button type="button" class="btn-xs" onclick="setMedicalRecordMode('edit', 'functional')">Sửa</button></div>
        ${funcPairs.length ? funcPairs.map(([k, v]) => `<div class="mr-view-kv"><div class="mr-view-k">${k}:</div><div class="mr-view-v">${escapeHtml(v)}</div></div>`).join("") : `<div class="muted">Chưa ghi nhận sinh hoạt.</div>`}
      </div>
      <div class="mr-view-section">
        <div class="mr-view-sec-title"><span>III. Tiền sử bệnh &amp; Điều trị cũ</span><button type="button" class="btn-xs" onclick="setMedicalRecordMode('edit', 'history')">Sửa</button></div>
        <div class="mr-view-kv"><div class="mr-view-k">Tiền sử bệnh:</div><div class="mr-view-v">${histHtml || `<span class="muted">Chưa ghi nhận</span>`}</div></div>
        ${pt.prior_treatments_text ? `<div class="mr-view-kv"><div class="mr-view-k">Điều trị cũ:</div><div class="mr-view-v">${escapeHtml(pt.prior_treatments_text).replace(/\n/g, "<br/>")}</div></div>` : ""}
      </div>
      <div class="mr-view-section">
        <div class="mr-view-sec-title"><span>IV. Khám các cơ quan</span><button type="button" class="btn-xs" onclick="setMedicalRecordMode('edit', 'organs')">Sửa</button></div>
        ${organsHtml}
      </div>
      <div class="mr-view-section">
        <div class="mr-view-sec-title"><span>V. Chẩn đoán lúc nhập viện</span><button type="button" class="btn-xs" onclick="setMedicalRecordMode('edit', 'dx')">Sửa</button></div>
        ${dxHtml}
      </div>
    </div>
  `;
}

function renderIntakeSection(pt) {
  if (!pt) return;
  const mode = uiState.medicalRecordMode || "view";
  if (document.getElementById("btnQuickSwitchToEdit")) document.getElementById("btnQuickSwitchToEdit").style.display = mode === "view" ? "inline-flex" : "none";
  if (document.getElementById("btnQuickSwitchToView")) document.getElementById("btnQuickSwitchToView").style.display = mode === "edit" ? "inline-flex" : "none";
  if (document.getElementById("intakeViewModeContainer")) document.getElementById("intakeViewModeContainer").style.display = mode === "view" ? "block" : "none";
  if (document.getElementById("intakeEditModeContainer")) document.getElementById("intakeEditModeContainer").style.display = mode === "edit" ? "block" : "none";
  document.querySelectorAll("#intakeEditModeContainer > .card[data-mr-sec]").forEach(card => {
    card.style.display = (!uiState.medicalRecordEditSection || card.dataset.mrSec === uiState.medicalRecordEditSection) ? "" : "none";
  });

  const existingCcLabels = (rulePack.chiefComplaints || []).filter(cc => (pt.chief_complaints || []).includes(cc.code)).map(c => c.label);
  const combinedCc = [pt.custom_chief_complaint, ...existingCcLabels].filter(Boolean).join(", ");
  document.getElementById("txtCustomChiefComplaint").value = combinedCc;

  const ccAttr = pt.cc_7_attributes || {};
  document.getElementById("ccAttrLoc").value = ccAttr.location || "";
  document.getElementById("ccAttrRad").value = ccAttr.radiation || "";
  document.getElementById("ccAttrChar").value = ccAttr.character || "";
  document.getElementById("ccAttrOnset").value = ccAttr.onset || "";
  document.getElementById("ccAttrDur").value = ccAttr.duration || "";
  document.getElementById("ccAttrAgg").value = ccAttr.aggravatingRelieving || "";
  document.getElementById("ccAttrAssoc").value = ccAttr.associated || "";
  document.getElementById("txtDetailedHpi").value = pt.detailed_hpi || "";

  const symList = document.getElementById("symptoms7List");
  if (symList) {
    symList.innerHTML = (!pt.symptoms_7 || pt.symptoms_7.length === 0)
      ? `<div class="muted">Chưa có triệu chứng phụ nào được thêm.</div>`
      : pt.symptoms_7.map((s, idx) => `
          <div class="prob-item">
            <div class="prob-top">
              <strong>${escapeHtml(s.name)}</strong>
              <div style="display:flex; gap:5px;">
                <button class="btn-xs" onclick="openEditSymptom7Modal(${idx})">Sửa</button>
                <button class="btn-xs" onclick="removeSymptom7(${idx})">Xóa</button>
              </div>
            </div>
            <div class="muted" style="margin-top:4px;">Vị trí: ${escapeHtml(s.location || "-")} | Tính chất: ${escapeHtml(s.character || "-")} | Thời gian: ${escapeHtml(s.duration || "-")}</div>
          </div>
        `).join("");
  }

  renderFunctionalItemsEditor(pt);

  const legacyHistTags = (pt.history_tags || []).map(t => t.label);
  const rawCombinedHist = [pt.other_history_text, ...legacyHistTags.filter(l => !(pt.other_history_text || "").includes(l))]
    .filter(Boolean)
    .join("\n");
  const normalizedHistLines = rawCombinedHist
    .split(/\r?\n|;\s*(?=[A-ZÀ-Ỹa-zà-ỹ0-9-])/)
    .map(s => s.trim())
    .filter(Boolean)
    .join("\n");
  document.getElementById("txtOtherHistory").value = normalizedHistLines;
  document.getElementById("txtPriorTreatments").value = pt.prior_treatments_text || "";
  renderHistoryDynamicFieldsBox(uiState.activeHistorySchema);
  renderHistoryItemsList(pt);

  const organContainer = document.getElementById("organExamContainer");
  pt.organ_notes = pt.organ_notes || {};
  if (organContainer) {
    organContainer.innerHTML = `<div class="grid-2">` + (rulePack.organSystems || []).map(org => {
      const displayVal = getOrganDetailTextForPatient(pt, org);
      return `
        <div class="prob-item" style="background:#fff; margin-bottom:0;">
          <label style="color:#0b2545; font-size:14px;">Khám ${org.label}</label>
          <form onsubmit="event.preventDefault(); handleOrganQuickSubmit('intake', '${org.system}'); return false;" style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
            <div class="ac-wrap" style="flex:1; min-width:0;">
              <input type="text" id="organQuick_${org.system}" data-sug-ctx="organ_intake_${org.system}" enterkeyhint="done"
                placeholder="Nhập tự do hoặc chọn gợi ý rồi ấn Enter..."
                onfocus="openFocusAc('organQuick_${org.system}', 'organ_intake_${org.system}')"
                oninput="openFocusAc('organQuick_${org.system}', 'organ_intake_${org.system}')"
                onkeydown="handleOrganQuickKeydown(event, 'intake', '${org.system}')" />
            </div>

          </form>
          <textarea id="organNote_${org.system}" style="min-height:66px;" placeholder="Nhập kết quả khám ${org.label.toLowerCase()}...">${escapeHtml(displayVal)}</textarea>
        </div>
      `;
    }).join("") + `</div>`;
  }

  renderPressureUlcerBlock(pt);
  renderDynamicSchemaFields("intakeDxDynamicFieldsBox", uiState.activeIntakeDxSchema, "intakeDxField");

  const selDxContainer = document.getElementById("selectedDxContainer");
  if (selDxContainer) {
    if (!pt.diagnoses || pt.diagnoses.length === 0) {
      selDxContainer.innerHTML = `<div class="muted">Chưa có chẩn đoán lúc nhập viện. Nhập vào ô phía trên và bấm <b>+ Thêm</b>.</div>`;
    } else {
      selDxContainer.innerHTML = `
        <div id="intakeDxSortableList" class="dx-line-list">
          ${pt.diagnoses.map((dx, idx) => `
            <div class="dx-line-item" data-dx-idx="${idx}">
              <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
                <span class="dx-drag-handle" title="Ấn giữ và kéo để đổi thứ tự">☰</span>
                <span style="font-size:14.5px; font-weight:700; color:#0b2545;">${idx + 1}. ${escapeHtml(formatDiagnosisLineText(dx))}</span>
              </div>
              <div style="display:flex; gap:4px; flex-shrink:0;">
                <button type="button" class="btn-xs" onclick="openEditDiagnosisLineModal('intake', ${idx})">Sửa</button>
                <button type="button" class="btn-xs btn-danger" onclick="removeDiagnosis(${idx})">×</button>
              </div>
            </div>
          `).join("")}
        </div>
      `;
      bindDiagnosisReorderHandlers(
        document.getElementById("intakeDxSortableList"),
        () => pt.diagnoses,
        () => { saveDb(pt.id); renderIntakeSection(pt); renderWardList(); }
      );
    }
  }

  renderMedicalRecordViewMode(pt);
}

function addIntakeSingleDiagnosis() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const inp = document.getElementById("intakeSingleDxInput");
  const baseLabel = (inp?.value || "").trim();
  if (!baseLabel) return alert("Vui lòng nhập nội dung chẩn đoán trước khi bấm Thêm.");

  const schema = uiState.activeIntakeDxSchema || findMatchingSchemaByLabel(rulePack.diagnosisRules, baseLabel);
  const subDetails = schema ? collectDynamicSchemaSummary(schema, "intakeDxField") : "";
  const finalLabel = subDetails ? `${baseLabel} (${subDetails})` : baseLabel;

  pushUndoSnapshot();
  pt.diagnoses = pt.diagnoses || [];
  const dxCode = (schema && schema.dxCode) || ("DX_" + Date.now());
  const newDx = { dxCode, label: finalLabel, description: "" };
  pt.diagnoses.push(newDx);

  ensureCurrentDiagnoses(pt);
  pt.current_diagnoses.push({ ...newDx });

  inp.value = "";
  uiState.activeIntakeDxSchema = null;
  document.getElementById("intakeDxDynamicFieldsBox").innerHTML = "";
  hideMobileKeyboard(inp);
  saveDb(pt.id);
  renderIntakeSection(pt);
  renderWardList();
  enhanceAllInputsWithClearAndSuggest();
  showToast("Đã thêm & lưu chẩn đoán lúc nhập viện");
}

function removeDiagnosis(idx) {
  const pt = getCurrentPatient();
  const dx = pt.diagnoses[idx];
  if (!dx) return;
  askConfirm("Gỡ chẩn đoán", `Gỡ chẩn đoán "${formatDiagnosisLineText(dx)}"?`, () => {
    pushUndoSnapshot();
    pt.diagnoses.splice(idx, 1);
    saveDb(pt.id);
    renderIntakeSection(pt);
    renderWardList();
    enhanceAllInputsWithClearAndSuggest();
  }, true);
}

function openEditDiagnosisLineModal(listType, idx) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const arr = listType === "intake" ? (pt.diagnoses || []) : ensureCurrentDiagnoses(pt);
  const dx = arr[idx];
  if (!dx) return;
  const modal = document.getElementById("modalContent");
  modal.style.maxWidth = "640px";
  modal.style.width = "94%";
  modal.innerHTML = `
    <div class="modal-header"><strong style="font-size:16px;">Sửa chẩn đoán</strong><button class="btn-sm" onclick="closeModal()">Đóng</button></div>
    <label style="font-size:14px; margin-bottom:6px;">Nội dung chẩn đoán</label>
    <textarea id="edtDxLineInput" rows="5" style="width:100%; min-height:125px; font-size:15.5px; line-height:1.55; padding:10px 12px; resize:vertical;">${formatDiagnosisLineText(dx)}</textarea>
    <div style="margin-top:12px;"><button type="button" class="btn-primary" style="width:100%; padding:10px; font-size:15px;" onclick="saveEditedDiagnosisLine('${listType}', ${idx})">Lưu thay đổi</button></div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  const ta = document.getElementById("edtDxLineInput");
  if (ta) {
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }
}

function saveEditedDiagnosisLine(listType, idx) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const arr = listType === "intake" ? (pt.diagnoses || []) : ensureCurrentDiagnoses(pt);
  const dx = arr[idx];
  const val = (document.getElementById("edtDxLineInput")?.value || "").trim();
  if (!dx || !val) return;
  pushUndoSnapshot();
  dx.label = val;
  dx.description = "";
  saveDb(pt.id);
  closeModal();
  renderWardList();
  renderPatientWorkspace();
}

function saveChiefComplaintDetails() {
  const pt = getCurrentPatient();
  if (!pt) return;
  pushUndoSnapshot();
  pt.chief_complaints = [];
  pt.custom_chief_complaint = (document.getElementById("txtCustomChiefComplaint")?.value || "").trim();
  pt.cc_7_attributes = {
    location: (document.getElementById("ccAttrLoc")?.value || "").trim(),
    radiation: (document.getElementById("ccAttrRad")?.value || "").trim(),
    character: (document.getElementById("ccAttrChar")?.value || "").trim(),
    onset: (document.getElementById("ccAttrOnset")?.value || "").trim(),
    duration: (document.getElementById("ccAttrDur")?.value || "").trim(),
    aggravatingRelieving: (document.getElementById("ccAttrAgg")?.value || "").trim(),
    associated: (document.getElementById("ccAttrAssoc")?.value || "").trim()
  };
  pt.detailed_hpi = (document.getElementById("txtDetailedHpi")?.value || "").trim();
  saveDb(pt.id);
  renderMedicalRecordViewMode(pt);
}

function saveOtherHistoryAndTreatments() {
  const pt = getCurrentPatient();
  if (!pt) return;
  pushUndoSnapshot();
  pt.history_tags = [];
  pt.other_history_text = (document.getElementById("txtOtherHistory")?.value || "").trim();
  pt.prior_treatments_text = (document.getElementById("txtPriorTreatments")?.value || "").trim();
  saveDb(pt.id);
  renderMedicalRecordViewMode(pt);
}

function saveOrganNotes() {
  const pt = getCurrentPatient();
  if (!pt) return;
  pushUndoSnapshot();
  pt.organ_exams = {};
  pt.organ_notes = pt.organ_notes || {};
  (rulePack.organSystems || []).forEach(sys => {
    const el = document.getElementById(`organNote_${sys.system}`);
    if (el) pt.organ_notes[sys.system] = el.value.trim();
  });
  saveDb(pt.id);
  renderMedicalRecordViewMode(pt);
}

/* Pressure Ulcer */
function createEmptyPressureUlcerSite() {
  return {
    id: "PU-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
    location: "Vùng cùng cụt", size: "", exudate: "Ít, thanh dịch", odor: "Không mùi",
    surroundingTissue: "Da xung quanh hồng nhạt", infectionRisk: "Thấp"
  };
}

function syncAllPressureUlcerViews(pt) {
  renderPressureUlcerBlock(pt);
  renderRoundPressureUlcerEditor(pt);
  enhanceAllInputsWithClearAndSuggest();
}

function onTogglePressureUlcerFlag(checked) {
  const pt = getCurrentPatient();
  if (!pt) return;
  pushUndoSnapshot();
  pt.has_pressure_ulcer = !!checked;
  pt.pressure_ulcers = pt.pressure_ulcers || [];
  if (checked && pt.pressure_ulcers.length === 0) pt.pressure_ulcers.push(createEmptyPressureUlcerSite());
  saveDb(pt.id);
  syncAllPressureUlcerViews(pt);
}

function addPressureUlcerSite() {
  const pt = getCurrentPatient();
  if (!pt) return;
  pushUndoSnapshot();
  pt.has_pressure_ulcer = true;
  pt.pressure_ulcers = pt.pressure_ulcers || [];
  pt.pressure_ulcers.push(createEmptyPressureUlcerSite());
  saveDb(pt.id);
  syncAllPressureUlcerViews(pt);
}

function removePressureUlcerSite(idx) {
  const pt = getCurrentPatient();
  if (!pt || !pt.pressure_ulcers) return;
  pushUndoSnapshot();
  pt.pressure_ulcers.splice(idx, 1);
  if (pt.pressure_ulcers.length === 0) pt.has_pressure_ulcer = false;
  saveDb(pt.id);
  syncAllPressureUlcerViews(pt);
}

function collectPressureUlcerFormFromDom(prefix = "pu") {
  const cards = document.querySelectorAll(`[data-pu-card="${prefix}"]`);
  const list = [];
  cards.forEach(card => {
    const id = card.dataset.puId || ("PU-" + Date.now());
    const getVal = (field) => {
      const el = card.querySelector(`[data-pu-field="${field}"]`);
      return el ? el.value.trim() : "";
    };
    list.push({
      id,
      location: getVal("location") || "Chưa rõ vị trí",
      size: getVal("size"),
      exudate: getVal("exudate"),
      odor: getVal("odor"),
      surroundingTissue: getVal("surroundingTissue"),
      infectionRisk: getVal("infectionRisk")
    });
  });
  return list;
}

function renderPressureUlcerCardsHtml(sites, prefix = "pu") {
  const locOptions = ["Vùng cùng cụt", "Gót chân phải", "Gót chân trái", "Mấu chuyển phải", "Mấu chuyển trái", "Ụ ngồi", "Vị trí khác"];
  const exudateOptions = ["Không có", "Ít, thanh dịch", "Vừa, dịch đục / huyết thanh", "Nhiều, dịch mủ / hôi"];
  const odorOptions = ["Không mùi", "Hơi có mùi", "Mùi hôi rõ"];
  const tissueOptions = ["Da xung quanh hồng nhạt", "Ban đỏ quanh mép loét", "Phù nề / chai cứng quanh loét", "Hoại tử / bong tróc da xung quanh"];
  const riskOptions = ["Thấp", "Trung bình", "Cao / Có dấu hiệu nhiễm trùng"];

  return sites.map((site, idx) => `
    <div class="pressure-ulcer-card" data-pu-card="${prefix}" data-pu-id="${site.id}">
      <div class="prob-top" style="margin-bottom:8px;">
        <strong style="color:#991b1b;">Vị trí tổn thương tì đè #${idx + 1}</strong>
        <button type="button" class="btn-xs" onclick="removePressureUlcerSite(${idx})">Xóa vị trí</button>
      </div>
      <div class="grid-2">
        <div>
          <label>Vị trí tổn thương</label>
          <select data-pu-field="location">
            ${locOptions.map(opt => `<option value="${opt}" ${site.location === opt ? "selected" : ""}>${opt}</option>`).join("")}
          </select>
        </div>
        <div>
          <label>Kích thước (dài × rộng × sâu)</label>
          <input type="text" data-pu-field="size" value="${site.size || ""}" placeholder="VD: 3.5 × 2.5 × 0.5 cm" />
        </div>
        <div>
          <label>Dịch tiết</label>
          <select data-pu-field="exudate">
            ${exudateOptions.map(opt => `<option value="${opt}" ${site.exudate === opt ? "selected" : ""}>${opt}</option>`).join("")}
          </select>
        </div>
        <div>
          <label>Mùi</label>
          <select data-pu-field="odor">
            ${odorOptions.map(opt => `<option value="${opt}" ${site.odor === opt ? "selected" : ""}>${opt}</option>`).join("")}
          </select>
        </div>
        <div>
          <label>Mô xung quanh</label>
          <select data-pu-field="surroundingTissue">
            ${tissueOptions.map(opt => `<option value="${opt}" ${site.surroundingTissue === opt ? "selected" : ""}>${opt}</option>`).join("")}
          </select>
        </div>
        <div>
          <label>Nguy cơ nhiễm trùng</label>
          <select data-pu-field="infectionRisk">
            ${riskOptions.map(opt => `<option value="${opt}" ${site.infectionRisk === opt ? "selected" : ""}>${opt}</option>`).join("")}
          </select>
        </div>
      </div>
    </div>
  `).join("");
}

function renderPressureUlcerBlock(pt) {
  const chk = document.getElementById("chkHasPressureUlcer");
  const panel = document.getElementById("pressureUlcerAssessmentPanel");
  const hdrActions = document.getElementById("puHeaderActions");
  if (!chk || !panel) return;
  const hasPu = !!pt.has_pressure_ulcer;
  chk.checked = hasPu;
  if (hdrActions) hdrActions.style.display = hasPu ? "flex" : "none";
  if (!hasPu) {
    panel.style.display = "none";
    panel.innerHTML = "";
    return;
  }
  pt.pressure_ulcers = (pt.pressure_ulcers || []).map(s => { const { imageDataUrl, ...rest } = s || {}; return rest; });
  if (pt.pressure_ulcers.length === 0) pt.pressure_ulcers.push(createEmptyPressureUlcerSite());
  panel.style.display = "block";
  panel.innerHTML = renderPressureUlcerCardsHtml(pt.pressure_ulcers, "intake_pu");
}

function savePressureUlcerAssessment(jumpToRound = false) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const isFromRound = !!document.querySelector('[data-pu-card="rnd_pu"]');
  const prefix = isFromRound ? "rnd_pu" : "intake_pu";
  const collected = collectPressureUlcerFormFromDom(prefix);
  const confirmMsg = isFromRound
    ? `Lưu ${collected.length} vị trí tổn thương tì đè trong phiếu đi buồng (không ghi đè bệnh án lúc nhập viện)?`
    : `Lưu ${collected.length} vị trí tổn thương tì đè vào bệnh án?`;
  askConfirm("Lưu đánh giá tổn thương tì đè", confirmMsg, () => {
    pushUndoSnapshot();
    if (isFromRound) {
      const rs = ensureRoundState(pt);
      rs.pressureUlcersSnapshot = collected;
    } else {
      pt.has_pressure_ulcer = collected.length > 0;
      pt.pressure_ulcers = collected;
    }
    saveDb(pt.id);
    syncAllPressureUlcerViews(pt);
    if (jumpToRound) switchDetailSection("round");
  });
}

function renderRoundPressureUlcerEditor(pt) {
  const box = document.getElementById("roundPressureUlcerSummaryBox");
  if (!box) return;
  if (!pt.has_pressure_ulcer || !pt.pressure_ulcers || pt.pressure_ulcers.length === 0) {
    box.innerHTML = `
      <div class="prob-top">
        <span class="muted">Không có tổn thương tì đè đang theo dõi.</span>
        <button type="button" class="btn-xs" onclick="onTogglePressureUlcerFlag(true); switchDetailSection('intake');">+ Thêm tổn thương tì đè</button>
      </div>
    `;
    return;
  }
  box.innerHTML = `
    <div class="prob-top" style="margin-bottom:6px;">
      <strong style="color:#991b1b;">Tổn thương tì đè (${pt.pressure_ulcers.length} vị trí — đồng bộ trực tiếp với Bệnh án)</strong>
      <div style="display:flex; gap:6px;">
        <button type="button" class="btn-xs" onclick="addPressureUlcerSite()">+ Thêm vị trí</button>
        <button type="button" class="btn-xs btn-primary" onclick="savePressureUlcerAssessment(false)">Lưu tì đè</button>
      </div>
    </div>
    ${renderPressureUlcerCardsHtml(pt.pressure_ulcers, "rnd_pu")}
  `;
}

/* Secondary Symptoms Modal */
function openSymptom7Modal(isEdit = false, editIdx = -1) {
  const pt = getCurrentPatient();
  const existing = (isEdit && pt && pt.symptoms_7 && pt.symptoms_7[editIdx]) ? pt.symptoms_7[editIdx] : null;
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>${isEdit ? "Sửa triệu chứng phụ" : "Thêm triệu chứng phụ"}</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <label>Tên triệu chứng phụ</label>
    <input type="text" id="s7Name" value="${existing?.name || ""}" placeholder="VD: Ho khan, Chóng mặt, Buồn nôn..." />
    <div class="grid-2" style="margin-top:8px;">
      <div><label>1. Vị trí</label><input type="text" id="s7Loc" value="${existing?.location || ""}" /></div>
      <div><label>2. Hướng lan</label><input type="text" id="s7Rad" value="${existing?.radiation || ""}" /></div>
      <div><label>3. Tính chất &amp; Mức độ</label><input type="text" id="s7Char" value="${existing?.character || ""}" /></div>
      <div><label>4. Hoàn cảnh khởi phát</label><input type="text" id="s7Onset" value="${existing?.onset || ""}" /></div>
      <div><label>5. Thời gian &amp; Tần suất</label><input type="text" id="s7Dur" value="${existing?.duration || ""}" /></div>
      <div><label>6. Yếu tố tăng/giảm</label><input type="text" id="s7Agg" value="${existing?.aggravating || ""}" /></div>
    </div>
    <div style="margin-top:8px;"><label>7. Triệu chứng đi kèm / Ghi chú</label><input type="text" id="s7Assoc" value="${existing?.associated || ""}" /></div>
    <div style="margin-top:12px;"><button class="btn-primary" style="width:100%;" onclick="saveSymptom7(${isEdit}, ${editIdx})">${isEdit ? "Cập nhật triệu chứng" : "Lưu triệu chứng phụ"}</button></div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function openEditSymptom7Modal(idx) {
  openSymptom7Modal(true, idx);
}

function saveSymptom7(isEdit = false, editIdx = -1) {
  const name = document.getElementById("s7Name").value.trim();
  if (!name) return alert("Nhập tên triệu chứng phụ.");
  const pt = getCurrentPatient();
  pushUndoSnapshot();
  pt.symptoms_7 = pt.symptoms_7 || [];
  const item = {
    name,
    location: document.getElementById("s7Loc").value.trim(),
    radiation: document.getElementById("s7Rad").value.trim(),
    character: document.getElementById("s7Char").value.trim(),
    onset: document.getElementById("s7Onset").value.trim(),
    duration: document.getElementById("s7Dur").value.trim(),
    aggravating: document.getElementById("s7Agg").value.trim(),
    associated: document.getElementById("s7Assoc").value.trim()
  };
  if (isEdit && editIdx >= 0 && pt.symptoms_7[editIdx]) {
    pt.symptoms_7[editIdx] = item;
  } else {
    pt.symptoms_7.push(item);
  }
  saveDb(pt.id);
  closeModal();
  renderIntakeSection(pt);
}

function removeSymptom7(idx) {
  const pt = getCurrentPatient();
  const item = pt.symptoms_7[idx];
  if (!item) return;
  askConfirm("Xóa triệu chứng phụ", `Xóa triệu chứng phụ "${item.name}"?`, () => {
    pushUndoSnapshot();
    pt.symptoms_7.splice(idx, 1);
    saveDb(pt.id);
    renderIntakeSection(pt);
  }, true);
}

/* ==========================================================================
   11. SECTION 3: LABS & LONG-PRESS TREND VIEWER
   ========================================================================== */
function renderLabsSection(pt) {
  if (!pt) return;
  const sel = document.getElementById("labCatalogSelect");
  if (sel) {
    const prevCode = sel.value;
    const sortedCatalog = [...(rulePack.labCatalog || [])].sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "vi", { sensitivity: "base" }));
    sel.innerHTML = sortedCatalog.map(c =>
      `<option value="${c.code}">${c.name} (${c.unit}) — ${c.group}</option>`
    ).join("");
    if (prevCode && (rulePack.labCatalog || []).some(c => c.code === prevCode)) {
      sel.value = prevCode;
    }
    onSelectLabCatalog();
  }

  const dateInp = document.getElementById("labEntryDate");
  if (dateInp && !dateInp.value) dateInp.value = getLocalDateStr();

  const pool = document.getElementById("labMultiSelectPool");
  if (pool) {
    const availableCodes = Array.from(new Set((pt.lab_results || []).map(r => r.code)));
    const selectedSet = uiState.selectedBatchLabCodes instanceof Set ? uiState.selectedBatchLabCodes : new Set();
    const displayCodes = Array.from(new Set([...availableCodes, ...Array.from(selectedSet)])).sort((a, b) => {
      const ma = (rulePack.labCatalog || []).find(c => c.code === a);
      const mb = (rulePack.labCatalog || []).find(c => c.code === b);
      return String(ma?.name || a).localeCompare(String(mb?.name || b), "vi", { sensitivity: "base" });
    });
    if (displayCodes.length === 0) {
      pool.innerHTML = `<span class="muted">Chưa có chỉ số CLS nào. Bấm <b>📋 Danh mục</b> để chọn sẵn chỉ số.</span>`;
    } else {
      pool.innerHTML = displayCodes.map(code => {
        const meta = (rulePack.labCatalog || []).find(c => c.code === code);
        const label = meta ? `${meta.name}${meta.unit && meta.unit !== "mô tả" ? ` (${meta.unit})` : ""}` : code;
        const active = selectedSet.has(code);
        const hasData = availableCodes.includes(code);
        return `<span class="select-tag ${active ? "selected" : ""}" style="${hasData ? "" : "opacity:0.6; border-style:dashed;"}" onclick="toggleClsChartCode('${escapeHtml(code)}')">${escapeHtml(label)}</span>`;
      }).join("");
    }
  }
  renderClsPendingUpdateBanner(pt);
  renderInlineLabMatrixTable(pt);

  const dates = Array.from(new Set((pt.lab_results || []).map(r => r.date).filter(Boolean))).sort().reverse();
  const dateFilter = document.getElementById("labDateFilterSelect");
  if (dateFilter) {
    const curFilterVal = dateFilter.value;
    dateFilter.innerHTML = `<option value="all">Tất cả các ngày (${dates.length} ngày)</option>` +
      dates.map(d => `<option value="${d}">${typeof formatDateDDMM === "function" ? formatDateDDMM(d, true) : d}</option>`).join("");
    if (curFilterVal && (curFilterVal === "all" || dates.includes(curFilterVal))) {
      dateFilter.value = curFilterVal;
    }
    renderLabsByDateList(pt, dateFilter.value);
    bindLabLongPressHandlers(pt);
  }
}

function extractLabIdFromElement(el, pt) {
  if (!el) return "";
  const direct = el.dataset?.labId || (el.dataset?.id && String(el.dataset.id).startsWith("LAB-") ? el.dataset.id : "");
  if (direct) return direct;

  const inspectAttrs = [el.getAttribute("onclick"), el.getAttribute("ondblclick")];
  el.querySelectorAll("[onclick], [ondblclick]").forEach(ch => {
    inspectAttrs.push(ch.getAttribute("onclick"), ch.getAttribute("ondblclick"));
  });
  for (const attr of inspectAttrs) {
    if (!attr) continue;
    const m = attr.match(/(?:openEditLabModal|deleteLabEntry|openLabActionSheet)\(['"]([^'"]+)['"]\)/);
    if (m && m[1]) return m[1];
  }

  if (pt && Array.isArray(pt.lab_results)) {
    const code = el.dataset?.longpressKey || "";
    const txt = (el.textContent || "").toLowerCase();
    const candidates = code
      ? pt.lab_results.filter(r => r.code === code)
      : pt.lab_results;
    for (const r of candidates) {
      const rName = String(r.name || "").toLowerCase();
      const rVal = String(r.value || "").toLowerCase();
      if (rName && rVal && txt.includes(rName) && txt.includes(rVal)) {
        return r.id;
      }
    }
    if (code && candidates.length === 1) return candidates[0].id;
  }
  return "";
}

function bindLabLongPressHandlers(pt) {
  const secLabs = document.getElementById("sec-labs");
  if (!secLabs || !pt) return;

  const pool = document.getElementById("labMultiSelectPool");
  const candidateSet = new Set();

  secLabs.querySelectorAll("[data-lab-id], [data-id^='LAB-'], [onclick*='openEditLabModal'], [ondblclick*='openEditLabModal'], [onclick*='deleteLabEntry']").forEach(node => {
    if (pool && pool.contains(node)) return;
    const row = node.closest(".prob-item, .lab-item, .lab-row, tr, .lab-pill") || node;
    if (pool && pool.contains(row)) return;
    candidateSet.add(row);
  });

  secLabs.querySelectorAll(".prob-item, .lab-item, .lab-row, .lab-pill, tbody tr").forEach(node => {
    if (pool && pool.contains(node)) return;
    if (node.querySelector("select, input, textarea")) return;
    candidateSet.add(node);
  });

  candidateSet.forEach(rawRow => {
    const labId = extractLabIdFromElement(rawRow, pt);
    if (!labId) return;

    let row = rawRow;
    if (row.hasAttribute("data-longpress-key") && row.dataset.labLpCloned !== "1") {
      const cloned = row.cloneNode(true);
      cloned.dataset.labLpCloned = "1";
      row.parentNode.replaceChild(cloned, row);
      row = cloned;
    }
    if (row.dataset.labLongPressBound === "1") return;
    row.dataset.labLongPressBound = "1";
    row.dataset.labId = labId;
    const labItemObj = (pt.lab_results || []).find(r => r.id === labId);
    const labCode = row.dataset.labCode || (labItemObj && labItemObj.code) || "";
    if (labCode) row.dataset.labCode = labCode;
    row.style.cursor = "pointer";
    row.title = "Chạm để xem biểu đồ • Ấn giữ để sửa hoặc xóa CLS";

    let timer = null;
    let startX = 0;
    let startY = 0;
    let moved = false;
    let triggered = false;
    let lastLongPressAt = 0;

    const clearTimer = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      row.classList.remove("press-hold-active", "pressing");
    };

    row.addEventListener("pointerdown", (e) => {
      if (e.button === 2) return;
      if (e.target && e.target.closest("button, a, input, select, textarea")) return;
      startX = e.clientX;
      startY = e.clientY;
      moved = false;
      triggered = false;
      row.classList.add("press-hold-active");
      timer = setTimeout(() => {
        triggered = true;
        lastLongPressAt = Date.now();
        row.classList.remove("press-hold-active");
        if (navigator.vibrate) navigator.vibrate(25);
        openLabActionSheet(labId);
      }, 420);
    });

    row.addEventListener("pointermove", (e) => {
      if (!timer) return;
      if (Math.abs(e.clientX - startX) > 10 || Math.abs(e.clientY - startY) > 10) {
        moved = true;
        clearTimer();
      }
    });

    row.addEventListener("pointerup", clearTimer);
    row.addEventListener("pointercancel", clearTimer);
    row.addEventListener("pointerleave", clearTimer);
    row.addEventListener("click", (e) => {
      if (e.target && e.target.closest("button, a, input, select, textarea")) return;
      if (triggered || moved || (Date.now() - lastLongPressAt < 450)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (labCode && typeof openSingleLabTrendModal === "function") {
        openSingleLabTrendModal(labCode);
      }
    });
    row.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      clearTimer();
      if (!triggered) {
        lastLongPressAt = Date.now();
        openLabActionSheet(labId);
      }
    });
  });
}

function openLabActionSheet(labId) {
  const pt = getCurrentPatient();
  const item = (pt?.lab_results || []).find(r => r.id === labId);
  if (!item) return;

  const modal = document.getElementById("modalContent");
  modal.style.maxWidth = "440px";
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Thao tác Cận lâm sàng</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div style="margin-bottom:14px;">
      <div style="font-size:16px; font-weight:700; color:#0b2545;">${escapeHtml(item.name)}</div>
      <div style="margin-top:4px; font-size:15px;">
        Kết quả: <strong>${escapeHtml(item.value)}</strong> ${item.unit && item.unit !== "mô tả" ? escapeHtml(item.unit) : ""}
      </div>
      <div class="muted" style="margin-top:3px;">Ngày: ${escapeHtml(typeof formatDateDDMM === "function" ? formatDateDDMM(item.date, true) : (item.date || "-"))}${item.time ? ` • ${escapeHtml(item.time)}` : ""}</div>
    </div>
    <div style="display:flex; flex-direction:column; gap:8px;">
      <button type="button" class="btn-primary" style="width:100%;" onclick="closeModal(); openEditLabModal('${labId}');">Sửa kết quả CLS</button>
      <button type="button" class="btn-sm" style="width:100%;" onclick="closeModal(); openSingleLabTrendModal('${escapeHtml(item.code)}');">📈 Xem biểu đồ diễn tiến</button>
      <button type="button" class="btn-danger" style="width:100%;" onclick="closeModal(); deleteLabEntry('${labId}');">🗑 Xóa kết quả CLS</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

(function attachLabListHook() {
  const hook = () => {
    if (typeof window.renderLabsByDateList === "function" && !window.renderLabsByDateList.__labLpHooked) {
      const orig = window.renderLabsByDateList;
      const wrapped = function (pt, filterVal) {
        const res = orig.apply(this, arguments);
        try { bindLabLongPressHandlers(pt || getCurrentPatient()); } catch (_) {}
        return res;
      };
      wrapped.__labLpHooked = true;
      window.renderLabsByDateList = wrapped;
    }
  };
  hook();
  document.addEventListener("DOMContentLoaded", hook);
})();

function openAddLabEntryModal() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const today = getLocalDateStr();
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Thêm kết quả Cận lâm sàng — ${escapeHtml(pt.display_name)}</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div class="grid-2">
      <div>
        <label>Chọn xét nghiệm / CLS (tự động điền đơn vị)</label>
        <select id="labCatalogSelect" onchange="onSelectLabCatalog()">
          ${(rulePack.labCatalog || []).map(c => `<option value="${c.code}">${c.name} (${c.unit}) — ${c.group}</option>`).join("")}
        </select>
      </div>
      <div>
        <label>Kết quả &amp; Đơn vị (<span id="labSelectedUnitLabel" style="color:var(--primary);"></span>)</label>
        <div style="display:flex; gap:6px; align-items:center;">
          <input type="text" id="labResultValue" placeholder="Nhập trị số hoặc kết quả..."
            onkeydown="if(event.key==='Enter'||event.keyCode===13){event.preventDefault(); addLabEntry(true);}" />
          <span id="labUnitBadge" class="badge badge-primary" style="min-height:42px; display:inline-flex; align-items:center; padding:0 10px; font-size:13px;"></span>
        </div>
      </div>
      <div>
        <label>Ngày thực hiện</label>
        <input type="date" id="labEntryDate" value="${today}" />
      </div>
      <div>
        <label class="chk-row" style="margin-bottom:4px; min-height:20px;">
          <input type="checkbox" id="chkLabIncludeTime" onchange="toggleLabTimeField()" />
          <span>Mở rộng điền giờ lấy mẫu</span>
        </label>
        <div id="labTimeWrapper" style="display:none;">
          <input type="time" id="labEntryTime" />
        </div>
        <div id="labTimeHint" class="muted" style="padding-top:8px;">Mặc định lưu theo ngày.</div>
      </div>
    </div>
    <div style="margin-top:14px; display:flex; gap:8px; flex-wrap:wrap;">
      <button type="button" class="btn-primary" style="flex:1;" onclick="addLabEntry(true)">+ Lưu kết quả CLS</button>
      <button type="button" class="btn-sm" onclick="addLabEntry(false)">Lưu &amp; Nhập tiếp</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  onSelectLabCatalog();
  enhanceAllInputsWithClearAndSuggest(modal);
  setTimeout(() => document.getElementById("labResultValue")?.focus(), 60);
}

function toggleLabTimeField() {
  const checked = document.getElementById("chkLabIncludeTime")?.checked;
  const wrap = document.getElementById("labTimeWrapper");
  const hint = document.getElementById("labTimeHint");
  const timeInp = document.getElementById("labEntryTime");
  if (wrap) wrap.style.display = checked ? "block" : "none";
  if (hint) hint.style.display = checked ? "none" : "block";
  if (checked && timeInp && !timeInp.value) {
    timeInp.value = new Date().toTimeString().slice(0, 5);
  }
}

function onSelectLabCatalog() {
  const sel = document.getElementById("labCatalogSelect");
  if (!sel) return;
  const code = sel.value;
  const meta = (rulePack.labCatalog || []).find(c => c.code === code);
  const unitText = meta ? meta.unit : "";
  const lbl = document.getElementById("labSelectedUnitLabel");
  const badge = document.getElementById("labUnitBadge");
  if (lbl) lbl.textContent = unitText ? `Đơn vị: ${unitText}` : "";
  if (badge) badge.textContent = unitText || "-";
}

function addLabEntry(closeAfter = true) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const sel = document.getElementById("labCatalogSelect");
  const valInp = document.getElementById("labResultValue");
  const dateInp = document.getElementById("labEntryDate");
  const code = sel ? sel.value : "";
  const val = valInp ? valInp.value.trim() : "";
  const date = dateInp ? dateInp.value : "";
  const incTime = !!document.getElementById("chkLabIncludeTime")?.checked;
  const time = incTime ? (document.getElementById("labEntryTime")?.value || "") : "";

  if (!val) {
    showToast("Vui lòng nhập kết quả xét nghiệm.", "warn");
    valInp?.focus();
    return;
  }
  if (!date) {
    showToast("Vui lòng chọn ngày thực hiện.", "warn");
    dateInp?.focus();
    return;
  }

  const meta = (rulePack.labCatalog || []).find(c => c.code === code);
  pushUndoSnapshot();
  pt.lab_results = pt.lab_results || [];
  pt.lab_results.unshift({
    id: "LAB-" + Date.now(),
    code,
    name: meta ? meta.name : code,
    value: val,
    unit: meta ? meta.unit : "",
    date,
    time
  });
  uiState.selectedBatchLabCodes.add(code);
  if (valInp) valInp.value = "";
  saveDb(pt.id);
  renderLabsSection(pt);
  if (uiState.activeSection === "round") renderRoundTodayLabsPreview(pt);
  enhanceAllInputsWithClearAndSuggest();
  showToast(`Đã lưu ${meta ? meta.name : code}: ${val}${meta && meta.unit ? " " + meta.unit : ""}`);
  if (closeAfter) {
    hideMobileKeyboard(valInp);
    closeModal();
  } else {
    valInp?.focus();
  }
}


let _pendingLabImportItems = [];

function deleteAllLabsForCurrentPatient() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const count = Array.isArray(pt.lab_results) ? pt.lab_results.length : 0;
  if (!count) return showToast("Bệnh nhân hiện chưa có kết quả CLS nào", "warn");
  askConfirm(
    "Xóa toàn bộ kết quả CLS",
    `Xóa tất cả ${count} kết quả cận lâm sàng của bệnh nhân ${pt.display_name || ""}?`,
    () => {
      pushUndoSnapshot();
      pt.lab_results = [];
      if (uiState.selectedBatchLabCodes) uiState.selectedBatchLabCodes.clear();
      if (uiState.expandedLabGroups) uiState.expandedLabGroups.clear();
      saveDb(pt.id);
      renderLabsSection(pt);
      if (uiState.activeSection === "round" && typeof renderRoundTodayLabsPreview === "function") {
        renderRoundTodayLabsPreview(pt);
      }
      enhanceAllInputsWithClearAndSuggest();
      showToast("Đã xóa toàn bộ kết quả CLS");
    },
    true
  );
}

function openImportLabsJsonModal() {
  const pt = getCurrentPatient();
  if (!pt) return showToast("Vui lòng chọn bệnh nhân trước", "warn");
  _pendingLabImportItems = [];
  const modal = document.getElementById("modalContent");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-header">
      <strong>⬆ Nạp nhanh kết quả CLS từ JSON — ${escapeHtml(pt.display_name || "")}</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <p class="muted" style="font-size:13px; margin:0 0 8px;">
      Dán đoạn JSON kết quả CLS (xuất từ Skill đọc PDF/ảnh) hoặc chọn file <code>.json</code>. Dữ liệu sẽ được gộp thêm vào bệnh nhân hiện tại, không ghi đè bệnh án.
    </p>
    <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:8px;">
      <input type="file" id="importLabsJsonFile" accept=".json,application/json" onchange="handleImportLabsJsonFile(event)" style="flex:1; min-width:200px;" />
      <button type="button" class="btn-sm" onclick="previewImportLabsJson()">Kiểm tra JSON</button>
    </div>
    <textarea id="importLabsJsonText" style="min-height:130px; font-family:monospace; font-size:12px;"
      placeholder='{"type":"khamls_labs","lab_results":[{"code":"CR","name":"Creatinin máu","value":"110","unit":"µmol/L","date":"2026-12-09","time":"08:00"}]}'
      oninput="previewImportLabsJson()"></textarea>
    <div id="importLabsPreviewBox" style="margin-top:10px; max-height:240px; overflow:auto;"></div>
    <div style="display:flex; gap:8px; margin-top:12px;">
      <button type="button" id="btnConfirmImportLabs" class="btn-primary" style="flex:1;" onclick="confirmImportLabsJson()" disabled>Nạp vào CLS</button>
      <button type="button" class="btn-sm" onclick="closeModal()">Hủy</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function handleImportLabsJsonFile(ev) {
  const file = ev.target.files && ev.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const ta = document.getElementById("importLabsJsonText");
    if (ta) ta.value = String(reader.result || "");
    previewImportLabsJson();
  };
  reader.readAsText(file);
}

function previewImportLabsJson() {
  const pt = getCurrentPatient();
  const ta = document.getElementById("importLabsJsonText");
  const box = document.getElementById("importLabsPreviewBox");
  const btn = document.getElementById("btnConfirmImportLabs");
  if (!pt || !ta || !box || !btn) return;

  const raw = ta.value.trim();
  if (!raw) {
    _pendingLabImportItems = [];
    box.innerHTML = "";
    btn.disabled = true;
    btn.textContent = "Nạp vào CLS";
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    _pendingLabImportItems = [];
    box.innerHTML = `<div class="alert-box alert-danger" style="margin:0;">JSON chưa hợp lệ: ${escapeHtml(e.message)}</div>`;
    btn.disabled = true;
    btn.textContent = "Nạp vào CLS";
    return;
  }

  const arr = Array.isArray(parsed)
    ? parsed
    : (Array.isArray(parsed?.lab_results) ? parsed.lab_results : (Array.isArray(parsed?.labs) ? parsed.labs : null));

  if (!arr || !arr.length) {
    _pendingLabImportItems = [];
    box.innerHTML = `<div class="alert-box alert-warn" style="margin:0;">Không tìm thấy mảng <code>lab_results</code> hợp lệ trong JSON.</div>`;
    btn.disabled = true;
    btn.textContent = "Nạp vào CLS";
    return;
  }

  const today = getLocalDateStr();
  const existingKeys = new Set(
    (pt.lab_results || []).map(r => `${String(r.code || "").toUpperCase()}|${r.date || ""}|${String(r.value || "").trim()}`)
  );

  _pendingLabImportItems = arr
    .filter(x => x && (x.code || x.name) && x.value !== undefined && String(x.value).trim() !== "")
    .map((x, i) => {
      const code = String(x.code || x.name || ("LAB_" + i)).trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
      const meta = (rulePack.labCatalog || []).find(c => c.code === code);
      const date = String(x.date || today).slice(0, 10);
      const time = String(x.time || "08:00").slice(0, 5);
      const value = String(x.value).trim();
      const dupKey = `${code}|${date}|${value}`;
      const lowNum = (x.low !== undefined && x.low !== null && x.low !== "" && Number.isFinite(Number(x.low))) ? Number(x.low) : undefined;
      const highNum = (x.high !== undefined && x.high !== null && x.high !== "" && Number.isFinite(Number(x.high))) ? Number(x.high) : undefined;
      return {
        code,
        name: String(x.name || (meta && meta.name) || code).trim(),
        value,
        unit: String(x.unit !== undefined ? x.unit : ((meta && meta.unit) || "")).trim(),
        date,
        time,
        group: String(x.group || (meta && meta.group) || "CLS nhập nhanh").trim(),
        low: lowNum,
        high: highNum,
        ref: x.ref !== undefined && x.ref !== null ? String(x.ref).trim() : "",
        flag: x.flag !== undefined && x.flag !== null ? String(x.flag).trim() : "",
        isAbnormal: x.isAbnormal === true,
        isDup: existingKeys.has(dupKey)
      };
    });

  if (!_pendingLabImportItems.length) {
    box.innerHTML = `<div class="alert-box alert-warn" style="margin:0;">Không có chỉ số CLS nào có giá trị hợp lệ.</div>`;
    btn.disabled = true;
    btn.textContent = "Nạp vào CLS";
    return;
  }

  const newCount = _pendingLabImportItems.filter(x => !x.isDup).length;
  box.innerHTML = `
    <div style="font-size:13px; font-weight:700; margin-bottom:6px;">
      Tìm thấy ${_pendingLabImportItems.length} chỉ số (${newCount} mới, ${_pendingLabImportItems.length - newCount} đã có):
    </div>
    <div style="border:1px solid var(--border); border-radius:8px; overflow:hidden;">
      ${_pendingLabImportItems.map((it, idx) => `
        <label style="display:flex; align-items:center; gap:8px; padding:6px 10px; border-bottom:1px solid var(--border); margin:0; font-size:13px; background:${it.isDup ? "#f8fafc" : "#fff"};">
          <input type="checkbox" class="import-lab-chk" data-idx="${idx}" ${it.isDup ? "" : "checked"} onchange="updateImportLabsCount()" style="width:auto; min-height:auto;" />
          <span style="flex:1;"><b>${escapeHtml(it.name)}</b> (${escapeHtml(it.code)})</span>
          <span><b>${escapeHtml(it.value)}</b> ${escapeHtml(it.unit)}</span>
          <span class="muted" style="font-size:12px;">${escapeHtml(typeof formatDateDDMM === "function" ? formatDateDDMM(it.date, true) : it.date)} ${escapeHtml(it.time)}${it.isDup ? " • trùng" : ""}</span>
        </label>
      `).join("")}
    </div>
  `;
  updateImportLabsCount();
}

function updateImportLabsCount() {
  const btn = document.getElementById("btnConfirmImportLabs");
  if (!btn) return;
  const count = document.querySelectorAll(".import-lab-chk:checked").length;
  btn.disabled = count === 0;
  btn.textContent = count > 0 ? `Nạp ${count} kết quả vào CLS` : "Chọn ít nhất 1 chỉ số";
}

function confirmImportLabsJson() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const selectedIndices = Array.from(document.querySelectorAll(".import-lab-chk:checked")).map(c => Number(c.dataset.idx));
  const chosen = selectedIndices.map(i => _pendingLabImportItems[i]).filter(Boolean);
  if (!chosen.length) return;

  pushUndoSnapshot();
  pt.lab_results = pt.lab_results || [];
  rulePack.labCatalog = rulePack.labCatalog || [];
  let addedCatalog = false;
  const baseTs = Date.now();

  chosen.forEach((it, idx) => {
    const existingCat = rulePack.labCatalog.find(c => c.code === it.code);
    if (!existingCat) {
      const numVal = Number(String(it.value).replace(",", "."));
      const newCat = {
        code: it.code,
        name: it.name,
        unit: it.unit,
        group: it.group || "CLS nhập nhanh",
        isNumeric: Number.isFinite(numVal)
      };
      if (it.low !== undefined) newCat.low = it.low;
      if (it.high !== undefined) newCat.high = it.high;
      rulePack.labCatalog.push(newCat);
      addedCatalog = true;
    } else {
      if (existingCat.low === undefined && it.low !== undefined) { existingCat.low = it.low; addedCatalog = true; }
      if (existingCat.high === undefined && it.high !== undefined) { existingCat.high = it.high; addedCatalog = true; }
    }
    const labEntry = {
      id: "LAB-" + baseTs + "-" + idx,
      code: it.code,
      name: it.name,
      value: it.value,
      unit: it.unit,
      date: it.date,
      time: it.time
    };
    if (it.group) labEntry.group = it.group;
    if (it.low !== undefined) labEntry.low = it.low;
    if (it.high !== undefined) labEntry.high = it.high;
    if (it.ref) labEntry.ref = it.ref;
    if (it.flag) labEntry.flag = it.flag;
    if (it.isAbnormal) labEntry.isAbnormal = true;
    pt.lab_results.unshift(labEntry);
  });

  saveDb(pt.id, { syncSharedMeta: addedCatalog });
  closeModal();
  renderLabsSection(pt);
  if (uiState.activeSection === "round" && typeof renderRoundTodayLabsPreview === "function") {
    renderRoundTodayLabsPreview(pt);
  }
  enhanceAllInputsWithClearAndSuggest();
  showToast(`Đã nạp ${chosen.length} kết quả CLS`);
}

function openEditLabModal(labId) {
  const pt = getCurrentPatient();
  const item = (pt.lab_results || []).find(r => r.id === labId);
  if (!item) return;

  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Sửa / Xóa kết quả CLS — ${escapeHtml(item.name)}</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <label>Kết quả (${escapeHtml(item.unit)})</label>
    <input type="text" id="edtLabVal" value="${escapeHtml(item.value)}"
      onkeydown="if(event.key==='Enter'||event.keyCode===13){event.preventDefault(); hideMobileKeyboard(this); saveEditedLab('${labId}');}" />
    <div class="grid-2" style="margin-top:8px;">
      <div><label>Ngày</label><input type="date" id="edtLabDate" value="${item.date || ""}" /></div>
      <div><label>Giờ (tùy chọn)</label><input type="time" id="edtLabTime" value="${item.time || ""}" /></div>
    </div>
    <div style="margin-top:12px; display:flex; gap:8px;">
      <button type="button" class="btn-primary" style="flex:2;" onclick="saveEditedLab('${labId}')">Lưu thay đổi</button>
      <button type="button" class="btn-danger" style="flex:1;" onclick="deleteLabEntry('${labId}')">🗑 Xóa</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveEditedLab(labId) {
  const pt = getCurrentPatient();
  const item = (pt.lab_results || []).find(r => r.id === labId);
  if (!item) return;
  const newVal = document.getElementById("edtLabVal").value.trim();
  const newDate = document.getElementById("edtLabDate").value;
  const newTime = document.getElementById("edtLabTime").value;
  if (!newVal || !newDate) return alert("Nhập đầy đủ kết quả và ngày.");

  askConfirm("Lưu chỉnh sửa kết quả CLS", `Cập nhật ${item.name} thành "${newVal} ${item.unit}" vào ngày ${newDate}?`, () => {
    pushUndoSnapshot();
    item.value = newVal;
    item.date = newDate;
    item.time = newTime;
    saveDb(pt.id);
    closeModal();
    renderLabsSection(pt);
    showToast("Đã cập nhật kết quả CLS");
  });
}

function deleteLabEntry(labId) {
  const pt = getCurrentPatient();
  const item = (pt.lab_results || []).find(r => r.id === labId);
  if (!item) return;
  askConfirm("Xóa kết quả CLS", `Xóa kết quả "${item.name}: ${item.value} ${item.unit}" (${typeof formatDateDDMM === "function" ? formatDateDDMM(item.date, true) : item.date})?`, () => {
    pushUndoSnapshot();
    pt.lab_results = (pt.lab_results || []).filter(r => r.id !== labId);
    saveDb(pt.id);
    closeModal();
    renderLabsSection(pt);
    showToast("Đã xóa kết quả CLS");
  }, true);
}

function openAddCustomLabCatalogModal() {
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Thêm loại xét nghiệm / CLS mới</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div class="grid-2">
      <div><label>Mã viết tắt (VD: BNP, PCT...)</label><input type="text" id="newLabCode" placeholder="VD: BNP" /></div>
      <div><label>Tên xét nghiệm / CLS</label><input type="text" id="newLabName" placeholder="VD: BNP máu" /></div>
      <div><label>Đơn vị (hoặc "mô tả")</label><input type="text" id="newLabUnit" placeholder="VD: pg/mL" /></div>
      <div><label>Nhóm</label><input type="text" id="newLabGroup" value="Tùy chỉnh" /></div>
      <div><label>Ngưỡng thấp (tùy chọn)</label><input type="number" step="any" id="newLabLow" placeholder="VD: 0" /></div>
      <div><label>Ngưỡng cao (tùy chọn)</label><input type="number" step="any" id="newLabHigh" placeholder="VD: 100" /></div>
    </div>
    <div style="margin-top:12px;"><button class="btn-primary" style="width:100%;" onclick="saveCustomLabCatalog()">Lưu loại XN</button></div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveCustomLabCatalog() {
  const code = document.getElementById("newLabCode").value.trim().toUpperCase().replace(/\s+/g, "_");
  const name = document.getElementById("newLabName").value.trim();
  const unit = document.getElementById("newLabUnit").value.trim() || "đơn vị";
  const group = document.getElementById("newLabGroup").value.trim() || "Tùy chỉnh";
  if (!code || !name) return alert("Nhập mã và tên xét nghiệm.");

  const lowRaw = document.getElementById("newLabLow")?.value;
  const highRaw = document.getElementById("newLabHigh")?.value;
  pushUndoSnapshot();
  rulePack.labCatalog = rulePack.labCatalog || [];
  const rec = {
    code, name, unit, group, isNumeric: unit !== "mô tả"
  };
  if (lowRaw !== "" && lowRaw !== undefined && !isNaN(Number(lowRaw))) rec.low = Number(lowRaw);
  if (highRaw !== "" && highRaw !== undefined && !isNaN(Number(highRaw))) rec.high = Number(highRaw);
  rulePack.labCatalog.push(rec);
  saveDb(getCurrentPatient()?.id || null);
  closeModal();
  if (getCurrentPatient()) renderLabsSection(getCurrentPatient());
  if (uiState.activeSection === "repository") renderRepositorySection();
}

/* ==========================================================================
   12. SECTION 4: PRESCRIPTIONS & DAILY SAVED PRESCRIPTIONS
   ========================================================================== */
function getOrderRouteFormRank(order) {
  const route = String(order.route || "").toLowerCase().trim();
  const text = `${order.drugName || ""} ${order.regimen || order.dose || ""}`.toLowerCase();

  // 1. Truyền tĩnh mạch
  if (
    /\b(ttm|iv\s*drip|inf|drip)\b/.test(route) ||
    route.includes("truyền") ||
    /\b(truyền|ttm|chai|dịch truyền|nacl\s*0\.9%|ringer|glucose\s*5%)\b/.test(text)
  ) return 10;

  // 2. Tiêm tĩnh mạch
  if (
    /\b(iv|tmc|tm)\b/.test(route) ||
    route.includes("tiêm mạch") ||
    route.includes("tĩnh mạch")
  ) return 20;

  // 3. Tiêm bắp
  if (/\b(im|tb)\b/.test(route) || route.includes("tiêm bắp")) return 30;

  // 4. Tiêm dưới da
  if (/\b(sc|tdd)\b/.test(route) || route.includes("dưới da")) return 40;

  // Tiêm khác
  if (route.includes("tiêm")) return 45;

  // 5. Khí dung / Hít / Xịt
  if (
    /\b(kd|inh|mdi|dpi)\b/.test(route) ||
    route.includes("khí dung") ||
    route.includes("hít") ||
    text.includes("khí dung") ||
    text.includes("hít") ||
    text.includes("xịt")
  ) return 60;

  // 6. Đặt / Bôi / Nhỏ / Dán
  if (
    /\b(pr|top|eye|ear)\b/.test(route) ||
    /đặt|bôi|nhỏ|dán/.test(route) ||
    /đặt hậu môn|thuốc đạn|bôi ngoài|nhỏ mắt/.test(text)
  ) return 70;

  // 7. Đường uống (PO): Viên -> Gói -> Dung dịch/Ống uống
  if (/\b(gói|bột|sachet)\b/.test(text) || route.includes("gói")) return 55;
  if (/\b(siro|ống uống|hỗn dịch|giọt)\b/.test(text)) return 58;
  return 50; // Mặc định PO là dạng viên
}

function getOrderDrugClassRank(order) {
  const name = String(order.drugName || "").toLowerCase();
  const rules = (typeof DRUG_CLASS_RULES !== "undefined" && Array.isArray(DRUG_CLASS_RULES)) ? DRUG_CLASS_RULES : [];
  for (const rule of rules) {
    if (rule.keywords.some(kw => name.includes(kw))) {
      return rule.rank;
    }
  }
  return 90; // Nhóm khác (giảm đau, hô hấp, vitamin...)
}

function sortPatientOrders(orders) {
  if (!Array.isArray(orders)) return [];
  return orders.sort((a, b) => {
    const routeDiff = getOrderRouteFormRank(a) - getOrderRouteFormRank(b);
    if (routeDiff !== 0) return routeDiff;
    const classDiff = getOrderDrugClassRank(a) - getOrderDrugClassRank(b);
    if (classDiff !== 0) return classDiff;
    return String(a.drugName || "").localeCompare(String(b.drugName || ""), "vi");
  });
}

function handleOrderInputKeydown(e, field) {
  if (e.key !== "Enter" && e.keyCode !== 13) return;
  e.preventDefault();
  e.stopPropagation();
  document.querySelectorAll(".ac-menu.open").forEach(m => m.classList.remove("open"));

  const drugVal = (document.getElementById("rxDrugName")?.value || "").trim();
  const doseVal = (document.getElementById("rxDoseInput")?.value || "").trim();

  if (drugVal && doseVal) {
    addMedicationOrder();
    return;
  }

  if (typeof hideMobileKeyboard === "function") {
    hideMobileKeyboard(e.target);
  }
}

function renderOrdersSection(pt) {
  pt.saved_prescriptions = pt.saved_prescriptions || [];
  const badge = document.getElementById("savedRxCountBadge");
  if (badge) badge.textContent = pt.saved_prescriptions.length;

  const container = document.getElementById("ordersListContainer");
  const activeOrders = sortPatientOrders((pt.orders || []).filter(o => o.status !== "stopped"));

  if (activeOrders.length === 0) {
    container.innerHTML = `<div class="muted">Chưa có thuốc nào trong đơn hiện tại.</div>`;
    return;
  }

  container.innerHTML = activeOrders.map((o, idx) => `
    <div class="prob-item order-item-row" data-order-id="${o.id}" style="background:#fff;">
      <div class="prob-top">
        <div style="flex:1; min-width:0;">
          <span class="muted" style="font-weight:700;">${idx + 1}.</span>
          <strong>${escapeHtml(o.drugName)}</strong>
          <span class="badge badge-primary">${escapeHtml(o.route || "PO")}</span>
          <div style="margin-top:4px; font-weight:600; color:#0b2545;">Liều dùng: ${escapeHtml(o.regimen || o.dose || "")}</div>
        </div>
      </div>
    </div>
  `).join("");

  bindOrderLongPressHandlers(container);
}

function bindOrderLongPressHandlers(container) {
  if (!container) return;
  container.querySelectorAll(".order-item-row").forEach(row => {
    const orderId = row.dataset.orderId;
    if (!orderId) return;
    let timer = null;
    let startX = 0;
    let startY = 0;
    let triggered = false;

    const clearTimer = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      row.classList.remove("press-hold-active");
    };

    row.addEventListener("pointerdown", (e) => {
      if (e.button === 2) return;
      startX = e.clientX;
      startY = e.clientY;
      triggered = false;
      row.classList.add("press-hold-active");
      timer = setTimeout(() => {
        triggered = true;
        row.classList.remove("press-hold-active");
        openOrderActionSheet(orderId);
      }, 450);
    });

    row.addEventListener("pointermove", (e) => {
      if (!timer) return;
      if (Math.abs(e.clientX - startX) > 10 || Math.abs(e.clientY - startY) > 10) {
        clearTimer();
      }
    });

    row.addEventListener("pointerup", clearTimer);
    row.addEventListener("pointercancel", clearTimer);
    row.addEventListener("pointerleave", clearTimer);
    row.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      clearTimer();
      if (!triggered) openOrderActionSheet(orderId);
    });
  });
}

function openOrderActionSheet(orderId) {
  const pt = getCurrentPatient();
  const ord = (pt?.orders || []).find(o => o.id === orderId);
  if (!ord) return;

  const modal = document.getElementById("modalContent");
  modal.style.maxWidth = "440px";
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Thao tác thuốc trong đơn</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div style="margin-bottom:14px;">
      <div style="font-size:16px; font-weight:700; color:#0b2545;">${escapeHtml(ord.drugName)} <span class="badge badge-primary">${escapeHtml(ord.route || "PO")}</span></div>
      <div class="muted" style="margin-top:4px;">Liều dùng: <b>${escapeHtml(ord.regimen || ord.dose || "")}</b></div>
    </div>
    <div style="display:flex; flex-direction:column; gap:8px;">
      <button type="button" class="btn-primary" style="width:100%;" onclick="openEditOrderModal('${orderId}')">Sửa liều / cách dùng</button>
      <button type="button" class="btn-danger" style="width:100%;" onclick="closeModal(); stopOrder('${orderId}');">⏹ Ngừng thuốc</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function addMedicationOrder() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const drugInp = document.getElementById("rxDrugName");
  const routeInp = document.getElementById("rxRoute");
  const doseInp = document.getElementById("rxDoseInput");

  const drugName = (drugInp?.value || "").trim();
  const route = (routeInp?.value || "PO").trim() || "PO";
  const regimen = (doseInp?.value || "").trim();

  if (!drugName) {
    showToast("Vui lòng nhập Tên thuốc.", "warn");
    drugInp?.focus();
    return;
  }
  if (!regimen) {
    showToast("Vui lòng nhập Liều dùng.", "warn");
    doseInp?.focus();
    return;
  }

  pushUndoSnapshot();
  recordDoseHistory(drugName, route, regimen);
  pt.orders = pt.orders || [];
  pt.orders.push({
    id: "ORD-" + Date.now(),
    drugName,
    route,
    regimen,
    note: "",
    status: "active"
  });
  sortPatientOrders(pt.orders);

  if (drugInp) drugInp.value = "";
  if (doseInp) doseInp.value = "";
  if (routeInp) routeInp.value = "PO";

  saveDb(pt.id);
  renderOrdersSection(pt);
  enhanceAllInputsWithClearAndSuggest();
  showToast(`Đã thêm ${drugName} vào đơn`);
  if (document.activeElement && (document.activeElement === drugInp || document.activeElement === doseInp || document.activeElement === routeInp)) {
    document.activeElement.blur();
  }
}

function openEditOrderModal(orderId) {
  const pt = getCurrentPatient();
  const ord = (pt.orders || []).find(o => o.id === orderId);
  if (!ord) return;
  const modal = document.getElementById("modalContent");
  modal.style.maxWidth = "";
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Sửa y lệnh — ${escapeHtml(ord.drugName)}</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <label>Cách dùng</label>
    <input type="text" id="edtOrdRoute" value="${escapeHtml(ord.route || "PO")}" />
    <label style="margin-top:8px;">Liều dùng</label>
    <input type="text" id="edtOrdRegimen" value="${escapeHtml(ord.regimen || ord.dose || "")}"
      onkeydown="if(event.key==='Enter'||event.keyCode===13){event.preventDefault(); saveEditedOrder('${orderId}');}" />
    <div style="margin-top:12px;"><button class="btn-primary" style="width:100%;" onclick="saveEditedOrder('${orderId}')">Lưu thay đổi</button></div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveEditedOrder(orderId) {
  const pt = getCurrentPatient();
  const ord = (pt.orders || []).find(o => o.id === orderId);
  if (!ord) return;
  const newRoute = document.getElementById("edtOrdRoute").value.trim() || "PO";
  const newRegimen = document.getElementById("edtOrdRegimen").value.trim();
  if (!newRegimen) return alert("Nhập liều dùng.");
  askConfirm("Lưu thay đổi y lệnh", `Cập nhật ${ord.drugName}: ${newRegimen} (${newRoute})?`, () => {
    pushUndoSnapshot();
    ord.route = newRoute;
    ord.regimen = newRegimen;
    recordDoseHistory(ord.drugName, newRoute, newRegimen);
    sortPatientOrders(pt.orders);
    saveDb(pt.id);
    closeModal();
    renderOrdersSection(pt);
  });
}

function stopOrder(orderId) {
  const pt = getCurrentPatient();
  const ord = (pt.orders || []).find(o => o.id === orderId);
  if (!ord) return;
  askConfirm("Ngừng thuốc trong đơn", `Ngừng thuốc "${ord.drugName}" (${ord.regimen || ""})?`, () => {
    pushUndoSnapshot();
    ord.status = "stopped";
    saveDb(pt.id);
    renderOrdersSection(pt);
    showToast(`Đã ngừng ${ord.drugName}`);
  }, true);
}

function saveCurrentPrescriptionSnapshot() {
  const pt = getCurrentPatient();
  if (!pt) return;
  const activeOrders = (pt.orders || []).filter(o => o.status !== "stopped");
  if (activeOrders.length === 0) return alert("Chưa có thuốc nào trong đơn để lưu.");

  const now = new Date();
  const dateStr = getLocalDateStr(now);
  const timeStr = now.toTimeString().slice(0, 5);

  askConfirm("Lưu đơn thuốc theo ngày", `Lưu đơn thuốc gồm ${activeOrders.length} thuốc cho ngày ${dateStr} (${timeStr})?`, () => {
    pushUndoSnapshot();
    pt.saved_prescriptions = pt.saved_prescriptions || [];
    pt.saved_prescriptions.unshift({
      id: "RX-" + Date.now(),
      date: dateStr,
      time: timeStr,
      timestamp: `${dateStr} ${timeStr}`,
      items: activeOrders.map(o => ({
        drugName: o.drugName,
        route: o.route || "PO",
        regimen: o.regimen || o.dose || ""
      }))
    });
    saveDb(pt.id);
    renderOrdersSection(pt);
  });
}

function openSavedPrescriptionsModal() {
  const pt = getCurrentPatient();
  if (!pt) return;
  pt.saved_prescriptions = pt.saved_prescriptions || [];
  const modal = document.getElementById("modalContent");

  modal.innerHTML = `
    <div class="modal-header">
      <strong>Đơn thuốc đã lưu theo ngày — ${escapeHtml(pt.display_name)}</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    ${pt.saved_prescriptions.length === 0
      ? `<div class="muted" style="padding:14px 0;">Chưa có đơn thuốc nào được lưu theo ngày. Bấm <b>Lưu đơn thuốc</b> để lưu bản chụp đơn hiện tại.</div>`
      : pt.saved_prescriptions.map((rx, idx) => `
          <div class="saved-rx-card">
            <div class="prob-top" style="margin-bottom:6px;">
              <div>
                <strong>Ngày ${typeof formatDateDDMM === "function" ? formatDateDDMM(rx.date, true) : rx.date}</strong> <span class="muted">(${rx.time || ""})</span>
                <span class="badge badge-ok">${rx.items.length} thuốc</span>
              </div>
              <div style="display:flex; gap:5px;">
                <button class="btn-xs" onclick="openPrescriptionAuditModal(${idx})">🩺 Duyệt đơn</button>
                <button class="btn-xs btn-primary" onclick="restoreSavedPrescription(${idx})">Nạp lại vào đơn</button>
                <button class="btn-xs btn-danger" onclick="deleteSavedPrescription(${idx})">Xóa</button>
              </div>
            </div>
            ${rx.items.map((it, i) => `
              <div style="font-size:13.5px; padding:2px 0;">
                ${i + 1}. <strong>${escapeHtml(it.drugName)}</strong> [${escapeHtml(it.route)}] — ${escapeHtml(it.regimen)}
              </div>
            `).join("")}
          </div>
        `).join("")
    }
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function restoreSavedPrescription(idx) {
  const pt = getCurrentPatient();
  if (!pt || !pt.saved_prescriptions || !pt.saved_prescriptions[idx]) return;
  const rx = pt.saved_prescriptions[idx];
  askConfirm("Nạp lại đơn thuốc đã lưu", `Nạp ${rx.items.length} thuốc từ đơn ngày ${typeof formatDateDDMM === "function" ? formatDateDDMM(rx.date, true) : rx.date} vào đơn hiện tại?`, () => {
    pushUndoSnapshot();
    pt.orders = rx.items.map((it, i) => ({
      id: "ORD-" + Date.now() + "-" + i,
      drugName: it.drugName,
      route: it.route || "PO",
      regimen: it.regimen || "",
      note: "",
      status: "active"
    }));
    saveDb(pt.id);
    closeModal();
    renderOrdersSection(pt);
  });
}

function deleteSavedPrescription(idx) {
  const pt = getCurrentPatient();
  if (!pt || !pt.saved_prescriptions || !pt.saved_prescriptions[idx]) return;
  const rx = pt.saved_prescriptions[idx];
  askConfirm("Xóa đơn thuốc đã lưu", `Xóa bản lưu đơn thuốc ngày ${typeof formatDateDDMM === "function" ? formatDateDDMM(rx.date, true) : rx.date} (${rx.time || ""})?`, () => {
    pushUndoSnapshot();
    pt.saved_prescriptions.splice(idx, 1);
    saveDb(pt.id);
    openSavedPrescriptionsModal();
  }, true);
}


/* ==========================================================================
   PER-DISEASE HISTORY LIST & INLINE SCHEMA EDITOR
   ========================================================================== */
function parseHistoryLinesList(rawText) {
  return String(rawText || "")
    .split(/\r?\n/)
    .map(s => s.replace(/^\s*[-•*]\s*/, "").trim())
    .filter(Boolean);
}

function parseSingleHistoryLine(line) {
  const clean = String(line || "").replace(/^\s*[-•*]\s*/, "").trim();
  const openIdx = clean.indexOf("(");
  const closeIdx = clean.lastIndexOf(")");
  let baseName = clean;
  let inner = "";
  if (openIdx > 0 && closeIdx > openIdx) {
    baseName = clean.slice(0, openIdx).trim();
    inner = clean.slice(openIdx + 1, closeIdx).trim();
  }
  const fieldsMap = {};
  const extraParts = [];
  if (inner) {
    inner.split(/[,;]+/).map(p => p.trim()).filter(Boolean).forEach(part => {
      const ci = part.indexOf(":");
      if (ci > 0) {
        const k = part.slice(0, ci).trim();
        const v = part.slice(ci + 1).trim();
        if (k) fieldsMap[k.toLowerCase()] = v;
      } else {
        extraParts.push(part);
      }
    });
  }
  return { raw: clean, name: baseName, fieldsMap, extra: extraParts.join(", ") };
}

function findHistorySchemaForDisease(diseaseName) {
  const schemas = (typeof rulePack !== "undefined" && rulePack.historyTagSchemas) ? rulePack.historyTagSchemas : [];
  const q = String(diseaseName || "").trim().toLowerCase();
  if (!q) return null;
  let found = schemas.find(s => (s.label || "").trim().toLowerCase() === q);
  if (found) return found;
  found = schemas.find(s => {
    const lbl = (s.label || "").trim().toLowerCase();
    return lbl && (q.includes(lbl) || lbl.includes(q));
  });
  return found || null;
}

function onRawHistoryTextareaInput() {
  const pt = getCurrentPatient();
  if (pt) renderHistoryItemsList(pt);
}

function toggleHistoryItemExpand(idx, ev) {
  if (ev && ev.currentTarget && ev.currentTarget.closest(".hist-item-card")?.dataset.justDragged === "1") return;
  uiState.expandedHistoryIdx = (uiState.expandedHistoryIdx === idx) ? null : idx;
  const pt = getCurrentPatient();
  if (pt) {
    renderHistoryItemsList(pt);
    enhanceAllInputsWithClearAndSuggest(document.getElementById("historyItemsList"));
  }
}

function renderHistoryItemsList(pt) {
  const container = document.getElementById("historyItemsList");
  const ta = document.getElementById("txtOtherHistory");
  if (!container || !ta) return;

  const lines = parseHistoryLinesList(ta.value);
  if (!lines.length) {
    uiState.expandedHistoryIdx = null;
    container.innerHTML = `<div class="muted" style="padding:6px 0;">Chưa có bệnh tiền sử nào. Chọn hoặc nhập bệnh ở ô phía trên rồi bấm <b>+ Thêm</b>.</div>`;
    return;
  }

  if (typeof uiState.expandedHistoryIdx === "number" && uiState.expandedHistoryIdx >= lines.length) {
    uiState.expandedHistoryIdx = null;
  }

  container.innerHTML = lines.map((line, idx) => {
    const parsed = parseSingleHistoryLine(line);
    const schema = findHistorySchemaForDisease(parsed.name);
    const isExpanded = uiState.expandedHistoryIdx === idx;
    const fallbackFields = (typeof DEFAULT_HISTORY_FIELDS !== "undefined") ? DEFAULT_HISTORY_FIELDS : [{ key: "duration", label: "Thời gian", placeholder: "VD: 5 năm" }, { key: "prior_treatment", label: "Điều trị đã làm", placeholder: "VD: Thuốc duy trì, phẫu thuật..." }];
    const fields = (schema && Array.isArray(schema.suggestedFields) && schema.suggestedFields.length) ? schema.suggestedFields : fallbackFields;

    const matchedKeys = new Set();
    const fieldValues = fields.map(f => {
      const fKeyLower = (f.label || "").trim().toLowerCase();
      let val = parsed.fieldsMap[fKeyLower] || "";
      if (val) {
        matchedKeys.add(fKeyLower);
      } else {
        const partialKey = Object.keys(parsed.fieldsMap).find(k => k.includes(fKeyLower) || fKeyLower.includes(k));
        if (partialKey) {
          val = parsed.fieldsMap[partialKey];
          matchedKeys.add(partialKey);
        }
      }
      return { field: f, val };
    });

    const leftoverKv = Object.entries(parsed.fieldsMap)
      .filter(([k]) => !matchedKeys.has(k))
      .map(([k, v]) => `${k}: ${v}`);
    const extraCombined = [...leftoverKv, parsed.extra].filter(Boolean).join(", ");

    const detailPreview = line.includes("(")
      ? line.slice(line.indexOf("("))
      : "";

    return `
      <div class="hist-item-card ${isExpanded ? "is-expanded" : ""}" data-hist-idx="${idx}">
        <div class="hist-item-header" onclick="toggleHistoryItemExpand(${idx}, event)">
          <span class="dx-drag-handle" title="Ấn giữ và kéo để đổi vị trí">☰</span>
          <div style="flex:1; min-width:0;">
            <div class="hist-item-title">${idx + 1}. ${escapeHtml(parsed.name)}</div>
            ${detailPreview ? `<div class="hist-item-sub">${escapeHtml(detailPreview)}</div>` : `<div class="hist-item-sub">Chạm để sửa thông tin chi tiết</div>`}
          </div>
          <div style="display:flex; gap:5px; align-items:center; flex-shrink:0;" onclick="event.stopPropagation()">
            <button type="button" class="btn-xs btn-danger" onclick="deleteHistoryItem(${idx})" title="Xóa bệnh này">×</button>
          </div>
        </div>
        ${isExpanded ? `
          <div class="hist-item-editor">
            <div style="margin-bottom:8px;">
              <label>Tên bệnh tiền sử</label>
              <input type="text" id="histEditName_${idx}" value="${escapeHtml(parsed.name)}"
                onkeydown="if(event.key==='Enter'){event.preventDefault(); saveEditedHistoryItem(${idx});}" />
            </div>
            ${fieldValues.length ? `
              <div class="dx-schema-box" style="margin-bottom:8px;">
                <div class="dx-schema-title">
                  <span>Các trường thông tin (${escapeHtml(schema ? schema.label : parsed.name)})</span>
                </div>
                <div class="dx-schema-grid">
                  ${fieldValues.map(({ field, val }, fIdx) => `
                    <div>
                      <label>${escapeHtml(field.label)}</label>
                      <input type="text" class="hist-edit-field-${idx}" data-field-label="${escapeHtml(field.label)}"
                        value="${escapeHtml(val)}" placeholder="${escapeHtml(field.placeholder || ("Nhập " + field.label.toLowerCase() + "..."))}"
                        onkeydown="if(event.key==='Enter'){event.preventDefault(); saveEditedHistoryItem(${idx});}" />
                    </div>
                  `).join("")}
                </div>
              </div>
            ` : ""}
            <div style="margin-bottom:10px;">
              <label>Ghi chú / Thông tin bổ sung khác</label>
              <input type="text" id="histEditExtra_${idx}" value="${escapeHtml(extraCombined)}"
                placeholder="VD: Thuốc đang duy trì, biến chứng, năm phát hiện..."
                onkeydown="if(event.key==='Enter'){event.preventDefault(); saveEditedHistoryItem(${idx});}" />
            </div>
            <div style="display:flex; gap:6px; justify-content:flex-end; flex-wrap:wrap;">
              <button type="button" class="btn-xs" onclick="toggleHistoryItemExpand(${idx})">Hủy</button>
              <button type="button" class="btn-xs btn-primary" onclick="saveEditedHistoryItem(${idx})">✓ Lưu thông tin bệnh</button>
            </div>
          </div>
        ` : ""}
      </div>
    `;
  }).join("");

  enhanceAllInputsWithClearAndSuggest(container);
}

function saveEditedHistoryItem(idx) {
  const pt = getCurrentPatient();
  const ta = document.getElementById("txtOtherHistory");
  if (!pt || !ta) return;

  const lines = parseHistoryLinesList(ta.value);
  if (idx < 0 || idx >= lines.length) return;

  const name = (document.getElementById(`histEditName_${idx}`)?.value || "").trim();
  if (!name) return showToast("Vui lòng nhập tên bệnh.", "warn");

  const detailParts = [];
  document.querySelectorAll(`.hist-edit-field-${idx}`).forEach(inp => {
    const lbl = (inp.dataset.fieldLabel || "").trim();
    const val = (inp.value || "").trim();
    if (lbl && val) detailParts.push(`${lbl}: ${val}`);
  });

  const extra = (document.getElementById(`histEditExtra_${idx}`)?.value || "").trim();
  if (extra) detailParts.push(extra);

  const formattedLine = detailParts.length ? `${name} (${detailParts.join(", ")})` : name;
  lines[idx] = formattedLine;

  pushUndoSnapshot();
  const joined = lines.join("\n");
  ta.value = joined;
  pt.history_tags = [];
  pt.other_history_text = joined;
  uiState.expandedHistoryIdx = null;

  hideMobileKeyboard(document.activeElement);
  saveDb(pt.id);
  renderHistoryItemsList(pt);
  renderMedicalRecordViewMode(pt);
  showToast(`Đã cập nhật tiền sử: ${name}`);
}

function deleteHistoryItem(idx) {
  const pt = getCurrentPatient();
  const ta = document.getElementById("txtOtherHistory");
  if (!pt || !ta) return;

  const lines = parseHistoryLinesList(ta.value);
  const target = lines[idx];
  if (!target) return;

  askConfirm("Xóa bệnh tiền sử", `Xóa "${target}" khỏi tiền sử bệnh?`, () => {
    pushUndoSnapshot();
    lines.splice(idx, 1);
    const joined = lines.join("\n");
    ta.value = joined;
    pt.history_tags = [];
    pt.other_history_text = joined;
    uiState.expandedHistoryIdx = null;
    saveDb(pt.id);
    renderHistoryItemsList(pt);
    renderMedicalRecordViewMode(pt);
    showToast("Đã xóa bệnh khỏi tiền sử");
  }, true);
}

(function attachHistorySyncHooks() {
  if (typeof window.confirmHistorySchemaEntry === "function" && !window.confirmHistorySchemaEntry.__histHooked) {
    const _origConfirmHist = window.confirmHistorySchemaEntry;
    const wrappedConfirm = function (...args) {
      const res = _origConfirmHist.apply(this, args);
      const pt = getCurrentPatient();
      if (pt) {
        renderHistoryItemsList(pt);
        renderMedicalRecordViewMode(pt);
      }
      return res;
    };
    wrappedConfirm.__histHooked = true;
    window.confirmHistorySchemaEntry = wrappedConfirm;
  }

  if (typeof window.saveDb === "function" && !window.saveDb.__histHooked) {
    const _origSaveDb = window.saveDb;
    const wrappedSaveDb = function (...args) {
      const res = _origSaveDb.apply(this, args);
      try {
        if (typeof uiState !== "undefined" && uiState.activeSection === "intake" && uiState.medicalRecordMode === "edit") {
          const pt = getCurrentPatient();
          const ta = document.getElementById("txtOtherHistory");
          if (pt && ta && typeof pt.other_history_text === "string" && ta.value.trim() !== pt.other_history_text.trim()) {
            ta.value = pt.other_history_text;
            renderHistoryItemsList(pt);
          } else if (pt && ta) {
            const listEl = document.getElementById("historyItemsList");
            const curCount = listEl ? listEl.querySelectorAll(".hist-item-card").length : 0;
            const lineCount = parseHistoryLinesList(ta.value).length;
            if (curCount !== lineCount) renderHistoryItemsList(pt);
          }
        }
      } catch (_) {}
      return res;
    };
    wrappedSaveDb.__histHooked = true;
    window.saveDb = wrappedSaveDb;
  }
})();

/* ==========================================================================
   11B. INLINE CLS CHARTS, OVERVIEW LAB PICKER & IMPORT RX JSON
   ========================================================================== */
function toggleClsChartCode(code) {
  if (!(uiState.selectedBatchLabCodes instanceof Set)) {
    uiState.selectedBatchLabCodes = new Set();
  }
  if (uiState.selectedBatchLabCodes.has(code)) {
    uiState.selectedBatchLabCodes.delete(code);
  } else {
    uiState.selectedBatchLabCodes.add(code);
  }
  saveClsChartCodes(uiState.selectedBatchLabCodes);
  const pt = getCurrentPatient();
  if (pt) renderLabsSection(pt);
}

function toggleLabMultiSelectPool() {
  const pool = document.getElementById("labMultiSelectPool");
  const btn = document.getElementById("btnToggleLabPool");
  if (!pool) return;
  const isHidden = pool.style.display === "none" || getComputedStyle(pool).display === "none";
  pool.style.display = isHidden ? "flex" : "none";
  if (btn) btn.textContent = isHidden ? "⚙ Ẩn chọn chỉ số ▴" : "⚙ Chọn chỉ số ▾";
}

function renderClsPendingUpdateBanner(pt) {
  const banner = document.getElementById("clsPendingUpdateBanner");
  if (!banner || !pt) return;

  const manualItems = (pt.lab_results || []).filter(r => /tự\s*cập\s*nhật/i.test(String(r.value || "")));

  const rounds = Array.isArray(pt.rounds) ? pt.rounds : [];
  const latestWithNext = rounds.find(r => Array.isArray(r.nextLabs) && r.nextLabs.length > 0);
  let nextPending = [];
  let roundDispDate = "";
  if (latestWithNext) {
    const roundDate = String(latestWithNext.timestamp || "").slice(0, 10);
    roundDispDate = typeof formatDateDDMM === "function" ? formatDateDDMM(roundDate, true) : roundDate;
    const recentLabs = (pt.lab_results || []).filter(l => !roundDate || String(l.date || "") >= roundDate);
    nextPending = latestWithNext.nextLabs.filter(req => {
      const tokens = String(req || "").toLowerCase().split(/[\s,;/()+]+/).filter(t => t.length >= 2);
      if (!tokens.length) return true;
      return !recentLabs.some(l => {
        const hay = `${l.code || ""} ${l.name || ""}`.toLowerCase();
        return tokens.some(tk => hay.includes(tk)) && !/tự\s*cập\s*nhật/i.test(String(l.value || ""));
      });
    });
  }

  if (!manualItems.length && !nextPending.length) {
    banner.style.display = "none";
    banner.innerHTML = "";
    return;
  }

  const parts = [];
  if (manualItems.length) {
    const chips = manualItems.map(it => {
      const d = it.date && typeof formatDateDDMM === "function" ? formatDateDDMM(it.date, true) : (it.date || "");
      return `<button type="button" class="btn-xs btn-primary" style="margin:2px 4px 2px 0;" onclick="openEditLabModal('${escapeHtml(it.id)}')">${escapeHtml(it.name || it.code)}${d ? ` (${escapeHtml(d)})` : ""}</button>`;
    }).join("");
    parts.push(`
      <div style="width:100%;">
        <strong>⚠️ Có ${manualItems.length} CLS cần tự cập nhật kết quả:</strong>
        <div style="display:flex; flex-wrap:wrap; margin-top:4px;">${chips}</div>
      </div>
    `);
  }
  if (nextPending.length) {
    parts.push(`
      <div style="width:100%; ${manualItems.length ? "margin-top:6px; padding-top:6px; border-top:1px dashed #f59e0b;" : ""}">
        <strong>🔔 Đề nghị CLS cần cập nhật</strong>${roundDispDate ? ` <span class="muted">(ngày ${escapeHtml(roundDispDate)})</span>` : ""}:
        <span>${nextPending.map(x => escapeHtml(x)).join(", ")}</span>
      </div>
    `);
  }

  banner.style.display = "flex";
  banner.style.flexDirection = "column";
  banner.style.alignItems = "flex-start";
  banner.innerHTML = parts.join("");
}

function renderInlineLabMatrixTable(pt) {
  const box = document.getElementById("labInlineMatrixTableContainer");
  if (!box || !pt) return;
  const selectedCodes = Array.from(uiState.selectedBatchLabCodes || []);
  if (!selectedCodes.length) {
    box.innerHTML = `<div class="muted" style="padding:6px 0;">Chưa chọn chỉ số nào. Bấm <b>📋 Danh mục</b> để chọn chỉ số theo dõi.</div>`;
    return;
  }

  const allLabs = Array.isArray(pt.lab_results) ? pt.lab_results : [];
  const relevantRows = [];
  const timeSlotSet = new Set();

  selectedCodes.forEach(code => {
    const items = allLabs.filter(r => r.code === code);
    if (!items.length) return;
    const meta = (rulePack.labCatalog || []).find(c => c.code === code);
    const name = meta ? meta.name : (items[0].name || code);
    const unit = meta ? meta.unit : (items[0].unit || "");
    const extra = (typeof EXTRA_LAB_RANGES !== "undefined") ? EXTRA_LAB_RANGES[String(code).toUpperCase()] : null;
    const low = meta?.low !== undefined ? meta.low : (extra ? extra[0] : undefined);
    const high = meta?.high !== undefined ? meta.high : (extra ? extra[1] : undefined);
    const refStr = meta?.ref || ((low !== undefined && high !== undefined) ? (low === 0 ? `< ${high}` : `${low}–${high}`) : (items[0].ref || ""));

    const cellMap = {};
    items.forEach(r => {
      const slot = `${r.date || ""} ${r.time || "00:00"}`.trim();
      timeSlotSet.add(slot);
      cellMap[slot] = r;
    });
    relevantRows.push({ code, name, unit, refStr, cellMap });
  });

  if (!relevantRows.length) {
    box.innerHTML = `<div class="muted" style="padding:6px 0;">Các chỉ số đang chọn (${escapeHtml(selectedCodes.join(", "))}) chưa có kết quả ở bệnh nhân này.</div>`;
    return;
  }

  const slots = Array.from(timeSlotSet).sort((a, b) => b.localeCompare(a));

  box.innerHTML = `
    <div class="table-scroll" style="max-height:360px;">
      <table class="cls-compact-matrix">
        <thead>
          <tr>
            <th class="cls-name-col">Chỉ số<div class="cls-matrix-unit">(Đơn vị)</div></th>
            <th class="cls-bt-col">BT</th>
            ${slots.map(s => {
              const parts = s.split(" ");
              const dShort = parts[0] ? (typeof formatDateDDMM === "function" ? formatDateDDMM(parts[0]) : parts[0].slice(5)) : "-";
              const tShort = parts[1] && parts[1] !== "00:00" ? parts[1] : "";
              return `<th class="cls-date-col"><span class="cls-date-line">${escapeHtml(dShort)}</span>${tShort ? `<span class="cls-time-line">${escapeHtml(tShort)}</span>` : ""}</th>`;
            }).join("")}
          </tr>
        </thead>
        <tbody>
          ${relevantRows.map(row => `
            <tr>
              <td class="cls-name-col" style="cursor:pointer;" onclick="openSingleLabTrendModal('${escapeHtml(row.code)}')" title="Chạm để xem biểu đồ diễn tiến">
                <div class="cls-matrix-name">${escapeHtml(row.name)}</div>
                ${row.unit && row.unit !== "mô tả" ? `<div class="cls-matrix-unit">(${escapeHtml(row.unit)})</div>` : ""}
              </td>
              <td class="cls-bt-col muted">${escapeHtml(row.refStr || "-")}</td>
              ${slots.map(s => {
                const it = row.cellMap[s];
                if (!it) return `<td class="cls-date-col muted">-</td>`;
                const abn = isLabAbnormal(it);
                const dir = (typeof getLabDirectionTag === "function") ? getLabDirectionTag(it).dir : (abn ? "!" : "");
                return `<td class="cls-date-col" style="cursor:pointer; ${abn ? "color:#b91c1c; font-weight:700; background:#fef2f2;" : ""}"
                  ondblclick="event.stopPropagation(); openEditLabModal('${escapeHtml(it.id || "")}')"
                  onclick="openSingleLabTrendModal('${escapeHtml(row.code)}')"
                  title="Chạm xem biểu đồ • Chạm đúp sửa/xóa">
                  ${escapeHtml(it.value)}${abn && dir ? `<span style="font-size:10px; margin-left:1px;">${escapeHtml(dir)}</span>` : ""}
                </td>`;
              }).join("")}
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
    <div class="muted" style="font-size:11.5px; margin-top:4px;">Chạm tên chỉ số hoặc ô số để xem biểu đồ • Chạm đúp ô số để sửa/xóa.</div>
  `;
}

function buildGroupedLabPickerModalHtml(opts) {
  const { title, subtitle, allItems, availSet, selectedSet, chkClass, listId, searchId, saveFn, clearFn } = opts;
  const getGrp = (c) => (
    typeof getNormalizedLabGroup === "function"
      ? getNormalizedLabGroup(c)
      : (typeof normalizeLabGroupName === "function"
          ? normalizeLabGroupName(c.group, c.code, c.name)
          : (String(c.group || "CLS khác").trim() || "CLS khác"))
  );
  const dedupedMap = new Map();
  (allItems || []).forEach(c => {
    if (!c || !c.code) return;
    const g = getGrp(c);
    const canonCode = typeof canonicalizeLabCode === "function" ? canonicalizeLabCode(c.code) : String(c.code).toUpperCase();
    const baseName = typeof normalizeLabDedupName === "function" ? normalizeLabDedupName(c.name || c.code) : String(c.name || c.code).toLowerCase();
    const k = `${g}::${baseName || canonCode}`;
    const prev = dedupedMap.get(k);
    if (!prev || (!availSet.has(prev.code) && availSet.has(c.code))) {
      dedupedMap.set(k, c);
    }
  });
  const sortedItems = Array.from(dedupedMap.values()).sort((a, b) =>
    String(a.name || a.code || "").localeCompare(String(b.name || b.code || ""), "vi", { sensitivity: "base" })
  );
  const groups = Array.from(new Set(sortedItems.map(c => getGrp(c))))
    .sort((a, b) => a.localeCompare(b, "vi", { sensitivity: "base" }));

  return `
    <div class="modal-header">
      <strong>${title}</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div class="muted" style="margin-bottom:8px;">${subtitle}</div>
    <div class="lab-picker-group-grid" id="${listId}_groupBar">
      <button type="button" class="chip lab-picker-group-btn active" data-grp="ALL" onclick="filterPickerByGroup('${listId}', '${searchId}', 'ALL', this)">Tất cả (${sortedItems.length})</button>
      ${groups.map(g => {
        const cnt = sortedItems.filter(c => getGrp(c) === g).length;
        return `<button type="button" class="chip lab-picker-group-btn" data-grp="${escapeHtml(g)}" onclick="filterPickerByGroup('${listId}', '${searchId}', this.dataset.grp, this)">${escapeHtml(g)} (${cnt})</button>`;
      }).join("")}
    </div>
    <div style="display:flex; gap:6px; align-items:center; margin-bottom:8px;">
      <input type="text" id="${searchId}" placeholder="Tìm tên hoặc mã xét nghiệm..." oninput="applyPickerModalFilters('${listId}', '${searchId}')" style="flex:1;" />
      <button type="button" class="btn-xs btn-danger" onclick="${clearFn}()">Bỏ chọn hết</button>
    </div>
    <div id="${listId}" class="lab-picker-item-grid" data-active-group="ALL">
      ${sortedItems.map(c => {
        const g = getGrp(c);
        return `
          <label class="check-item-row" data-group="${escapeHtml(g)}" data-search="${escapeHtml((c.name + ' ' + c.code + ' ' + g).toLowerCase())}" style="margin:0; padding:6px 8px; font-size:13px;">
            <input type="checkbox" class="${chkClass}" value="${escapeHtml(c.code)}" ${selectedSet.has(c.code) ? "checked" : ""} />
            <span style="flex:1; word-break:break-word;">${escapeHtml(c.name)} ${availSet.has(c.code) ? '<span class="badge badge-ok" style="font-size:10px;">✓</span>' : ""}</span>
          </label>
        `;
      }).join("")}
    </div>
    <div style="margin-top:12px; display:flex; gap:8px;">
      <button type="button" class="btn-primary" style="flex:1;" onclick="${saveFn}()">Lưu lựa chọn</button>
    </div>
  `;
}

function filterPickerByGroup(listId, searchId, groupVal, btnEl) {
  const list = document.getElementById(listId);
  const bar = document.getElementById(`${listId}_groupBar`);
  if (list) list.dataset.activeGroup = groupVal || "ALL";
  if (bar) {
    bar.querySelectorAll(".chip").forEach(ch => ch.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");
  }
  applyPickerModalFilters(listId, searchId);
}

function applyPickerModalFilters(listId, searchId) {
  const list = document.getElementById(listId);
  if (!list) return;
  const activeGroup = list.dataset.activeGroup || "ALL";
  const q = String(document.getElementById(searchId)?.value || "").trim().toLowerCase();
  list.querySelectorAll("[data-search]").forEach(row => {
    const matchGrp = activeGroup === "ALL" || row.dataset.group === activeGroup;
    const matchSearch = !q || row.dataset.search.includes(q);
    row.style.display = (matchGrp && matchSearch) ? "" : "none";
  });
}

function clearClsChartPickerChecks() {
  document.querySelectorAll(".cls-chart-pick-chk").forEach(chk => { chk.checked = false; });
}

function clearOverviewLabPickerChecks() {
  document.querySelectorAll(".ov-lab-pick-chk").forEach(chk => { chk.checked = false; });
}

function filterPickerCatalogForCbc(items) {
  const keepCbc = new Set(["WBC", "HGB", "PLT"]);
  return (items || []).filter(c => {
    const grp = typeof getNormalizedLabGroup === "function"
      ? getNormalizedLabGroup(c)
      : (typeof normalizeLabGroupName === "function" ? normalizeLabGroupName(c.group, c.code, c.name) : String(c.group || ""));
    if (grp === "Công thức máu") {
      return keepCbc.has(String(c.code || "").toUpperCase());
    }
    if (grp === "Nước tiểu") {
      if (typeof getUrinePrimarySlotIndex === "function") return getUrinePrimarySlotIndex(c) !== -1;
      return ["URINE_GLU", "URINE_KET", "URINE_PRO", "URINE_BLD", "URINE_NIT", "URINE_LEU"].includes(String(c.code || "").toUpperCase());
    }
    return true;
  });
}

function openClsChartPickerModal() {
  const pt = getCurrentPatient();
  if (typeof ensureAllLabsInCatalog === "function") ensureAllLabsInCatalog();
  if (typeof syncPatientLabsIntoCatalog === "function") syncPatientLabsIntoCatalog(pt);
  const availSet = new Set((pt?.lab_results || []).map(r => r.code));
  const catalog = filterPickerCatalogForCbc(rulePack.labCatalog || []);
  const selected = uiState.selectedBatchLabCodes instanceof Set ? uiState.selectedBatchLabCodes : new Set();

  const modal = document.getElementById("modalContent");
  modal.innerHTML = buildGroupedLabPickerModalHtml({
    title: "📋 Chọn chỉ số hiển thị bảng diễn tiến CLS",
    subtitle: "Sắp xếp A–Z. Bấm vào tên nhóm để xem các chỉ số trong nhóm rồi chọn từng chỉ số cần theo dõi.",
    allItems: catalog,
    availSet,
    selectedSet: selected,
    chkClass: "cls-chart-pick-chk",
    listId: "clsChartPickerList",
    searchId: "clsChartPickerSearch",
    saveFn: "saveClsChartPickerModal",
    clearFn: "clearClsChartPickerChecks"
  });
  document.getElementById("modalBackdrop").classList.add("open");
}

function saveClsChartPickerModal() {
  const nextSet = new Set();
  document.querySelectorAll(".cls-chart-pick-chk:checked").forEach(chk => nextSet.add(chk.value));
  uiState.selectedBatchLabCodes = nextSet;
  saveClsChartCodes(nextSet);
  closeModal();
  const pt = getCurrentPatient();
  if (pt) renderLabsSection(pt);
  showToast(`Đã lưu ${nextSet.size} chỉ số CLS theo dõi`);
}

function openOverviewLabPickerModal() {
  const pt = getCurrentPatient();
  if (typeof ensureAllLabsInCatalog === "function") ensureAllLabsInCatalog();
  if (typeof syncPatientLabsIntoCatalog === "function") syncPatientLabsIntoCatalog(pt);
  const availSet = new Set((pt?.lab_results || []).map(r => r.code));
  const catalog = rulePack.labCatalog || [];
  const extraCodes = Array.from(availSet).filter(code => !catalog.some(c => c.code === code)).map(code => {
    const it = (pt?.lab_results || []).find(r => r.code === code);
    return { code, name: it?.name || code, group: it?.group || "Khác" };
  });
  const allItems = filterPickerCatalogForCbc([...catalog, ...extraCodes]);
  const selected = uiState.selectedOverviewLabCodes instanceof Set ? uiState.selectedOverviewLabCodes : new Set();

  const modal = document.getElementById("modalContent");
  modal.innerHTML = buildGroupedLabPickerModalHtml({
    title: "⚙ Chọn chỉ số CLS hiển thị trên Tổng quan",
    subtitle: "Sắp xếp A–Z. Bấm vào nhóm để lọc chỉ số trong nhóm rồi tích chọn các chỉ số cần ghim lên Tổng quan.",
    allItems,
    availSet,
    selectedSet: selected,
    chkClass: "ov-lab-pick-chk",
    listId: "ovLabPickerList",
    searchId: "ovLabPickerSearch",
    saveFn: "saveOverviewLabPickerModal",
    clearFn: "clearOverviewLabPickerChecks"
  });
  document.getElementById("modalBackdrop").classList.add("open");
}

function saveOverviewLabPickerModal() {
  const nextSet = new Set();
  document.querySelectorAll(".ov-lab-pick-chk:checked").forEach(chk => nextSet.add(chk.value));
  uiState.selectedOverviewLabCodes = nextSet;
  saveOverviewLabCodes(nextSet);
  closeModal();
  const pt = getCurrentPatient();
  if (pt) renderOverviewSection(pt);
  showToast(`Đã lưu ${nextSet.size} chỉ số CLS trên Tổng quan`);
}

function filterPickerModalRows(listId, query) {
  const q = String(query || "").trim().toLowerCase();
  const list = document.getElementById(listId);
  if (!list) return;
  list.querySelectorAll("[data-search]").forEach(row => {
    row.style.display = (!q || row.dataset.search.includes(q)) ? "" : "none";
  });
}

let pendingImportRxParsed = null;

function openImportRxJsonModal() {
  const pt = getCurrentPatient();
  if (!pt) return alert("Vui lòng chọn bệnh nhân trước.");
  pendingImportRxParsed = null;
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>⬆ Nạp JSON đơn thuốc (từ ảnh chụp / Gemini)</strong>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <div class="muted" style="margin-bottom:8px;">
      Chọn tệp <code>.json</code> hoặc dán JSON đơn thuốc (từ skill <b>rx-photo-to-json</b>) vào ô bên dưới để nạp vào đơn của <b>${escapeHtml(pt.display_name)}</b>.
    </div>
    <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom:8px;">
      <input type="file" id="importRxJsonFile" accept=".json,application/json" onchange="handleImportRxJsonFile(event)" style="flex:1; min-width:200px;" />
      <button type="button" class="btn-sm" onclick="previewImportRxJson()">Kiểm tra JSON</button>
    </div>
    <textarea id="importRxJsonText" style="min-height:130px; font-family:monospace; font-size:12px;"
      placeholder='{"type":"khamls_rx","date":"2026-12-10","time":"08:00","orders":[{"drugName":"Furosemide 40mg","route":"PO","regimen":"1 viên uống sáng"}]}'
      oninput="previewImportRxJson()"></textarea>
    <div style="display:flex; gap:12px; flex-wrap:wrap; margin-top:8px; font-size:13px;">
      <label style="display:flex; align-items:center; gap:6px; margin:0; cursor:pointer;">
        <input type="radio" name="importRxMode" value="append" checked style="width:auto; min-height:auto;" />
        <span>Thêm vào đơn hiện tại</span>
      </label>
      <label style="display:flex; align-items:center; gap:6px; margin:0; cursor:pointer;">
        <input type="radio" name="importRxMode" value="replace" style="width:auto; min-height:auto;" />
        <span>Thay thế đơn hiện tại</span>
      </label>
      <label style="display:flex; align-items:center; gap:6px; margin:0; cursor:pointer;">
        <input type="checkbox" id="importRxAlsoSaveSnapshot" checked style="width:auto; min-height:auto;" />
        <span>Lưu kèm vào "Đơn theo ngày"</span>
      </label>
    </div>
    <div id="importRxJsonPreview" style="margin-top:10px;"></div>
    <div style="margin-top:12px; display:flex; gap:8px;">
      <button type="button" id="btnConfirmImportRx" class="btn-primary" style="flex:1;" onclick="confirmImportRxJson()" disabled>Nạp vào đơn thuốc</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function handleImportRxJsonFile(ev) {
  const file = ev.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const ta = document.getElementById("importRxJsonText");
    if (ta) ta.value = String(reader.result || "");
    previewImportRxJson();
  };
  reader.readAsText(file);
}

function previewImportRxJson() {
  const preview = document.getElementById("importRxJsonPreview");
  const ta = document.getElementById("importRxJsonText");
  const btn = document.getElementById("btnConfirmImportRx");
  if (!preview || !ta || !btn) return;

  pendingImportRxParsed = null;
  btn.disabled = true;
  const raw = (ta.value || "").trim();
  if (!raw) {
    preview.innerHTML = "";
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    let rawItems = [];
    let rxDate = getLocalDateStr();
    let rxTime = getLocalTimeStr();
    if (Array.isArray(parsed)) {
      rawItems = parsed;
    } else if (parsed && typeof parsed === "object") {
      rawItems = parsed.orders || parsed.items || parsed.prescriptions || [];
      if (parsed.date) rxDate = String(parsed.date).trim();
      if (parsed.time) rxTime = String(parsed.time).trim();
    }
    const items = (Array.isArray(rawItems) ? rawItems : []).map(it => ({
      drugName: String(it.drugName || it.name || it.drug || "").trim(),
      route: String(it.route || "PO").trim() || "PO",
      regimen: String(it.regimen || it.dose || it.usage || "").trim()
    })).filter(it => it.drugName);

    if (!items.length) {
      preview.innerHTML = `<div class="alert-box alert-warn">Không tìm thấy thuốc hợp lệ trong JSON (cần mảng <code>orders</code> với trường <code>drugName</code>).</div>`;
      return;
    }

    pendingImportRxParsed = { date: rxDate, time: rxTime, items };
    btn.disabled = false;
    preview.innerHTML = `
      <div class="alert-box alert-info" style="margin-bottom:8px;">
        Đã nhận diện <strong>${items.length} thuốc</strong> (ngày ${escapeHtml(rxDate)} ${escapeHtml(rxTime)}).
      </div>
      <div class="table-scroll" style="max-height:220px;">
        <table class="data-table">
          <thead><tr><th>#</th><th>Tên thuốc</th><th>Đường dùng</th><th>Liều dùng</th></tr></thead>
          <tbody>
            ${items.map((it, i) => `
              <tr>
                <td>${i + 1}</td>
                <td><strong>${escapeHtml(it.drugName)}</strong></td>
                <td>${escapeHtml(it.route)}</td>
                <td>${escapeHtml(it.regimen || "-")}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    preview.innerHTML = `<div class="alert-box alert-warn">JSON không hợp lệ: ${escapeHtml(err.message)}</div>`;
  }
}

function confirmImportRxJson() {
  const pt = getCurrentPatient();
  if (!pt || !pendingImportRxParsed || !pendingImportRxParsed.items.length) return;
  const mode = document.querySelector('input[name="importRxMode"]:checked')?.value || "append";
  const alsoSnapshot = !!document.getElementById("importRxAlsoSaveSnapshot")?.checked;
  const { date, time, items } = pendingImportRxParsed;

  pushUndoSnapshot();
  pt.orders = pt.orders || [];
  if (mode === "replace") {
    pt.orders = [];
  }
  const baseTs = Date.now();
  items.forEach((it, idx) => {
    if (it.regimen) recordDoseHistory(it.drugName, it.route, it.regimen);
    pt.orders.push({
      id: "ORD-" + (baseTs + idx),
      drugName: it.drugName,
      route: it.route || "PO",
      regimen: it.regimen || "",
      note: "",
      status: "active"
    });
  });
  sortPatientOrders(pt.orders);

  if (alsoSnapshot) {
    pt.saved_prescriptions = pt.saved_prescriptions || [];
    pt.saved_prescriptions.unshift({
      id: "RX-" + Date.now(),
      date,
      time,
      timestamp: `${date} ${time}`,
      items: items.map(it => ({
        drugName: it.drugName,
        route: it.route || "PO",
        regimen: it.regimen || ""
      }))
    });
  }

  saveDb(pt.id);
  closeModal();
  renderOrdersSection(pt);
  enhanceAllInputsWithClearAndSuggest();
  showToast(`Đã nạp ${items.length} thuốc vào đơn`);
}
