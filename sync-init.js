/* ==========================================================================
   17. JSON EXPORT, RULE PACK IMPORT & FIREBASE AUTH + FIRESTORE SYNC
   ========================================================================== */
if (typeof escapeHtml !== "function") {
  window.escapeHtml = function(str) {
    return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  };
}
if (typeof hideMobileKeyboard !== "function") {
  window.hideMobileKeyboard = function(el) {
    if (typeof closeAllFocusAc === "function") closeAllFocusAc();
    if (el && typeof el.blur === "function") { try { el.blur(); } catch (e) {} }
    if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === "function") {
      try { document.activeElement.blur(); } catch (e) {}
    }
  };
}

function triggerJsonDownload(filename, payloadObj) {
  const blob = new Blob([JSON.stringify(payloadObj, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportBackupJson() {
  const stamp = new Date().toISOString().slice(0, 10);
  triggerJsonDownload(`benh-an-khoa-${stamp}.json`, {
    exported_at: new Date().toISOString(),
    db
  });
}

function exportSinglePatientJson() {
  const pt = getCurrentPatient();
  if (!pt) return alert("Chưa chọn bệnh nhân.");
  const stamp = new Date().toISOString().slice(0, 10);
  const safeName = (pt.display_name || pt.id).replace(/[^a-zA-Z0-9_-]/g, "_");
  triggerJsonDownload(`benh-an-${safeName}-${stamp}.json`, {
    exported_at: new Date().toISOString(),
    patient: pt
  });
}

function downloadCurrentRulePack() {
  const stamp = new Date().toISOString().slice(0, 10);
  triggerJsonDownload(`du-lieu-nen-goi-y-${stamp}.json`, {
    exported_at: new Date().toISOString(),
    rulePack
  });
}

function openRuleImportModal() {
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Nạp dữ liệu JSON (Bệnh án / Gói luật / Công cụ / Kho gợi ý)</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>

    <div class="json-dropzone">
      <label style="color:#0b2545;">1. Chọn tệp .JSON từ thiết bị</label>
      <input type="file" id="ruleFileInput" accept=".json,application/json" onchange="onSelectRuleJsonFile(this)" style="font-size:13px;" />
      <div class="muted" style="margin-top:4px;">Hỗ trợ tệp bệnh án xuất ra, gói rulePack, công cụ lâm sàng, hoặc danh mục chẩn đoán/tiền sử/CLS/thuốc.</div>
    </div>

    <label>2. Hoặc dán trực tiếp nội dung JSON vào đây</label>
    <textarea id="ruleJsonPaste" style="min-height:170px; font-family:monospace; font-size:12.5px;" placeholder='Dán JSON bệnh án, clinicalTools, diagnosisRules, historyTagSchemas, labCatalog hoặc rulePack...'></textarea>

    <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
      <button type="button" class="btn-primary" style="flex:1;" onclick="applyImportedRuleJson()">Nạp &amp; Hợp nhất vào hệ thống</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function onSelectRuleJsonFile(inputEl) {
  if (!inputEl.files || !inputEl.files[0]) return;
  const reader = new FileReader();
  reader.onload = () => {
    const ta = document.getElementById("ruleJsonPaste");
    if (ta) ta.value = reader.result;
  };
  reader.readAsText(inputEl.files[0]);
}

function applyImportedRuleJson() {
  const raw = (document.getElementById("ruleJsonPaste")?.value || "").trim();
  if (!raw) return alert("Vui lòng chọn tệp JSON hoặc dán nội dung JSON.");

  let parsed = null;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return alert("JSON không hợp lệ: " + err.message);
  }

  askConfirm("Nạp dữ liệu JSON", "Hợp nhất dữ liệu từ JSON vào ứng dụng hiện tại?", () => {
    pushUndoSnapshot();
    const src = parsed.rulePack || parsed;

    const incomingPatients = Array.isArray(parsed.patients)
      ? parsed.patients
      : (parsed.db && Array.isArray(parsed.db.patients) ? parsed.db.patients : (parsed.patient ? [parsed.patient] : []));
    if (incomingPatients.length) {
      db.patients = db.patients || [];
      incomingPatients.forEach(p => {
        if (!p || !p.id) return;
        const idx = db.patients.findIndex(x => x.id === p.id);
        if (idx >= 0) db.patients[idx] = p;
        else db.patients.unshift(p);
      });
      if (!uiState.selectedPatientId && db.patients[0]) {
        uiState.selectedPatientId = db.patients[0].id;
      }
    }

    const incomingTools = Array.isArray(src.clinicalTools) ? src.clinicalTools : (Array.isArray(src) ? src : []);
    if (incomingTools.length) {
      rulePack.clinicalTools = rulePack.clinicalTools || [];
      incomingTools.forEach(t => {
        if (!t || !t.name) return;
        const id = t.id || ("tool_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5));
        const norm = {
          ...t,
          id,
          checklistItems: normalizeChecklistItems(t.checklistItems, t.fields)
        };
        const idx = rulePack.clinicalTools.findIndex(x => x.id === id);
        if (idx >= 0) rulePack.clinicalTools[idx] = { ...rulePack.clinicalTools[idx], ...norm };
        else rulePack.clinicalTools.push(norm);
      });
    }

    if (Array.isArray(src.diagnosisRules)) {
      rulePack.diagnosisRules = rulePack.diagnosisRules || [];
      src.diagnosisRules.forEach(d => {
        if (!d || !d.label) return;
        const idx = rulePack.diagnosisRules.findIndex(x => (x.label || "").toLowerCase() === d.label.toLowerCase());
        if (idx >= 0) rulePack.diagnosisRules[idx] = { ...rulePack.diagnosisRules[idx], ...d };
        else rulePack.diagnosisRules.push(d);
      });
    }

    if (Array.isArray(src.historyTagSchemas)) {
      rulePack.historyTagSchemas = rulePack.historyTagSchemas || [];
      src.historyTagSchemas.forEach(h => {
        if (!h || !h.label) return;
        const idx = rulePack.historyTagSchemas.findIndex(x => (x.label || "").toLowerCase() === h.label.toLowerCase());
        if (idx >= 0) rulePack.historyTagSchemas[idx] = { ...rulePack.historyTagSchemas[idx], ...h };
        else rulePack.historyTagSchemas.push(h);
      });
    }

    if (Array.isArray(src.chiefComplaints)) {
      rulePack.chiefComplaints = rulePack.chiefComplaints || [];
      src.chiefComplaints.forEach(c => {
        const lbl = typeof c === "string" ? c : c.label;
        if (lbl && !rulePack.chiefComplaints.some(x => x.label.toLowerCase() === lbl.toLowerCase())) {
          rulePack.chiefComplaints.push({ code: c.code || ("CC_" + Date.now()), label: lbl });
        }
      });
    }

    if (Array.isArray(src.labCatalog)) {
      rulePack.labCatalog = rulePack.labCatalog || [];
      src.labCatalog.forEach(l => {
        if (!l || !l.code || !l.name) return;
        const idx = rulePack.labCatalog.findIndex(x => x.code === l.code);
        if (idx >= 0) rulePack.labCatalog[idx] = { ...rulePack.labCatalog[idx], ...l };
        else rulePack.labCatalog.push(l);
      });
    }

    if (Array.isArray(src.organSystems)) {
      rulePack.organSystems = rulePack.organSystems || [];
      src.organSystems.forEach(o => {
        if (!o || !o.system) return;
        const idx = rulePack.organSystems.findIndex(x => x.system === o.system);
        if (idx >= 0) rulePack.organSystems[idx] = { ...rulePack.organSystems[idx], ...o };
        else rulePack.organSystems.push(o);
      });
    }

    normalizeToolsPack();
    saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
    closeModal();
    renderWardList();
    renderPatientWorkspace();
  });
}

/* ==========================================================================
   FIREBASE AUTHENTICATION & FIRESTORE REST SYNC
   ========================================================================== */
const FB_AUTH_KEY = "wardmate_firebase_auth_v1";

function getFirebaseAuthSession() {
  try {
    const raw = JSON.parse(localStorage.getItem(FB_AUTH_KEY) || "null");
    if (!raw || !raw.idToken) return null;
    if (raw.expiresAt && Date.now() > Number(raw.expiresAt) - 10000) {
      return raw;
    }
    return raw;
  } catch (e) {
    return null;
  }
}

function setFirebaseAuthSession(sessionObj) {
  if (!sessionObj) {
    localStorage.removeItem(FB_AUTH_KEY);
  } else {
    const expiresInSec = Number(sessionObj.expiresIn || 3600);
    const enriched = {
      ...sessionObj,
      expiresAt: sessionObj.expiresAt || (Date.now() + expiresInSec * 1000)
    };
    localStorage.setItem(FB_AUTH_KEY, JSON.stringify(enriched));
  }
  updateAuthHeaderUI();
}

function updateAuthHeaderUI() {
  const sess = getFirebaseAuthSession();
  const btnLogin = document.getElementById("btnAuthLogin");
  const badge = document.getElementById("authUserBadge");
  if (!btnLogin || !badge) return;

  if (sess && (sess.email || sess.localId)) {
    const label = sess.email || sess.localId;
    btnLogin.textContent = "Tài khoản";
    btnLogin.title = `Đã đăng nhập: ${label}`;
    badge.style.display = "inline-flex";
    badge.textContent = `● ${label}`;
    badge.title = `Tài khoản Firebase: ${label} (UID: ${sess.localId || "-"})`;
  } else {
    btnLogin.textContent = "🔐 Đăng nhập";
    btnLogin.title = "Đăng nhập tài khoản đã tạo trên Firebase";
    badge.style.display = "none";
    badge.textContent = "";
  }
}

async function refreshFirebaseIdTokenIfNeeded() {
  const sess = getFirebaseAuthSession();
  const cfg = getFirebaseConfig();
  if (!sess || !sess.refreshToken || !cfg.apiKey) return sess;
  if (sess.expiresAt && Date.now() < Number(sess.expiresAt) - 60000) {
    return sess;
  }
  try {
    const res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(cfg.apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "refresh_token",
        refresh_token: sess.refreshToken
      })
    });
    if (!res.ok) return sess;
    const data = await res.json();
    const updated = {
      ...sess,
      idToken: data.id_token || sess.idToken,
      refreshToken: data.refresh_token || sess.refreshToken,
      localId: data.user_id || sess.localId,
      expiresIn: Number(data.expires_in || 3600),
      expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000
    };
    setFirebaseAuthSession(updated);
    return updated;
  } catch (e) {
    return sess;
  }
}

async function signInFirebaseWithEmailPassword(apiKey, email, password) {
  const cleanKey = sanitizeFirebaseApiKey(apiKey);
  const cleanEmail = (email || "").trim();
  const cleanPass = password || "";
  if (!cleanKey) throw new Error("Vui lòng nhập Firebase Web API Key (lấy trong Project Settings > General của Firebase).");
  if (!cleanEmail || !cleanPass) throw new Error("Vui lòng nhập đầy đủ Email và Mật khẩu tài khoản Firebase.");

  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(cleanKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: cleanEmail,
      password: cleanPass,
      returnSecureToken: true
    })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = data?.error?.message || `HTTP_${res.status}`;
    const mapMsg = {
      EMAIL_NOT_FOUND: "Không tìm thấy tài khoản với email này trên Firebase.",
      INVALID_PASSWORD: "Mật khẩu không chính xác.",
      INVALID_LOGIN_CREDENTIALS: "Email hoặc mật khẩu không đúng.",
      USER_DISABLED: "Tài khoản này đã bị vô hiệu hóa trên Firebase.",
      TOO_MANY_ATTEMPTS_TRY_LATER: "Thử đăng nhập quá nhiều lần, vui lòng thử lại sau."
    };
    throw new Error(mapMsg[code] || `Đăng nhập thất bại (${code}).`);
  }

  const session = {
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    email: data.email || cleanEmail,
    localId: data.localId,
    expiresIn: Number(data.expiresIn || 3600),
    expiresAt: Date.now() + Number(data.expiresIn || 3600) * 1000
  };
  setFirebaseAuthSession(session);
  return session;
}

