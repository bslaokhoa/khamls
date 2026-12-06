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

    // Import patients if present in JSON backup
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

    if (Array.isArray(src.customDrugCatalog)) {
      rulePack.customDrugCatalog = rulePack.customDrugCatalog || [];
      src.customDrugCatalog.forEach(d => {
        const name = (typeof d === "string" ? d : (d?.name || d?.drugName || "")).trim();
        if (!name) return;
        const exists = rulePack.customDrugCatalog.some(x => (typeof x === "string" ? x : (x?.name || x?.drugName || "")).trim().toLowerCase() === name.toLowerCase());
        if (!exists) rulePack.customDrugCatalog.push(d);
      });
    }

    if (src.drugAuditTags && typeof src.drugAuditTags === "object") {
      rulePack.drugAuditTags = { ...(rulePack.drugAuditTags || {}), ...src.drugAuditTags };
    }

    const incomingDoseMap = (parsed.doseHistoryMap && typeof parsed.doseHistoryMap === "object")
      ? parsed.doseHistoryMap
      : (src.doseHistoryMap && typeof src.doseHistoryMap === "object" ? src.doseHistoryMap : null);
    if (incomingDoseMap) {
      doseHistoryMap = doseHistoryMap || {};
      Object.entries(incomingDoseMap).forEach(([k, arr]) => {
        if (!Array.isArray(arr)) return;
        const key = String(k).trim().toLowerCase();
        if (!key) return;
        const cur = Array.isArray(doseHistoryMap[key]) ? doseHistoryMap[key] : [];
        const merged = [...cur];
        arr.forEach(v => {
          const val = String(v || "").trim();
          if (val && !merged.some(x => x.toLowerCase() === val.toLowerCase())) {
            merged.push(val);
          }
        });
        doseHistoryMap[key] = merged;
      });
      localStorage.setItem(DOSE_HISTORY_KEY, JSON.stringify(doseHistoryMap));
    }

    if (Array.isArray(src.hiddenBaseDrugs)) {
      rulePack.hiddenBaseDrugs = Array.from(new Set([...(rulePack.hiddenBaseDrugs || []), ...src.hiddenBaseDrugs]));
    }

    if (src.customSuggestions && typeof src.customSuggestions === "object") {
      rulePack.customSuggestions = rulePack.customSuggestions || {};
      Object.entries(src.customSuggestions).forEach(([k, arr]) => {
        if (!Array.isArray(arr)) return;
        const cur = Array.isArray(rulePack.customSuggestions[k]) ? rulePack.customSuggestions[k] : [];
        arr.forEach(v => {
          const val = String(v || "").trim();
          if (val && !cur.some(x => String(x).toLowerCase() === val.toLowerCase())) {
            cur.push(val);
          }
        });
        rulePack.customSuggestions[k] = cur;
      });
    }

    normalizeToolsPack();
    if (typeof ensureFunctionalSuggestionsInit === "function") ensureFunctionalSuggestionsInit();
    if (typeof ensureNextLabsSuggestionsInit === "function") ensureNextLabsSuggestionsInit();
    saveDb(getCurrentPatient()?.id || null, { syncSharedMeta: true });
    closeModal();
    renderWardList();
    renderPatientWorkspace();
  });
}

/* ==========================================================================
   FIREBASE AUTHENTICATION (GOOGLE SIGN-IN + EMAIL/PASSWORD) & FIRESTORE SYNC
   ========================================================================== */
const FB_AUTH_KEY = "wardmate_firebase_auth_v1";

// [QUAN TRỌNG] Dán Web Client ID lấy từ Firebase Console > Authentication > Sign-in method > Google > Web SDK configuration
const GOOGLE_WEB_CLIENT_ID = "852354210645-qatfe6r0bbatju4mebvnmr3bf9atngd7.apps.googleusercontent.com";
const ALLOWED_ADMIN_EMAIL = "maylangthang1101@gmail.com";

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
    const isAdm = (sess.email || "").toLowerCase() === ALLOWED_ADMIN_EMAIL;
    const label = sess.email || sess.localId;
    btnLogin.textContent = isAdm ? "👑 Admin" : "Tài khoản";
    btnLogin.title = `Đã đăng nhập: ${label}`;
    badge.style.display = "inline-flex";
    badge.textContent = `● ${label}`;
    badge.title = `Tài khoản Firebase: ${label} (UID: ${sess.localId || "-"})`;
  } else {
    btnLogin.textContent = "🔐 Đăng nhập";
    btnLogin.title = "Đăng nhập Google hoặc tài khoản Firebase";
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

async function signInFirebaseWithGoogleIdToken(googleIdToken) {
  const cfg = getFirebaseConfig();
  const cleanKey = sanitizeFirebaseApiKey(cfg.apiKey || firebaseConfig.apiKey);
  if (!cleanKey) throw new Error("Thiếu Firebase Web API Key.");

  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${encodeURIComponent(cleanKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      postBody: `id_token=${encodeURIComponent(googleIdToken)}&providerId=google.com`,
      requestUri: window.location.origin,
      returnIdpCredential: true,
      returnSecureToken: true
    })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = data?.error?.message || `HTTP_${res.status}`;
    throw new Error(`Đăng nhập Google thất bại (${code}). Kiểm tra Authorized domains trên Firebase.`);
  }

  const email = (data.email || "").toLowerCase().trim();
  if (email !== ALLOWED_ADMIN_EMAIL) {
    throw new Error(`Tài khoản ${email} không nằm trong danh sách Admin (${ALLOWED_ADMIN_EMAIL}).`);
  }

  const session = {
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    email: email,
    localId: data.localId,
    provider: "google.com",
    expiresIn: Number(data.expiresIn || 3600),
    expiresAt: Date.now() + Number(data.expiresIn || 3600) * 1000
  };
  setFirebaseAuthSession(session);
  return session;
}

function renderGoogleSignInButtonInModal(retryCount = 0) {
  const container = document.getElementById("googleSignInBtnContainer");
  if (!container) return;

  if (!GOOGLE_WEB_CLIENT_ID || GOOGLE_WEB_CLIENT_ID.startsWith("THAY_WEB_CLIENT_ID")) {
    container.innerHTML = `<div class="alert-box alert-warn" style="margin-bottom:0; font-size:12.5px;">Chưa điền <code>GOOGLE_WEB_CLIENT_ID</code> trong file <code>sync-init.js</code> nên chưa hiển thị được nút Google Sign-In.</div>`;
    return;
  }

  if (!window.google || !google.accounts || !google.accounts.id) {
    if (retryCount < 6) {
      container.innerHTML = `<span class="muted" style="font-size:12px;">Đang tải nút đăng nhập Google...</span>`;
      setTimeout(() => renderGoogleSignInButtonInModal(retryCount + 1), 400);
    } else {
      container.innerHTML = `<span class="muted" style="font-size:12px;">Không tải được thư viện Google Sign-In (kiểm tra kết nối mạng).</span>`;
    }
    return;
  }

  container.innerHTML = "";
  google.accounts.id.initialize({
    client_id: GOOGLE_WEB_CLIENT_ID,
    callback: async (response) => {
      const statusEl = document.getElementById("fbAuthStatusMsg");
      if (statusEl) {
        statusEl.innerHTML = `<div class="alert-box alert-info">Đang xác thực tài khoản Google với Firebase...</div>`;
      }
      try {
        const sess = await signInFirebaseWithGoogleIdToken(response.credential);
        if (statusEl) {
          statusEl.innerHTML = `<div class="alert-box" style="background:var(--ok-soft); border-color:#6ee7b7; color:var(--ok);">Đăng nhập Admin thành công (<b>${sess.email}</b>)! Đang đồng bộ dữ liệu...</div>`;
        }
        updateSyncIndicator();
        await syncAllPatientsToFirestore(true);
        setTimeout(() => { closeModal(); }, 650);
      } catch (err) {
        if (statusEl) {
          statusEl.innerHTML = `<div class="alert-box alert-danger">${err.message || "Đăng nhập Google thất bại."}</div>`;
        }
      }
    }
  });

  google.accounts.id.renderButton(container, {
    theme: "outline",
    size: "large",
    width: Math.min(360, container.offsetWidth || 320),
    text: "signin_with",
    locale: "vi"
  });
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
    provider: "password",
    expiresIn: Number(data.expiresIn || 3600),
    expiresAt: Date.now() + Number(data.expiresIn || 3600) * 1000
  };
  setFirebaseAuthSession(session);
  return session;
}

function signOutFirebaseAccount() {
  setFirebaseAuthSession(null);
  if (window.google && google.accounts && google.accounts.id) {
    try { google.accounts.id.disableAutoSelect(); } catch (_) {}
  }
}

function openFirebaseAuthModal() {
  const cfg = getFirebaseConfig();
  const sess = getFirebaseAuthSession();
  const isAdm = (sess?.email || "").toLowerCase() === ALLOWED_ADMIN_EMAIL;
  const modal = document.getElementById("modalContent");

  modal.innerHTML = `
    <div class="modal-header">
      <strong>🔐 Đăng nhập hệ thống Firebase</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>

    ${sess ? `
      <div class="alert-box alert-info" style="margin-bottom:12px;">
        <strong>Đang đăng nhập:</strong> ${sess.email || sess.localId} ${isAdm ? `<span class="badge badge-ok">Admin toàn quyền</span>` : `<span class="badge">Tài khoản bác sĩ</span>`}<br/>
        <span class="muted">Project: ${cfg.projectId} • UID: ${sess.localId || "-"}</span>
        <div style="margin-top:8px; display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn-sm btn-primary" onclick="closeModal(); syncAllPatientsToFirestore(false);">☁ Đồng bộ ngay</button>
          <button type="button" class="btn-sm btn-danger" onclick="handleLogoutFromAuthModal()">Đăng xuất</button>
        </div>
      </div>
    ` : `<div class="muted" style="margin-bottom:10px;">Chọn <b>Đăng nhập với Google</b> (dành cho Admin <b>${ALLOWED_ADMIN_EMAIL}</b>) hoặc nhập tài khoản Email/Mật khẩu được cấp (Project: <b>${cfg.projectId}</b>).</div>`}

    <div style="background:var(--surface-2); border:1px solid var(--border); border-radius:10px; padding:10px; margin-bottom:12px;">
      <label style="margin-bottom:6px; color:#0b2545;">Cách 1: Đăng nhập nhanh bằng Google (Quản trị viên)</label>
      <div id="googleSignInBtnContainer" style="display:flex; justify-content:center; min-height:42px;"></div>
    </div>

    <div style="border-top:1px solid var(--border); padding-top:10px;">
      <label style="margin-bottom:6px; color:#0b2545;">Cách 2: Đăng nhập bằng Email &amp; Mật khẩu được cấp</label>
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
    </div>

    <div style="margin-top:8px;">
      <span class="badge badge-ok">✓ Đã nhúng sẵn cấu hình Firebase (${cfg.projectId})</span>
      <input type="hidden" id="fbAuthApiKey" value="${(cfg.apiKey || firebaseConfig.apiKey).replace(/"/g, "&quot;")}" />
    </div>

    <div id="fbAuthStatusMsg" style="margin-top:10px;"></div>

    <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
      <button type="button" class="btn-primary" style="flex:1;" onclick="submitFirebaseLoginModal()">Đăng nhập bằng Email/Mật khẩu</button>
      <button type="button" class="btn-sm" onclick="openSyncModal()">Cấu hình Project &amp; Sync</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  renderGoogleSignInButtonInModal();
}

function handleLogoutFromAuthModal() {
  signOutFirebaseAccount();
  openFirebaseAuthModal();
}

async function submitFirebaseLoginModal() {
  const emailEl = document.getElementById("fbAuthEmail");
  const passEl = document.getElementById("fbAuthPassword");
  const keyEl = document.getElementById("fbAuthApiKey");
  const statusEl = document.getElementById("fbAuthStatusMsg");

  hideMobileKeyboard(passEl);
  const apiKey = sanitizeFirebaseApiKey(keyEl?.value);
  const email = (emailEl?.value || "").trim();
  const password = passEl?.value || "";

  const prevCfg = getFirebaseConfig();
  localStorage.setItem(FB_CONFIG_KEY, JSON.stringify({ ...prevCfg, apiKey }));

  if (statusEl) {
    statusEl.innerHTML = `<div class="alert-box alert-info">Đang xác thực tài khoản trên Firebase...</div>`;
  }

  try {
    const sess = await signInFirebaseWithEmailPassword(apiKey, email, password);
    if (statusEl) {
      statusEl.innerHTML = `<div class="alert-box" style="background:var(--ok-soft); border-color:#6ee7b7; color:var(--ok);">Đăng nhập thành công tài khoản <b>${sess.email}</b>! Đang đồng bộ dữ liệu...</div>`;
    }
    updateSyncIndicator();
    await syncAllPatientsToFirestore(true);
    setTimeout(() => { closeModal(); }, 600);
  } catch (err) {
    if (statusEl) {
      statusEl.innerHTML = `<div class="alert-box alert-danger">${err.message || "Không thể đăng nhập."}</div>`;
    }
  }
}

function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    if (Number.isInteger(val)) return { integerValue: String(val) };
    return { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(v => toFirestoreValue(v)) } };
  }
  if (typeof val === "object") {
    const fields = {};
    Object.keys(val).forEach(k => {
      if (val[k] !== undefined) fields[k] = toFirestoreValue(val[k]);
    });
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreValue(fsVal) {
  if (!fsVal || typeof fsVal !== "object") return null;
  if ("nullValue" in fsVal) return null;
  if ("booleanValue" in fsVal) return fsVal.booleanValue;
  if ("integerValue" in fsVal) return Number(fsVal.integerValue);
  if ("doubleValue" in fsVal) return Number(fsVal.doubleValue);
  if ("stringValue" in fsVal) return fsVal.stringValue;
  if ("arrayValue" in fsVal) {
    return (fsVal.arrayValue.values || []).map(v => fromFirestoreValue(v));
  }
  if ("mapValue" in fsVal) {
    const out = {};
    const fields = fsVal.mapValue.fields || {};
    Object.keys(fields).forEach(k => {
      out[k] = fromFirestoreValue(fields[k]);
    });
    return out;
  }
  return null;
}

function openSyncModal() {
  const cfg = getFirebaseConfig();
  const sess = getFirebaseAuthSession();
  const pendingCount = db.patients.filter(p => p.sync_meta?.sync_status !== "synced").length;
  const modal = document.getElementById("modalContent");

  modal.innerHTML = `
    <div class="modal-header">
      <strong>☁ Đồng bộ Firebase Firestore</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>

    <div class="alert-box alert-info">
      <strong>Tài khoản:</strong> ${sess ? `<b>${sess.email || sess.localId}</b> (Đã đăng nhập)` : `<span style="color:#b45309;">Chưa đăng nhập</span> — <button type="button" class="btn-xs btn-primary" onclick="openFirebaseAuthModal()">Đăng nhập ngay</button>`}<br/>
      <strong>Project ID:</strong> ${cfg.projectId} • <strong>Ward:</strong> ${cfg.wardId}<br/>
      <strong>Hồ sơ chờ đồng bộ:</strong> ${pendingCount} / ${db.patients.length}
    </div>

    <div class="grid-2">
      <div><label>Firebase Project ID</label><input type="text" id="fbProjectId" value="${cfg.projectId}" /></div>
      <div><label>Mã khoa / Ward ID</label><input type="text" id="fbWardId" value="${cfg.wardId}" /></div>
    </div>
    <div style="margin-top:8px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <label style="margin:0;">Firebase Web API Key (bắt đầu bằng AIza...)</label>
        <button type="button" class="btn-xs" onclick="resetFirebaseApiKeyToDefault()">Dùng Key mặc định</button>
      </div>
      <input type="text" id="fbApiKey" value="${cfg.apiKey || firebaseConfig.apiKey}" placeholder="AIzaSy..." />
    </div>

    <div id="syncStatusBox" style="margin-top:10px;"></div>

    <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
      <button class="btn-sm" onclick="saveFirebaseConfigOnly()">Lưu cấu hình</button>
      <button class="btn-primary" style="flex:1;" onclick="syncAllPatientsToFirestore(false)">⬆ Đẩy lên Firestore</button>
      <button class="btn-success" style="flex:1;" onclick="pullPatientsFromFirestore()">⬇ Tải từ Firestore</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function resetFirebaseApiKeyToDefault() {
  const inp = document.getElementById("fbApiKey");
  if (inp) inp.value = firebaseConfig.apiKey;
  saveFirebaseConfigOnly();
}

function saveFirebaseConfigOnly() {
  const prev = getFirebaseConfig();
  const nextCfg = {
    ...prev,
    projectId: (document.getElementById("fbProjectId")?.value || DEFAULT_FIREBASE_CONFIG.projectId).trim(),
    wardId: (document.getElementById("fbWardId")?.value || DEFAULT_FIREBASE_CONFIG.wardId).trim(),
    apiKey: sanitizeFirebaseApiKey(document.getElementById("fbApiKey")?.value)
  };
  localStorage.setItem(FB_CONFIG_KEY, JSON.stringify(nextCfg));
  updateSyncIndicator();
  const box = document.getElementById("syncStatusBox");
  if (box) box.innerHTML = `<div class="alert-box alert-info">Đã lưu cấu hình Firebase (${nextCfg.projectId}).</div>`;
}

async function getFirestoreAuthHeaders() {
  const sess = await refreshFirebaseIdTokenIfNeeded();
  const headers = { "Content-Type": "application/json" };
  if (sess && sess.idToken) {
    headers["Authorization"] = `Bearer ${sess.idToken}`;
  }
  return headers;
}

async function syncSharedRulePackToFirestore(cfg, headers) {
  try {
    const metaDocPath = `wards/${encodeURIComponent(cfg.wardId)}/meta/shared_pack`;
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/${metaDocPath}`;
    const body = {
      fields: {
        rulePackJson: { stringValue: JSON.stringify(rulePack) },
        doseHistoryJson: { stringValue: JSON.stringify(doseHistoryMap) },
        updatedAt: { stringValue: db.meta?.shared_updated_at || new Date().toISOString() },
        wardId: { stringValue: cfg.wardId }
      }
    };
    await fetch(url, {
      method: "PATCH",
      headers,
      body: JSON.stringify(body)
    });
  } catch (e) {
    // Non-blocking for patient sync
  }
}

async function pullSharedRulePackFromFirestore(cfg, headers) {
  try {
    const metaDocPath = `wards/${encodeURIComponent(cfg.wardId)}/meta/shared_pack`;
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/${metaDocPath}`;
    const res = await fetch(url, { headers });
    if (!res.ok) return false;
    const doc = await res.json();
    const remoteRuleRaw = doc.fields?.rulePackJson?.stringValue;
    const remoteDoseRaw = doc.fields?.doseHistoryJson?.stringValue;
    const remoteUpdatedAt = doc.fields?.updatedAt?.stringValue || "";
    const localUpdatedAt = db.meta?.shared_updated_at || "";

    let changed = false;
    if (remoteRuleRaw && (!localUpdatedAt || remoteUpdatedAt >= localUpdatedAt)) {
      const parsedRule = JSON.parse(remoteRuleRaw);
      if (parsedRule && typeof parsedRule === "object") {
        if (JSON.stringify(parsedRule) !== JSON.stringify(rulePack)) {
          rulePack = parsedRule;
          normalizeToolsPack();
          ensureFunctionalSuggestionsInit();
          if (typeof ensureNextLabsSuggestionsInit === "function") ensureNextLabsSuggestionsInit();
          changed = true;
        }
      }
    }
    if (remoteDoseRaw && (!localUpdatedAt || remoteUpdatedAt >= localUpdatedAt)) {
      const parsedDose = JSON.parse(remoteDoseRaw);
      if (parsedDose && typeof parsedDose === "object") {
        if (JSON.stringify(parsedDose) !== JSON.stringify(doseHistoryMap)) {
          doseHistoryMap = parsedDose;
          changed = true;
        }
      }
    }
    if (changed) {
      db.meta = db.meta || {};
      if (remoteUpdatedAt) db.meta.shared_updated_at = remoteUpdatedAt;
      localStorage.setItem(RULES_KEY, JSON.stringify(rulePack));
      localStorage.setItem(DOSE_HISTORY_KEY, JSON.stringify(doseHistoryMap));
    }
    return changed;
  } catch (e) {
    return false;
  }
}

function isRemotePatientNewer(localPt, remotePt) {
  const lVer = Number(localPt?.sync_meta?.version || 0);
  const rVer = Number(remotePt?.sync_meta?.version || 0);
  if (rVer !== lVer) return rVer > lVer;
  const lTime = Date.parse(localPt?.sync_meta?.updated_at || 0) || 0;
  const rTime = Date.parse(remotePt?.sync_meta?.updated_at || 0) || 0;
  return rTime > lTime;
}

async function syncAllPatientsToFirestore(silent = false) {
  if (rtSyncInFlight && silent) return;
  rtSyncInFlight = true;
  try {
    if (document.getElementById("fbProjectId")) {
      saveFirebaseConfigOnly();
    }
    const cfg = getFirebaseConfig();
    const box = document.getElementById("syncStatusBox");
    if (!silent && box) {
      box.innerHTML = `<div class="alert-box alert-info">Đang đồng bộ 2 chiều với Firestore (${cfg.projectId})...</div>`;
    }

    if (!navigator.onLine) {
      rtLastStreamStatus = "offline";
      updateSyncIndicator();
      if (!silent && box) {
        box.innerHTML = `<div class="alert-box alert-warn">Đang ngoại tuyến (Offline). Dữ liệu đã lưu cục bộ và sẽ tự động đồng bộ khi có mạng.</div>`;
      }
      return;
    }

    let okCount = 0;
    let lastErr = "";
    const sess = getFirebaseAuthSession();
    const headers = await getFirestoreAuthHeaders();

    // 1. Push local pending patients (and process tombstoned deletions)
    const deletedMap = getDeletedPatientsMap();
    for (const delId of Object.keys(deletedMap)) {
      await deletePatientDocumentFromFirestore(delId);
    }

    for (const pt of db.patients) {
      const needsPush = pt.sync_meta?.sync_status !== "synced";
      if (!needsPush && silent) {
        okCount++;
        continue;
      }
      try {
        pt.sync_meta = pt.sync_meta || {};
        pt.sync_meta.updated_at = pt.sync_meta.updated_at || new Date().toISOString();
        pt.sync_meta.version = Number(pt.sync_meta.version || 1);
        const docPath = `wards/${encodeURIComponent(cfg.wardId)}/patients/${encodeURIComponent(pt.id)}`;
        const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/${docPath}`;
        const fields = {
          patientJson: { stringValue: JSON.stringify(pt) },
          updatedAt: { stringValue: pt.sync_meta.updated_at },
          version: { integerValue: String(pt.sync_meta.version) },
          wardId: { stringValue: cfg.wardId }
        };
        if (sess && sess.localId) {
          fields.createdBy = { stringValue: sess.localId };
        }
        const res = await fetch(url, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ fields })
        });
        if (!res.ok) {
          const errTxt = await res.text();
          throw new Error(`HTTP ${res.status}: ${errTxt.slice(0, 140)}`);
        }
        pt.sync_meta.sync_status = "synced";
        pt.sync_meta.last_synced_at = new Date().toISOString();
        okCount++;
      } catch (err) {
        lastErr = err.message;
      }
    }

    if (db.meta?.shared_updated_at) {
      await syncSharedRulePackToFirestore(cfg, headers);
    }

    // 2. Pull & merge latest remote patients + shared rulePack for real-time 2-way sync
    const pullOutcome = await pullPatientsFromFirestoreInternal(cfg, headers, {
      renderEvenIfTyping: false,
      silent: true
    });

    if (lastErr && okCount === 0 && !pullOutcome.ok) {
      rtLastStreamStatus = getFirebaseAuthSession() ? "error" : "auth_needed";
      rtLastErrorMsg = lastErr;
    } else {
      rtLastStreamStatus = "live";
      rtLastErrorMsg = "";
    }

    db.meta.last_synced_at = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    updateSyncIndicator();
    renderWardList();

    if (!silent && box) {
      if (lastErr && okCount === 0 && !pullOutcome.ok) {
        const isAuthMissing = !getFirebaseAuthSession();
        const hint403 = (lastErr.includes("403") || lastErr.includes("PERMISSION_DENIED"))
          ? `<div style="margin-top:6px;"><b>Nguyên nhân &amp; cách xử lý:</b> ${isAuthMissing ? "Bạn chưa đăng nhập tài khoản Firebase — hãy bấm <b>Đăng nhập ngay</b> ở khung phía trên." : `Tài khoản hiện tại không có quyền ghi theo Firestore Rules (chỉ Admin <b>${ALLOWED_ADMIN_EMAIL}</b> hoặc chủ sở hữu hồ sơ <code>createdBy</code> mới được ghi).`}</div>`
          : "";
        box.innerHTML = `<div class="alert-box alert-danger">Chưa đồng bộ được lên Cloud: ${lastErr}.${hint403}<div style="margin-top:4px;">Dữ liệu vẫn được lưu an toàn trên máy (LocalStorage).</div></div>`;
      } else {
        box.innerHTML = `<div class="alert-box" style="background:var(--ok-soft); border-color:#6ee7b7; color:var(--ok);">Đã đồng bộ 2 chiều thành công (${okCount} hồ sơ đẩy lên, ${pullOutcome.pulled} hồ sơ cập nhật từ Cloud • ${cfg.projectId}).</div>`;
      }
    }
  } finally {
    rtSyncInFlight = false;
  }
}

async function pullPatientsFromFirestoreInternal(cfg, headers, opts = {}) {
  const { renderEvenIfTyping = false, silent = false } = opts || {};
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/wards/${encodeURIComponent(cfg.wardId)}/patients?pageSize=200`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error(`HTTP ${res.status}: ${errTxt.slice(0, 140)}`);
  }
  const data = await res.json();
  const docs = data.documents || [];
  const deletedMap = getDeletedPatientsMap();
  let pulled = 0;
  let hasRemoteChanges = false;

  for (const doc of docs) {
    const rawJson = doc.fields?.patientJson?.stringValue;
    if (!rawJson) continue;
    let remotePt = null;
    try {
      remotePt = JSON.parse(rawJson);
    } catch (e) {
      continue;
    }
    if (!remotePt || !remotePt.id) continue;

    // If locally tombstoned recently and remote is older or equal, delete remote doc too
    const tomb = deletedMap[remotePt.id];
    if (tomb) {
      const rTime = Date.parse(remotePt.sync_meta?.updated_at || doc.fields?.updatedAt?.stringValue || 0) || 0;
      if (rTime <= (tomb.ts || 0) + 1000) {
        await deletePatientDocumentFromFirestore(remotePt.id);
        continue;
      } else {
        clearDeletedPatientTombstone(remotePt.id);
      }
    }

    remotePt.sync_meta = remotePt.sync_meta || {};
    remotePt.sync_meta.sync_status = "synced";

    const localIdx = db.patients.findIndex(p => p.id === remotePt.id);
    if (localIdx === -1) {
      db.patients.push(remotePt);
      if (!uiState.selectedPatientId) {
        uiState.selectedPatientId = remotePt.id;
      }
      pulled++;
      hasRemoteChanges = true;
    } else {
      const localPt = db.patients[localIdx];
      const localPending = localPt.sync_meta?.sync_status !== "synced";
      if (!localPending && isRemotePatientNewer(localPt, remotePt)) {
        if (JSON.stringify(localPt) !== JSON.stringify(remotePt)) {
          db.patients[localIdx] = remotePt;
          pulled++;
          hasRemoteChanges = true;
        } else if (localPt.sync_meta?.sync_status !== "synced") {
          db.patients[localIdx].sync_meta.sync_status = "synced";
          hasRemoteChanges = true;
        }
      } else if (!localPending && localPt.sync_meta?.sync_status !== "synced") {
        db.patients[localIdx].sync_meta.sync_status = "synced";
      }
    }
  }

  // Remove local synced patients that no longer exist on Firestore (deleted from another browser/device)
  const remoteIds = new Set();
  for (const doc of docs) {
    try {
      const rObj = JSON.parse(doc.fields?.patientJson?.stringValue || "{}");
      if (rObj && rObj.id) remoteIds.add(rObj.id);
    } catch (e) {}
  }
  const beforeLen = db.patients.length;
  db.patients = db.patients.filter(localPt => {
    const isSynced = localPt.sync_meta?.sync_status === "synced";
    if (isSynced && !remoteIds.has(localPt.id)) {
      return false;
    }
    return true;
  });
  if (db.patients.length !== beforeLen) {
    if (uiState.selectedPatientId && !db.patients.some(p => p.id === uiState.selectedPatientId)) {
      uiState.selectedPatientId = db.patients[0]?.id || null;
    }
    hasRemoteChanges = true;
  }

  const sharedChanged = await pullSharedRulePackFromFirestore(cfg, headers);
  if (sharedChanged) hasRemoteChanges = true;

  if (hasRemoteChanges) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    updateSyncIndicator();
    renderWardList();
    const modalOpen = document.getElementById("modalBackdrop")?.classList.contains("open");
    if ((renderEvenIfTyping || !isUserCurrentlyTypingInForm()) && !modalOpen) {
      renderPatientWorkspace();
    }
    if (silent && pulled > 0) {
      showToast(`Đã cập nhật ${pulled} hồ sơ mới từ Cloud`);
    }
  }

  return { ok: true, pulled, hasRemoteChanges };
}

async function pullPatientsFromFirestore() {
  if (document.getElementById("fbProjectId")) {
    saveFirebaseConfigOnly();
  }
  const cfg = getFirebaseConfig();
  const box = document.getElementById("syncStatusBox");
  if (box) box.innerHTML = `<div class="alert-box alert-info">Đang tải dữ liệu từ Firestore (${cfg.projectId})...</div>`;

  try {
    const headers = await getFirestoreAuthHeaders();
    const outcome = await pullPatientsFromFirestoreInternal(cfg, headers, {
      renderEvenIfTyping: true,
      silent: false
    });
    rtLastStreamStatus = "live";
    rtLastErrorMsg = "";
    updateSyncIndicator();
    if (box) {
      box.innerHTML = `<div class="alert-box" style="background:var(--ok-soft); border-color:#6ee7b7; color:var(--ok);">Đã tải &amp; hợp nhất ${outcome.pulled} hồ sơ từ Firestore.</div>`;
    }
  } catch (err) {
    rtLastStreamStatus = "error";
    rtLastErrorMsg = err.message;
    updateSyncIndicator();
    if (box) {
      box.innerHTML = `<div class="alert-box alert-danger">Không tải được từ Firestore: ${err.message}</div>`;
    }
  }
}

async function runRealtimeSyncTick() {
  if (document.hidden) return;
  if (!navigator.onLine) {
    rtLastStreamStatus = "offline";
    updateSyncIndicator();
    return;
  }
  const hasPending = db.patients.some(p => p.sync_meta?.sync_status !== "synced") || Object.keys(getDeletedPatientsMap()).length > 0 || Boolean(db.meta?.shared_updated_at);
  if (hasPending) {
    await syncAllPatientsToFirestore(true);
    return;
  }
  if (rtSyncInFlight) return;
  rtSyncInFlight = true;
  try {
    const cfg = getFirebaseConfig();
    const headers = await getFirestoreAuthHeaders();
    await pullPatientsFromFirestoreInternal(cfg, headers, {
      renderEvenIfTyping: false,
      silent: true
    });
    rtLastStreamStatus = "live";
    rtLastErrorMsg = "";
    updateSyncIndicator();
  } catch (err) {
    // Keep last status without noisy popup
  } finally {
    rtSyncInFlight = false;
  }
}

function startRealtimeTwoWaySyncLoop() {
  if (rtSyncIntervalId) clearInterval(rtSyncIntervalId);
  rtSyncIntervalId = setInterval(runRealtimeSyncTick, RT_SYNC_POLL_MS);

  if (!window.__rtSyncListenersBound) {
    window.__rtSyncListenersBound = true;
    window.addEventListener("online", () => {
      rtLastStreamStatus = "live";
      updateSyncIndicator();
      syncAllPatientsToFirestore(true);
    });
    window.addEventListener("offline", () => {
      rtLastStreamStatus = "offline";
      updateSyncIndicator();
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && navigator.onLine) {
        runRealtimeSyncTick();
      }
    });
    window.addEventListener("focus", () => {
      if (navigator.onLine) {
        runRealtimeSyncTick();
      }
    });
  }

  if (navigator.onLine) {
    setTimeout(runRealtimeSyncTick, 300);
  }
}

/* ==========================================================================
   18. INITIALIZATION & VER 3.1 INTERACTION ENHANCEMENTS
   ========================================================================== */
function copyTextToClipboard(text, successMsg = "Đã sao chép vào bộ nhớ tạm!") {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(successMsg)).catch(() => fallbackCopyText(text, successMsg));
  } else {
    fallbackCopyText(text, successMsg);
  }
}