function signOutFirebaseAccount() {
  setFirebaseAuthSession(null);
}

function openFirebaseAuthModal() {
  const cfg = getFirebaseConfig();
  const sess = getFirebaseAuthSession();
  const modal = document.getElementById("modalContent");

  modal.innerHTML = `
    <div class="modal-header">
      <strong>🔐 Đăng nhập tài khoản Firebase</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>

    ${sess ? `
      <div class="alert-box alert-info" style="margin-bottom:12px;">
        <strong>Đang đăng nhập:</strong> ${sess.email || sess.localId}<br/>
        <span class="muted">Project: ${cfg.projectId} • UID: ${sess.localId || "-"}</span>
        <div style="margin-top:8px; display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn-sm btn-primary" onclick="closeModal(); syncAllPatientsToFirestore(false);">☁ Đồng bộ ngay</button>
          <button type="button" class="btn-sm btn-danger" onclick="handleLogoutFromAuthModal()">Đăng xuất</button>
        </div>
      </div>
    ` : `<div class="muted" style="margin-bottom:10px;">Đăng nhập bằng tài khoản Email/Mật khẩu đã tạo trên Firebase Authentication (Project: <b>${cfg.projectId}</b>).</div>`}

    <div class="grid-2">
      <div>
        <label>Email tài khoản Firebase</label>
        <input type="email" id="fbAuthEmail" value="${(sess?.email || "").replace(/"/g, "&quot;")}" placeholder="bacsi@example.com" autocomplete="username" />
      </div>
      <div>
        <label>Mật khẩu</label>
        <input type="password" id="fbAuthPassword" placeholder="Nhập mật khẩu..." autocomplete="current-password" onkeydown="if(event.key==='Enter'){event.preventDefault(); submitFirebaseLoginModal();}" />
      </div>
    </div>

    <div style="margin-top:8px;">
      <span class="badge badge-ok">✓ Đã nhúng sẵn cấu hình Firebase (${cfg.projectId}) — chỉ cần nhập Email &amp; Mật khẩu</span>
      <input type="hidden" id="fbAuthApiKey" value="${(cfg.apiKey || firebaseConfig.apiKey).replace(/"/g, "&quot;")}" />
    </div>

    <div id="fbAuthStatusMsg" style="margin-top:10px;"></div>

    <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
      <button type="button" class="btn-primary" style="flex:1;" onclick="submitFirebaseLoginModal()">Đăng nhập Firebase</button>
      <button type="button" class="btn-sm" onclick="openSyncModal()">Cấu hình Project &amp; Sync</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

functi