function fallbackCopyText(text, successMsg) {
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); showToast(successMsg); } catch (e) {}
  document.body.removeChild(ta);
}

function bindLongPressToElement(el, onLongPress, durationMs = 460) {
  if (!el || el.dataset.longPressBound === "1") return;
  el.dataset.longPressBound = "1";
  let timer = null;
  let startX = 0, startY = 0;
  let moved = false;
  let fired = false;

  const clearTimer = () => {
    if (timer) { clearTimeout(timer); timer = null; }
    el.classList.remove("press-hold-active");
  };

  el.addEventListener("pointerdown", (ev) => {
    if (ev.target && ev.target.closest("button, input, select, textarea, .dx-drag-handle")) return;
    startX = ev.clientX;
    startY = ev.clientY;
    moved = false;
    fired = false;
    el.classList.add("press-hold-active");
    timer = setTimeout(() => {
      if (!moved) {
        fired = true;
        clearTimer();
        if (navigator.vibrate) navigator.vibrate(25);
        onLongPress(ev);
      }
    }, durationMs);
  });

  el.addEventListener("pointermove", (ev) => {
    if (Math.abs(ev.clientX - startX) > 9 || Math.abs(ev.clientY - startY) > 9) {
      moved = true;
      clearTimer();
    }
  }, { passive: true });

  el.addEventListener("pointerup", () => { clearTimer(); });
  el.addEventListener("pointercancel", () => { clearTimer(); });
  el.addEventListener("pointerleave", () => { clearTimer(); });
  el.addEventListener("contextmenu", (ev) => {
    if (ev.target && ev.target.closest("button, input, select, textarea")) return;
    ev.preventDefault();
    if (!fired) onLongPress(ev);
  });
}

function openRoundProblemActionModal(idx) {
  const pt = getCurrentPatient();
  if (!pt || !pt.problems || !pt.problems[idx]) return;
  const prb = pt.problems[idx];
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Tùy chọn vấn đề — ${prb.title}</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <p class="muted" style="margin-top:0;">Trạng thái: <b>${prb.status || "-"}</b> • Diễn tiến: <b>${prb.trend || "-"}</b></p>
    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
      <button type="button" class="btn-primary" style="flex:1;" onclick="closeModal(); openEditProblemModal(${idx});">✎ Sửa vấn đề</button>
      <button type="button" class="btn-danger" style="flex:1;" onclick="closeModal(); deleteProblemWithConfirm(${idx});">🗑 Xóa vấn đề</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function openRoundSymptomActionModal(type, idx) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const rs = ensureRoundState(pt);
  const arr = type === "new" ? rs.newSymptoms : rs.admissionSymptoms;
  const val = arr && arr[idx];
  if (val === undefined) return;

  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Chỉnh sửa triệu chứng</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <label>Nội dung triệu chứng</label>
    <input type="text" id="edtRoundSymVal" value="${String(val).replace(/"/g, "&quot;")}" />
    <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
      <button type="button" class="btn-primary" style="flex:1;" onclick="saveEditedRoundSymptom('${type}', ${idx})">Lưu thay đổi</button>
      <button type="button" class="btn-danger" onclick="closeModal(); removeRoundSymptomItem('${type}', ${idx});">🗑 Xóa</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveEditedRoundSymptom(type, idx) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const rs = ensureRoundState(pt);
  const arr = type === "new" ? rs.newSymptoms : rs.admissionSymptoms;
  const nextVal = (document.getElementById("edtRoundSymVal")?.value || "").trim();
  if (!arr || arr[idx] === undefined || !nextVal) return;
  pushUndoSnapshot();
  arr[idx] = nextVal;
  saveDb(pt.id);
  closeModal();
  renderRoundSection(pt);
  enhanceAllInputsWithClearAndSuggest();
}

function openRoundHistoryActionModal(rIdx) {
  const pt = getCurrentPatient();
  if (!pt || !pt.rounds || !pt.rounds[rIdx]) return;
  const r = pt.rounds[rIdx];
  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Phiếu đi buồng — ${r.timestamp}</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <label>Bàn giao &amp; kế hoạch</label>
    <textarea id="edtRoundHistHandover">${r.handover || ""}</textarea>
    <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
      <button type="button" class="btn-primary" style="flex:1;" onclick="saveEditedRoundHistory(${rIdx})">Lưu thay đổi</button>
      <button type="button" class="btn-danger" onclick="deleteRoundHistoryItem(${rIdx})">🗑 Xóa phiếu</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveEditedRoundHistory(rIdx) {
  const pt = getCurrentPatient();
  if (!pt || !pt.rounds || !pt.rounds[rIdx]) return;
  const nextHo = (document.getElementById("edtRoundHistHandover")?.value || "").trim();
  pushUndoSnapshot();
  pt.rounds[rIdx].handover = nextHo;
  saveDb(pt.id);
  closeModal();
  renderRoundSection(pt);
}

function deleteRoundHistoryItem(rIdx) {
  const pt = getCurrentPatient();
  if (!pt || !pt.rounds || !pt.rounds[rIdx]) return;
  askConfirm("Xóa phiếu đi buồng", `Xóa phiếu đi buồng lúc ${pt.rounds[rIdx].timestamp}?`, () => {
    pushUndoSnapshot();
    pt.rounds.splice(rIdx, 1);
    saveDb(pt.id);
    closeModal();
    renderRoundSection(pt);
  }, true);
}

function openSymptomDetailAc(detailInputId, symNameInputId) {
  const detailInp = document.getElementById(detailInputId);
  if (!detailInp) return;
  const wrap = detailInp.closest(".ac-wrap");
  if (!wrap) return;
  if (activeAcMenuEl && activeAcInputId !== detailInputId) closeAllFocusAc();

  let menu = wrap.querySelector(".ac-menu");
  if (!menu) {
    menu = document.createElement("div");
    menu.className = "ac-menu";
    wrap.appendChild(menu);
  }

  const baseSuggestions = [
    "Giảm rõ so với hôm qua",
    "Ổn định, không tăng thêm",
    "Tăng nhẹ, cần theo dõi thêm",
    "Xuất hiện mới từ sáng nay",
    "Đáp ứng tốt sau điều chỉnh thuốc"
  ];
  const q = (detailInp.value || "").toLowerCase().trim();
  const filtered = q ? baseSuggestions.filter(s => s.toLowerCase().includes(q)) : baseSuggestions;
  const items = filtered.length ? filtered : baseSuggestions;

  menu.innerHTML = `
    <div class="ac-header">
      <span>Gợi ý đánh giá chi tiết</span>
      <span style="cursor:pointer; padding:0 4px;" onpointerdown="event.preventDefault(); closeAllFocusAc();">✕</span>
    </div>
    <div class="ac-scroll-list">
      ${items.map((lbl, idx) => `<div class="ac-item" data-ac-idx="${idx}"><span style="flex:1;">${lbl}</span></div>`).join("")}
    </div>
  `;
  menu.onwheel = (ev) => { const sc = menu.querySelector(".ac-scroll-list") || menu; if (sc.scrollHeight > sc.clientHeight) ev.stopPropagation(); };
  menu.ontouchmove = (ev) => { const sc = menu.querySelector(".ac-scroll-list") || menu; if (sc.scrollHeight > sc.clientHeight) ev.stopPropagation(); };

  menu.querySelectorAll(".ac-item").forEach(rowEl => {
    rowEl.addEventListener("pointerup", (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      const idx = Number(rowEl.dataset.acIdx);
      const chosen = items[idx];
      if (!chosen) return;
      detailInp.value = chosen;
      closeAllFocusAc();
      if (detailInputId && detailInputId.startsWith("rndSymInlineDetail_")) {
        const parts = detailInputId.replace("rndSymInlineDetail_", "").split("_");
        const sType = parts[0];
        const sIdx = Number(parts[1]);
        saveRoundSymptomInlineDetail(sType, sIdx, detailInp.value, true);
      } else if (detailInp.closest("#sec-round")) {
        saveRoundInlineFieldOnEnter(detailInp, "rnd_symptom");
      }
    });
  });

  menu.classList.add("open");
  activeAcMenuEl = menu;
  activeAcInputId = detailInputId;
}

function renderLabsByDateList(pt, filterDate) {
  const container = document.getElementById("labsByDateContainer");
  if (!container || !pt) return;

  const searchInp = document.getElementById("labSearchInput");
  const rawQuery = searchInp ? searchInp.value : (uiState.labSearchQuery || "");
  uiState.labSearchQuery = rawQuery;
  const q = rawQuery.toLowerCase().trim();

  const rows = (pt.lab_results || []).filter(r => {
    if (filterDate !== "all" && r.date !== filterDate) return false;
    if (!q) return true;
    const meta = (rulePack.labCatalog || []).find(c => c.code === r.code);
    const groupText = meta ? (meta.group || "") : "";
    const abnText = isLabAbnormal(r) ? "bất thường abnormal cao thấp" : "bình thường normal";
    const hay = `${r.name || ""} ${r.code || ""} ${r.value || ""} ${r.unit || ""} ${groupText} ${abnText}`.toLowerCase();
    return hay.includes(q);
  });

  if (rows.length === 0) {
    container.innerHTML = `<div class="muted">${q ? "Không tìm thấy kết quả CLS phù hợp với từ khóa." : "Chưa có kết quả CLS nào trong ngày được chọn."}</div>`;
    return;
  }

  const byDate = {};
  rows.forEach(r => {
    const d = r.date || "Không rõ ngày";
    if (!byDate[d]) byDate[d] = [];
    byDate[d].push(r);
  });

  const sortedDates = Object.keys(byDate).sort();
  const metricOrder = [];
  const metricMeta = new Map();
  rows.forEach(r => {
    const key = r.code || r.name;
    if (!metricMeta.has(key)) {
      metricMeta.set(key, { code: r.code, name: r.name, unit: r.unit || "" });
      metricOrder.push(key);
    }
  });

  const dateColHeaders = sortedDates.map(d => {
    const parts = d.split("-");
    const shortD = parts.length === 3 ? `${parts[2]}/${parts[1]}` : d;
    const times = Array.from(new Set((byDate[d] || []).map(x => x.time).filter(Boolean)));
    const timeStr = times.length ? times.join(", ") : "";
    return `<th><span class="cls-date-line">${shortD}</span>${timeStr ? `<span class="cls-time-line">${timeStr}</span>` : ""}</th>`;
  }).join("");

  const bodyRowsHtml = metricOrder.map(mKey => {
    const meta = metricMeta.get(mKey);
    const unitSuffix = meta.unit && meta.unit !== "mô tả" ? ` <span class="muted" style="font-size:10.5px;">(${meta.unit})</span>` : "";
    const cellsHtml = sortedDates.map(d => {
      const dayItems = (byDate[d] || []).filter(x => (x.code || x.name) === mKey);
      if (!dayItems.length) return `<td style="color:#94a3b8;">-</td>`;
      return `<td>` + dayItems.map(item => {
        const abn = isLabAbnormal(item);
        return `
          <div class="cls-cell-item ${abn ? "abnormal" : ""}" data-lab-id="${item.id}" data-lab-code="${item.code}" style="display:inline-flex; align-items:center; gap:3px; padding:3px 7px; border-radius:6px; margin:1px; background:${abn ? "#fef2f2" : "#f1f5f9"}; border:1px solid ${abn ? "#fca5a5" : "#cbd5e1"}; cursor:pointer; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none;" title="Chạm để xem biểu đồ • Ấn giữ để sửa hoặc xóa CLS">
            <strong style="color:${abn ? "#dc2626" : "#0f172a"};">${escapeHtml(item.value)}</strong>
          </div>
        `;
      }).join("") + `</td>`;
    }).join("");

    return `
      <tr>
        <td class="cls-name-col">${meta.name}${unitSuffix}</td>
        ${cellsHtml}
      </tr>
    `;
  }).join("");

  container.innerHTML = `
    <div class="table-scroll">
      <table class="cls-compact-matrix">
        <thead>
          <tr>
            <th class="cls-name-col">Chỉ số CLS</th>
            ${dateColHeaders}
          </tr>
        </thead>
        <tbody>
          ${bodyRowsHtml}
        </tbody>
      </table>
    </div>
  `;

  if (typeof bindLabLongPressHandlers === "function") {
    bindLabLongPressHandlers(pt);
  }
}

function bindLabCellDoubleTapHandlers(container) {
  if (!container) return;
  let lastTapTime = 0;
  let lastTapId = null;

  container.querySelectorAll(".cls-cell-item").forEach(cell => {
    const labId = cell.dataset.labId;
    if (!labId) return;

    cell.addEventListener("dblclick", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openEditLabModal(labId);
    });

    cell.addEventListener("pointerup", (e) => {
      if (e.pointerType === "mouse") return;
      const now = Date.now();
      if (lastTapId === labId && (now - lastTapTime) < 340) {
        e.preventDefault();
        e.stopPropagation();
        lastTapTime = 0;
        lastTapId = null;
        openEditLabModal(labId);
      } else {
        lastTapTime = now;
        lastTapId = labId;
      }
    });
  });
}

/* ==========================================================================
   19. VER 8.0 NON-BLOCKING TOAST & ENTER-TO-SAVE EXAM HELPERS
   ========================================================================== */
function showToast(message, type = "ok") {
  let container = document.getElementById("toastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  const pill = document.createElement("div");
  pill.className = `toast-pill ${type === "warn" ? "toast-warn" : (type === "error" ? "toast-error" : "")}`;
  pill.textContent = message;
  container.appendChild(pill);
  requestAnimationFrame(() => pill.classList.add("show"));
  setTimeout(() => {
    pill.classList.remove("show");
    setTimeout(() => pill.remove(), 250);
  }, 3000);
}

function saveAllIntakeExamSilently(triggerEl = null, sugCtx = "") {
  const pt = getCurrentPatient();
  if (!pt) return;
  pushUndoSnapshot();

  if (triggerEl && sugCtx) {
    const val = (triggerEl.value || "").trim();
    if (val) addCustomSuggestionToRulePack(sugCtx, val);
  }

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

  const fb = ensureFunctionalFields(pt);
  fb.appetiteText = (document.getElementById("funcAppetiteInput")?.value || "").trim();
  fb.stoolText = (document.getElementById("funcStoolInput")?.value || "").trim();
  fb.urineText = (document.getElementById("funcUrineInput")?.value || "").trim();
  fb.sleepText = (document.getElementById("funcSleepInput")?.value || "").trim();

  pt.history_tags = [];
  pt.other_history_text = (document.getElementById("txtOtherHistory")?.value || "").trim();
  pt.prior_treatments_text = (document.getElementById("txtPriorTreatments")?.value || "").trim();

  pt.organ_exams = {};
  pt.organ_notes = pt.organ_notes || {};
  (rulePack.organSystems || []).forEach(sys => {
    const el = document.getElementById(`organNote_${sys.system}`);
    if (el) pt.organ_notes[sys.system] = el.value.trim();
  });

  if (pt.has_pressure_ulcer && document.querySelector('[data-pu-card="intake_pu"]')) {
    pt.pressure_ulcers = collectPressureUlcerFormFromDom("intake_pu");
  }
  saveDb(pt.id);
  hideMobileKeyboard(triggerEl);
  renderMedicalRecordViewMode(pt);
  showToast("Đã lưu phần đang nhập & toàn bộ phần đang khám");
}

function saveRoundInlineFieldOnEnter(el, sugCtx) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const val = (el?.value || "").trim();

  if (el.id === "rndAdmSymInput" || el.id === "rndAdmSymDetailInput") {
    addRoundSymptomItem("admission");
    showToast("Đã lưu triệu chứng đi buồng");
    return;
  }
  if (el.id === "roundSingleDxInput") {
    addRoundSingleDiagnosis();
    showToast("Đã thêm chẩn đoán hiện tại");
    return;
  }

  pushUndoSnapshot();
  if (val && sugCtx) addCustomSuggestionToRulePack(sugCtx, val);

  const rs = ensureRoundState(pt);
  rs.functional = {
    appetiteText: (document.getElementById("rndFuncAppetite")?.value || "").trim(),
    stoolText: (document.getElementById("rndFuncStool")?.value || "").trim(),
    urineText: (document.getElementById("rndFuncUrine")?.value || "").trim(),
    sleepText: (document.getElementById("rndFuncSleep")?.value || "").trim()
  };

  rs.organDetails = rs.organDetails || {};
  (rulePack.organSystems || []).forEach(org => {
    const noteEl = document.getElementById(`rndOrganNote_${org.system}`);
    if (noteEl) rs.organDetails[org.system] = noteEl.value.trim();
  });

  (pt.problems || []).forEach((prb, idx) => {
    const tr = document.getElementById(`rndTrend_${idx}`)?.value;
    const nt = document.getElementById(`rndNote_${idx}`)?.value;
    if (tr) prb.trend = tr;
    if (nt !== undefined) prb.note = nt.trim();
  });

  const hoEl = document.getElementById("rndHandoverInput");
  if (hoEl) pt.handover_note = hoEl.value.trim();

  saveDb(pt.id);
  hideMobileKeyboard(el);
  showToast("Đã lưu nội dung đi buồng");
}

function renderRoundTodayLabsPreview(pt) {
  const box = document.getElementById("roundTodayLabsPreview");
  if (!box || !pt) return;
  const today = new Date().toISOString().slice(0, 10);
  const todayLabs = (pt.lab_results || []).filter(r => r.date === today);
  if (!todayLabs.length) {
    box.innerHTML = `<span class="muted" style="font-size:12px;">Chưa có CLS nhập trong ngày hôm nay (${today}).</span>`;
    return;
  }
  box.innerHTML = `
    <div style="font-size:12px; font-weight:700; color:#0b2545; margin-bottom:4px;">CLS hôm nay (${today}):</div>
    <div style="display:flex; flex-wrap:wrap; gap:5px;">
      ${todayLabs.map(r => `
        <span class="lab-pill ${isLabAbnormal(r) ? "abnormal" : ""}" style="font-size:12px; padding:4px 8px;">
          ${r.name}: <strong>${r.value}</strong> ${r.unit !== "mô tả" ? r.unit : ""}
        </span>
      `).join("")}
    </div>
  `;
}

function commitRoundOrganQuickEntry(sysCode) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const rs = ensureRoundState(pt);
  const quickInp = document.getElementById(`rndOrganQuick_${sysCode}`);
  const noteTa = document.getElementById(`rndOrganNote_${sysCode}`);
  const val = (quickInp?.value || "").trim();
  if (!val) return;

  pushUndoSnapshot();
  addCustomSuggestionToRulePack(`organ_round_${sysCode}`, val);

  if (noteTa) {
    const cur = (noteTa.value || "").trim();
    noteTa.value = cur ? `${cur}\n${val}` : val;
    rs.organDetails = rs.organDetails || {};
    rs.organDetails[sysCode] = noteTa.value.trim();
  }

  quickInp.value = "";
  hideMobileKeyboard(quickInp);
  saveDb(pt.id);
  showToast("Đã đẩy vào chi tiết khám đi buồng & lưu gợi ý");
}

/* ==========================================================================
   20. VER 9.1 PER-SECTION ENTER SAVE & FULL WARD ROUND SHEET EDITOR MODAL
   ========================================================================== */
function saveSingleIntakeFunctionalField(el, sugCtx) {
  const pt = getCurrentPatient();
  if (!pt || !el) return;
  const val = (el.value || "").trim();
  const ctxMap = {
    funcAppetiteInput: "func_appetite",
    funcStoolInput: "func_stool",
    funcUrineInput: "func_urine",
    funcSleepInput: "func_sleep"
  };
  const resolvedCtx = sugCtx || ctxMap[el.id] || "";
  pushUndoSnapshot();
  if (val && resolvedCtx) {
    addCustomSuggestionToRulePack(resolvedCtx, val);
  }

  const fb = ensureFunctionalFields(pt);
  const labelMap = {
    funcAppetiteInput: ["appetiteText", "Ăn uống & Nuốt"],
    funcStoolInput: ["stoolText", "Đại tiện & Trung tiện"],
    funcUrineInput: ["urineText", "Tiểu tiện"],
    funcSleepInput: ["sleepText", "Giấc ngủ & Vận động"]
  };
  const entry = labelMap[el.id];
  if (entry) {
    fb[entry[0]] = val;
    saveDb(pt.id, { syncSharedMeta: Boolean(val && resolvedCtx) });
    hideMobileKeyboard(el);
    renderMedicalRecordViewMode(pt);
    if (uiState.activeSection === "repository") rerenderActiveRepo();
    showToast(`Đã lưu Sinh hoạt: ${entry[1]}${val ? " & lưu vào Kho gợi ý" : ""}`);
  } else {
    saveAllIntakeExamSilently(el, resolvedCtx);
  }
}

function commitIntakeOrganQuickEntry(sysCode) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const quickInp = document.getElementById(`organQuick_${sysCode}`);
  const noteTa = document.getElementById(`organNote_${sysCode}`);
  const val = (quickInp?.value || "").trim();
  const org = (rulePack.organSystems || []).find(o => o.system === sysCode);
  const orgLabel = org ? org.label : sysCode;

  if (!val) {
    saveSingleIntakeOrganNote(sysCode);
    return;
  }

  pushUndoSnapshot();
  addCustomSuggestionToRulePack(`organ_intake_${sysCode}`, val);
  pt.organ_notes = pt.organ_notes || {};
  if (noteTa) {
    const cur = (noteTa.value || "").trim();
    noteTa.value = cur ? `${cur}\n${val}` : val;
    pt.organ_notes[sysCode] = noteTa.value.trim();
  }
  quickInp.value = "";
  hideMobileKeyboard(quickInp);
  saveDb(pt.id);
  renderMedicalRecordViewMode(pt);
  showToast(`Đã lưu khám ${orgLabel} & thêm vào gợi ý`);
}

function saveSingleIntakeOrganNote(sysCode) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const noteTa = document.getElementById(`organNote_${sysCode}`);
  if (!noteTa) return;
  const org = (rulePack.organSystems || []).find(o => o.system === sysCode);
  const orgLabel = org ? org.label : sysCode;
  const val = noteTa.value.trim();

  pushUndoSnapshot();
  if (val) {
    val.split(/\r?\n/).map(s => s.trim()).filter(Boolean).forEach(line => {
      addCustomSuggestionToRulePack(`organ_intake_${sysCode}`, line);
    });
  }
  pt.organ_notes = pt.organ_notes || {};
  pt.organ_notes[sysCode] = val;
  saveDb(pt.id);
  hideMobileKeyboard(noteTa);
  renderMedicalRecordViewMode(pt);
  showToast(`Đã lưu khám ${orgLabel}${val ? " & cập nhật gợi ý" : ""}`);
}

function openFullRoundEditModal(rIdx) {
  const pt = getCurrentPatient();
  if (!pt || !pt.rounds || !pt.rounds[rIdx]) return;
  const r = pt.rounds[rIdx];
  const admStr = (r.admissionSymptomsSnapshot || r.symptomsSnapshot || []).join("\n");
  const newStr = (r.newSymptomsSnapshot || []).join("\n");
  const fn = r.functionalSnapshot || {};
  const probUpdates = Array.isArray(r.problemUpdates) ? r.problemUpdates : [];
  const nextLabsStr = Array.isArray(r.nextLabs) ? r.nextLabs.join(", ") : (r.nextLabs || "");

  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <div>
        <strong>Chi tiết &amp; Chỉnh sửa Phiếu đi buồng</strong>
        <div class="muted">${pt.display_name} • ${r.timestamp}</div>
      </div>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>

    <div style="margin-bottom:10px;">
      <label>Thời điểm đi buồng</label>
      <input type="text" id="fullRndTimestamp" value="${(r.timestamp || "").replace(/"/g, "&quot;")}" />
    </div>

    <div style="margin-bottom:10px;">
      <strong style="font-size:13.5px; color:#0b2545; display:block; margin-bottom:6px;">1. Đánh giá các vấn đề trong phiếu</strong>
      ${probUpdates.length === 0
        ? `<div class="muted">Không có mục đánh giá vấn đề trong phiếu này.</div>`
        : probUpdates.map((u, uIdx) => `
            <div class="prob-item" style="background:var(--surface-2); margin-bottom:6px;">
              <div class="prob-top" style="margin-bottom:6px;">
                <input type="text" id="fullRndProbTitle_${uIdx}" value="${(u.title || "").replace(/"/g, "&quot;")}" style="flex:1; font-weight:700;" />
                <select id="fullRndProbTrend_${uIdx}" style="width:auto; min-height:38px;">
                  <option value="Đỡ" ${u.trend === "Đỡ" ? "selected" : ""}>Đỡ</option>
                  <option value="Không đổi" ${u.trend === "Không đổi" ? "selected" : ""}>Không đổi</option>
                  <option value="Nặng hơn" ${u.trend === "Nặng hơn" ? "selected" : ""}>Nặng hơn</option>
                </select>
              </div>
              <input type="text" id="fullRndProbNote_${uIdx}" value="${(u.note || "").replace(/"/g, "&quot;")}" placeholder="Ghi chú diễn tiến..." />
            </div>
          `).join("")
      }
    </div>

    <div class="grid-2" style="margin-bottom:10px;">
      <div>
        <label>2. Diễn tiến triệu chứng (mỗi triệu chứng 1 dòng)</label>
        <textarea id="fullRndAdmSym" style="min-height:76px;">${admStr}</textarea>
      </div>
      <div>
        <label>Triệu chứng mới xuất hiện (mỗi triệu chứng 1 dòng)</label>
        <textarea id="fullRndNewSym" style="min-height:76px;">${newStr}</textarea>
      </div>
    </div>

    <div style="margin-bottom:10px;">
      <strong style="font-size:13.5px; color:#0b2545; display:block; margin-bottom:6px;">3. Tình trạng sinh hoạt trong phiếu</strong>
      <div class="grid-2">
        <div>
          <label>Ăn uống &amp; Nuốt</label>
          <input type="text" id="fullRndFuncAppetite" value="${(fn.appetiteText || "").replace(/"/g, "&quot;")}" />
        </div>
        <div>
          <label>Đại tiện &amp; Trung tiện</label>
          <input type="text" id="fullRndFuncStool" value="${(fn.stoolText || "").replace(/"/g, "&quot;")}" />
        </div>
        <div>
          <label>Tiểu tiện</label>
          <input type="text" id="fullRndFuncUrine" value="${(fn.urineText || "").replace(/"/g, "&quot;")}" />
        </div>
        <div>
          <label>Giấc ngủ &amp; Vận động</label>
          <input type="text" id="fullRndFuncSleep" value="${(fn.sleepText || "").replace(/"/g, "&quot;")}" />
        </div>
      </div>
    </div>

    <div style="margin-bottom:10px;">
      <label>4. Đề nghị CLS tiếp theo (phân tách bằng dấu phẩy)</label>
      <input type="text" id="fullRndNextLabs" value="${nextLabsStr.replace(/"/g, "&quot;")}" />
    </div>

    <div style="margin-bottom:12px;">
      <label>5. Kế hoạch điều chỉnh &amp; Bàn giao</label>
      <textarea id="fullRndHandover" style="min-height:80px;">${r.handover || ""}</textarea>
    </div>

    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px; border-top:1px solid var(--border); padding-top:12px;">
      <button type="button" class="btn-primary" style="flex:2;" onclick="saveFullRoundEditModal(${rIdx})">💾 Lưu toàn bộ phiếu đi buồng</button>
      <button type="button" class="btn-danger" style="flex:1;" onclick="deleteRoundHistoryItem(${rIdx})">🗑 Xóa phiếu</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  enhanceAllInputsWithClearAndSuggest(modal);
}

function saveFullRoundEditModal(rIdx) {
  const pt = getCurrentPatient();
  if (!pt || !pt.rounds || !pt.rounds[rIdx]) return;
  const r = pt.rounds[rIdx];

  pushUndoSnapshot();
  const tsVal = (document.getElementById("fullRndTimestamp")?.value || "").trim();
  if (tsVal) r.timestamp = tsVal;

  const probUpdates = Array.isArray(r.problemUpdates) ? r.problemUpdates : [];
  r.problemUpdates = probUpdates.map((u, uIdx) => ({
    title: (document.getElementById(`fullRndProbTitle_${uIdx}`)?.value || u.title || "").trim(),
    trend: document.getElementById(`fullRndProbTrend_${uIdx}`)?.value || u.trend || "Không đổi",
    note: (document.getElementById(`fullRndProbNote_${uIdx}`)?.value || "").trim()
  })).filter(u => u.title);

  const admLines = (document.getElementById("fullRndAdmSym")?.value || "")
    .split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const newLines = (document.getElementById("fullRndNewSym")?.value || "")
    .split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  r.admissionSymptomsSnapshot = admLines;
  r.newSymptomsSnapshot = newLines;

  r.functionalSnapshot = {
    appetiteText: (document.getElementById("fullRndFuncAppetite")?.value || "").trim(),
    stoolText: (document.getElementById("fullRndFuncStool")?.value || "").trim(),
    urineText: (document.getElementById("fullRndFuncUrine")?.value || "").trim(),
    sleepText: (document.getElementById("fullRndFuncSleep")?.value || "").trim()
  };

  const nextLabsRaw = (document.getElementById("fullRndNextLabs")?.value || "").trim();
  r.nextLabs = nextLabsRaw ? nextLabsRaw.split(",").map(s => s.trim()).filter(Boolean) : [];
  r.handover = (document.getElementById("fullRndHandover")?.value || "").trim();

  if (rIdx === 0 && r.handover) {
    pt.handover_note = r.handover;
  }

  saveDb(pt.id);
  closeModal();
  renderRoundSection(pt);
  if (uiState.activeSection === "overview") renderOverviewSection(pt);
  showToast("Đã cập nhật toàn bộ phiếu đi buồng");
}

function loadRoundIntoEntryForm(rIdx) {
  const pt = getCurrentPatient();
  if (!pt || !pt.rounds || !pt.rounds[rIdx]) return;
  const r = pt.rounds[rIdx];
  const rs = ensureRoundState(pt);

  uiState.editingRoundIdx = rIdx;

  rs.admissionSymptoms = [...(r.admissionSymptomsSnapshot || r.symptomsSnapshot || [])];
  rs.newSymptoms = [...(r.newSymptomsSnapshot || [])];

  const fn = r.functionalSnapshot || {};
  rs.functional = {
    appetiteText: fn.appetiteText || "",
    stoolText: fn.stoolText || "",
    urineText: fn.urineText || "",
    sleepText: fn.sleepText || ""
  };

  if (r.organNotesSnapshot && typeof r.organNotesSnapshot === "object") {
    rs.organDetails = { ...(rs.organDetails || {}), ...r.organNotesSnapshot };
  }

  if (Array.isArray(r.diagnosesSnapshot) && r.diagnosesSnapshot.length > 0) {
    pt.current_diagnoses = JSON.parse(JSON.stringify(r.diagnosesSnapshot));
  }

  if (Array.isArray(r.problemUpdates) && Array.isArray(pt.problems)) {
    r.problemUpdates.forEach(u => {
      const pMatch = pt.problems.find(p => p.title === u.title);
      if (pMatch) {
        pMatch.trend = u.trend || pMatch.trend;
        pMatch.note = u.note !== undefined ? u.note : pMatch.note;
      }
    });
  }

  renderRoundSection(pt);

  const nextLabsStr = Array.isArray(r.nextLabs) ? r.nextLabs.join(", ") : (r.nextLabs || "");
  const nextLabsInp = document.getElementById("rndNextLabsCustom");
  if (nextLabsInp) nextLabsInp.value = nextLabsStr;
  const hoInp = document.getElementById("rndHandoverInput");
  if (hoInp) hoInp.value = r.handover || "";

  enhanceAllInputsWithClearAndSuggest();
  const formCard = document.getElementById("roundEntryFormCard");
  if (formCard) formCard.scrollIntoView({ behavior: "smooth", block: "start" });
  showToast(`Đã đưa phiếu ${r.timestamp} lên màn hình nhập để chỉnh sửa`);
}

function deleteCurrentlyEditingRound() {
  const pt = getCurrentPatient();
  const idx = uiState.editingRoundIdx;
  if (!pt || typeof idx !== "number" || !pt.rounds || !pt.rounds[idx]) return;
  const target = pt.rounds[idx];
  askConfirm("Xóa phiếu đi buồng", `Bạn có chắc chắn muốn xóa phiếu đi buồng lúc ${target.timestamp}?`, () => {
    pushUndoSnapshot();
    pt.rounds.splice(idx, 1);
    uiState.editingRoundIdx = null;
    saveDb(pt.id);
    renderRoundSection(pt);
    if (uiState.activeSection === "overview") renderOverviewSection(pt);
    showToast("Đã xóa phiếu đi buồng");
  }, true);
}

function cancelEditingRoundMode() {
  const pt = getCurrentPatient();
  uiState.editingRoundIdx = null;
  if (pt) {
    renderRoundSection(pt);
    enhanceAllInputsWithClearAndSuggest();
  }
  showToast("Đã thoát chế độ sửa phiếu");
}

/* Init */
updateUndoRedoButtons();
updateAuthHeaderUI();
updateSyncIndicator();
renderWardList();
renderPatientWorkspace();
enhanceAllInputsWithClearAndSuggest();
startRealtimeTwoWaySyncLoop();

/* ==========================================================================
   21. MOBILE KEYBOARD VIEWPORT PUSH & GLOBAL ENTER-TO-SAVE (BỆNH ÁN / ĐI BUỒNG)
   ========================================================================== */
function adjustAcMenuAboveKeyboard(targetEl) {
  if (!targetEl || !targetEl.closest) return;
  const wrap = targetEl.closest(".ac-wrap");
  if (!wrap) return;
  const menu = wrap.querySelector(".ac-menu.open");
  if (!menu) return;

  const vv = window.visualViewport;
  const vpHeight = vv ? vv.height : window.innerHeight;
  const vpTop = vv ? vv.offsetTop : 0;
  const rect = targetEl.getBoundingClientRect();

  const spaceBelow = (vpTop + vpHeight) - rect.bottom - 12;
  const spaceAbove = rect.top - vpTop - 72;

  menu.classList.remove("ac-flip-up");
  const listEl = menu.querySelector(".ac-scroll-list");

  if (spaceBelow < 150 && spaceAbove > spaceBelow) {
    menu.classList.add("ac-flip-up");
    const maxH = Math.max(120, Math.min(250, spaceAbove));
    menu.style.maxHeight = maxH + "px";
    if (listEl) listEl.style.maxHeight = Math.max(84, maxH - 36) + "px";
  } else {
    const maxH = Math.max(120, Math.min(260, spaceBelow));
    menu.style.maxHeight = maxH + "px";
    if (listEl) listEl.style.maxHeight = Math.max(84, maxH - 36) + "px";
  }
}

function pushFocusedInputForMobileKeyboard(el) {
  if (!el || window.innerWidth >= 900) return;
  setTimeout(() => {
    try {
      const vv = window.visualViewport;
      const vpHeight = vv ? vv.height : window.innerHeight;
      const rect = el.getBoundingClientRect();
      const modalEl = el.closest ? el.closest(".modal") : null;
      if (modalEl) {
        if (rect.top < 12 || rect.bottom > vpHeight - 24) {
          el.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
        setTimeout(() => adjustAcMenuAboveKeyboard(el), 160);
        return;
      }
      const topbarH = 68;
      if (rect.top < topbarH || rect.bottom > vpHeight - 170) {
        const delta = rect.top - topbarH - 8;
        window.scrollBy({ top: delta, behavior: "smooth" });
      }
      setTimeout(() => adjustAcMenuAboveKeyboard(el), 160);
    } catch (_) {}
  }, 240);
}

function initMobileKeyboardViewportPush() {
  if (window.__mobileKbPushBound) return;
  window.__mobileKbPushBound = true;

  document.addEventListener("focusin", (e) => {
    const el = e.target;
    if (!el || !el.matches("input, textarea, select")) return;
    pushFocusedInputForMobileKeyboard(el);
    setTimeout(() => adjustAcMenuAboveKeyboard(el), 60);
  });

  document.addEventListener("input", (e) => {
    const el = e.target;
    if (el && el.closest && el.closest(".ac-wrap")) {
      setTimeout(() => adjustAcMenuAboveKeyboard(el), 30);
    }
  });

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", () => {
      const active = document.activeElement;
      if (active && active.matches && active.matches("input, textarea")) {
        pushFocusedInputForMobileKeyboard(active);
      }
    });
  }
}

function initGlobalSectionEnterSave() {
  if (window.__globalSectionEnterBound) return;
  window.__globalSectionEnterBound = true;

  const specializedIds = new Set([
    "historyQuickDxInput",
    "intakeSingleDxInput",
    "roundSingleDxInput",
    "rndAdmSymInput",
    "rndAdmSymDetailInput"
  ]);

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.keyCode !== 13) return;
    const el = e.target;
    if (!el || !el.matches("input, textarea")) return;
    if (el.tagName === "TEXTAREA" && e.shiftKey) return;

    const inIntake = Boolean(el.closest("#sec-intake"));
    const inRound = Boolean(el.closest("#sec-round"));
    if (!inIntake && !inRound) return;

    if (specializedIds.has(el.id)) return;
    if (
      el.id.startsWith("organQuick_") ||
      el.id.startsWith("rndOrganQuick_") ||
      el.id.startsWith("histEditName_") ||
      el.id.startsWith("histEditExtra_") ||
      el.id.startsWith("rndSymInlineDetail_") ||
      el.className.includes("hist-edit-field-")
    ) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();
    document.querySelectorAll(".ac-menu.open").forEach(m => m.classList.remove("open"));

    const sugCtx = el.dataset.sugCtx || "";
    if (inIntake) {
      if (el.id && el.id.startsWith("func") && typeof saveSingleIntakeFunctionalField === "function") {
        saveSingleIntakeFunctionalField(el, sugCtx);
      } else {
        saveAllIntakeExamSilently(el, sugCtx);
      }
    } else if (inRound) {
      saveRoundInlineFieldOnEnter(el, sugCtx);
    }
  });
}

initMobileKeyboardViewportPush();
initGlobalSectionEnterSave();
