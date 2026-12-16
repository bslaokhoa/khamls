// ============================================================================
// sync-init.js — Đồng bộ Firestore REST API, Google/Email Auth & Backup JSON
// - Admin (maylangthang1101@gmail.com): Toàn quyền đọc/ghi bệnh nhân toàn khoa & kho meta
// - User thường: Chỉ tải & đẩy duy nhất bệnh nhân của chính mình (createdBy == uid),
//   tuyệt đối không ghi đè kho meta/rulePacks chung (vẫn dùng bình thường qua localStorage)
// ============================================================================

const FB_PROJECT_ID = "kham-lam-sang";
const FB_AUTH_KEY = window.FB_API_KEY || ""; // Tự động lấy từ cấu hình nhúng trong index.html nếu có
const GOOGLE_WEB_CLIENT_ID = "852354210645-qatfe6r0bbatju4mebvnmr3bf9atngd7.apps.googleusercontent.com";
const ADMIN_EMAIL = "maylangthang1101@gmail.com";

const SYNC_AUTH_STORAGE_KEY = "khamls_fb_auth_v2";
const PATIENTS_LOCAL_KEY = "khamls_patients_v1";
const META_LOCAL_KEY = "khamls_meta_v1";
const WARD_LOCAL_KEY = "khamls_ward_id";

// ----------------------------------------------------------------------------
// 1. Quản lý phiên đăng nhập & Kiểm tra vai trò (Admin vs User thường)
// ----------------------------------------------------------------------------
function getAuthSession() {
  try {
    const raw = localStorage.getItem(SYNC_AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function saveAuthSession(session) {
  if (!session) {
    localStorage.removeItem(SYNC_AUTH_STORAGE_KEY);
  } else {
    localStorage.setItem(SYNC_AUTH_STORAGE_KEY, JSON.stringify(session));
  }
  updateAuthUI();
}

function isCurrentUserAdmin() {
  const s = getAuthSession();
  return Boolean(
    s &&
    s.idToken &&
    s.email &&
    s.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
}

function getCurrentUserUid() {
  const s = getAuthSession();
  if (s && s.localId) return String(s.localId);
  if (s && s.idToken && s.idToken.includes(".")) {
    try {
      const payload = JSON.parse(atob(s.idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      const uid = payload.user_id || payload.sub || "";
      if (uid) return String(uid);
    } catch (_) {}
  }
  return "";
}

function getActiveApiKey() {
  const s = getAuthSession();
  const cfgKey = (typeof getFirebaseConfig === "function" && getFirebaseConfig()?.apiKey) || "";
  return (s && s.apiKey) || FB_AUTH_KEY || window.__FB_API_KEY__ || cfgKey || "AIzaSyDB1YP-2SCfqrECZ7nMftzD45OETwIKCzE";
}

function getActiveWardId() {
  const cfgWard = (typeof getFirebaseConfig === "function" && getFirebaseConfig()?.wardId) || "";
  return localStorage.getItem(WARD_LOCAL_KEY) || cfgWard || "khoa-noi-1";
}

function getFirebaseAuthSession() {
  return getAuthSession();
}

async function getFirestoreAuthHeaders() {
  const token = await ensureValidIdToken();
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;
  const pill = document.createElement("div");
  pill.className = "toast-pill" + (type === "warn" ? " toast-warn" : type === "error" ? " toast-error" : "");
  pill.textContent = String(message || "");
  container.appendChild(pill);
  requestAnimationFrame(() => pill.classList.add("show"));
  setTimeout(() => {
    pill.classList.remove("show");
    setTimeout(() => pill.remove(), 250);
  }, 3000);
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
  if (typeof AbortController === "undefined") {
    return fetch(url, options);
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } catch (err) {
    if (err && err.name === "AbortError") {
      throw new Error("Quá thời gian kết nối máy chủ (timeout). Vui lòng kiểm tra mạng và thử lại.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function getJwtExpMs(token) {
  try {
    if (!token || !token.includes(".")) return 0;
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload && payload.exp ? Number(payload.exp) * 1000 : 0;
  } catch (_) {
    return 0;
  }
}

// Làm mới ID Token tự động khi hết hạn hoặc khi bị 401
async function ensureValidIdToken(forceRefresh = false) {
  const s = getAuthSession();
  if (!s || !s.idToken) return null;

  const now = Date.now();
  const jwtExp = getJwtExpMs(s.idToken);
  const effectiveExp = jwtExp || Number(s.expiresAt || 0);
  const isExpiredOrNear = !effectiveExp || now >= effectiveExp - 120000;

  if (!forceRefresh && !isExpiredOrNear) {
    return s.idToken;
  }

  if (!s.refreshToken) {
    if (!effectiveExp || now >= effectiveExp) {
      saveAuthSession(null);
      return null;
    }
    return forceRefresh ? null : s.idToken;
  }

  const apiKey = getActiveApiKey();
  if (!apiKey) return s.idToken;

  try {
    const res = await fetchWithTimeout(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(s.refreshToken)}`
    });
    if (!res.ok) {
      // Refresh token hết hạn hoặc bị thu hồi -> xóa phiên cũ để yêu cầu đăng nhập lại thay vì lặp 401
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        saveAuthSession(null);
        return null;
      }
      return (jwtExp && now >= jwtExp) ? null : s.idToken;
    }
    const data = await res.json();
    const newJwtExp = getJwtExpMs(data.id_token);
    const updated = {
      ...s,
      idToken: data.id_token,
      refreshToken: data.refresh_token || s.refreshToken,
      localId: data.user_id || s.localId,
      expiresAt: newJwtExp || (Date.now() + (Number(data.expires_in || 3600) * 1000))
    };
    saveAuthSession(updated);
    return updated.idToken;
  } catch (e) {
    return (jwtExp && now >= jwtExp) ? null : s.idToken;
  }
}

// ----------------------------------------------------------------------------
// 2. Đăng nhập Google Sign-In (Admin) & Email/Password (User thường)
// ----------------------------------------------------------------------------

async function loginWithGooglePopup() {
  clearAuthError();
  const btn = document.getElementById("btnGooglePopupLogin");
  if (btn) btn.disabled = true;
  try {
    if (!window.firebase || !firebase.auth) {
      throw new Error("Không tải được thư viện Firebase Auth (kiểm tra kết nối mạng hoặc trình chặn quảng cáo).");
    }
    const cfg = (typeof getFirebaseConfig === "function" && getFirebaseConfig()) || {
      apiKey: getActiveApiKey(),
      authDomain: "kham-lam-sang.firebaseapp.com",
      projectId: FB_PROJECT_ID
    };
    if (!firebase.apps || !firebase.apps.length) {
      firebase.initializeApp(cfg);
    }
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const result = await firebase.auth().signInWithPopup(provider);
    const user = result.user;
    if (!user) throw new Error("Không nhận được thông tin tài khoản Google.");

    const email = (user.email || "").toLowerCase();
    if (email !== ADMIN_EMAIL.toLowerCase()) {
      await firebase.auth().signOut().catch(() => {});
      throw new Error(`Tài khoản ${email} không phải Admin (${ADMIN_EMAIL}). Vui lòng dùng Cách 2 nếu bạn là User.`);
    }

    const idToken = await user.getIdToken(true);
    handleSwitchAccountCleanup(user.uid);
    saveAuthSession({
      idToken,
      refreshToken: user.refreshToken || user.stsTokenManager?.refreshToken || "",
      localId: user.uid,
      email: user.email,
      displayName: user.displayName || "Admin",
      provider: "google",
      apiKey: cfg.apiKey || getActiveApiKey(),
      expiresAt: Date.now() + 3500 * 1000
    });

    closeAuthModal();
    await syncAllNow({ silent: false });
  } catch (err) {
    let msg = err?.message || "Đăng nhập Google thất bại.";
    if (err?.code === "auth/unauthorized-domain") {
      msg = `Tên miền "${window.location.hostname}" chưa được cấp phép trong Firebase Console → Authentication → Settings → Authorized domains.`;
    } else if (err?.code === "auth/popup-blocked") {
      msg = "Trình duyệt đã chặn cửa sổ Popup đăng nhập Google. Vui lòng cho phép mở Popup rồi thử lại.";
    } else if (err?.code === "auth/popup-closed-by-user") {
      msg = "Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.";
    }
    showAuthError(msg);
  } finally {
    if (btn) btn.disabled = false;
  }
}

function initGoogleSignInButton() {
  const container = document.getElementById("googleSignInBtnContainer") || document.getElementById("googleSignInContainer");
  if (!container) return;

  if (!GOOGLE_WEB_CLIENT_ID || GOOGLE_WEB_CLIENT_ID.includes("THAY_")) {
    container.innerHTML = `<div style="padding:10px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:13px;">
      Chưa điền đầy đủ <b>GOOGLE_WEB_CLIENT_ID</b> trong file <code>sync-init.js</code>.
    </div>`;
    return;
  }

  // Đã có nút Google Popup chính thức (#btnGooglePopupLogin), không cần ép render GSI nếu bị chặn
  if (!window.google || !window.google.accounts || !window.google.accounts.id) {
    return;
  }

  window.google.accounts.id.initialize({
    client_id: GOOGLE_WEB_CLIENT_ID,
    callback: handleGoogleCredentialResponse,
    auto_select: false
  });

  container.innerHTML = "";
  window.google.accounts.id.renderButton(container, {
    theme: "outline",
    size: "large",
    text: "signin_with",
    shape: "rectangular",
    width: 320
  });
}

async function handleGoogleCredentialResponse(response) {
  clearAuthError();
  const apiKey = getActiveApiKey();
  if (!apiKey) {
    showAuthError("Thiếu cấu hình Firebase API Key.");
    return;
  }

  try {
    const res = await fetchWithTimeout(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        postBody: `id_token=${response.credential}&providerId=google.com`,
        requestUri: window.location.origin,
        returnIdpCredential: true,
        returnSecureToken: true
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error?.message || "Đăng nhập Google thất bại.");
    }

    const email = (data.email || "").toLowerCase();
    if (email !== ADMIN_EMAIL.toLowerCase()) {
      throw new Error(`Tài khoản ${email} không phải Admin (${ADMIN_EMAIL}). Vui lòng dùng Cách 2 nếu bạn là User.`);
    }

    handleSwitchAccountCleanup(data.localId);

    saveAuthSession({
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      localId: data.localId,
      email: data.email,
      displayName: data.displayName || "Admin",
      provider: "google",
      apiKey,
      expiresAt: Date.now() + (Number(data.expiresIn || 3600) * 1000)
    });

    closeAuthModal();
    await syncAllNow({ silent: false });
  } catch (err) {
    showAuthError(err.message);
  }
}

function mapFirebaseAuthErrorMessage(rawMsg) {
  const code = String(rawMsg || "").toUpperCase();
  if (code.includes("INVALID_LOGIN_CREDENTIALS") || code.includes("INVALID_PASSWORD") || code.includes("EMAIL_NOT_FOUND")) {
    return "Sai email hoặc mật khẩu. Vui lòng kiểm tra lại.";
  }
  if (code.includes("INVALID_EMAIL")) return "Email không đúng định dạng.";
  if (code.includes("USER_DISABLED")) return "Tài khoản này đã bị vô hiệu hóa.";
  if (code.includes("TOO_MANY_ATTEMPTS")) return "Thử đăng nhập quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.";
  if (code.includes("NETWORK") || code.includes("FAILED TO FETCH")) return "Lỗi kết nối mạng. Vui lòng kiểm tra Wi-Fi/4G.";
  return rawMsg || "Đăng nhập thất bại. Vui lòng thử lại.";
}

async function loginWithEmailPassword(email, password) {
  clearAuthError();
  const cleanEmail = String(email || "").trim();
  const cleanPass = String(password || "");
  if (!cleanEmail || !cleanPass) {
    showAuthError("Vui lòng nhập đầy đủ email và mật khẩu.");
    return;
  }
  const apiKey = getActiveApiKey();
  if (!apiKey) {
    showAuthError("Thiếu cấu hình Firebase API Key.");
    return;
  }

  const submitBtn = document.querySelector("#emailLoginForm button[type='submit']");
  const origBtnText = submitBtn ? submitBtn.textContent : "";
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Đang đăng nhập...";
  }

  try {
    const res = await fetchWithTimeout(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: cleanEmail,
        password: cleanPass,
        returnSecureToken: true
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(mapFirebaseAuthErrorMessage(data.error?.message));
    }

    syncAllInFlight = false;
    syncAllQueued = false;
    handleSwitchAccountCleanup(data.localId);

    saveAuthSession({
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      localId: data.localId,
      email: data.email,
      displayName: (data.email || cleanEmail).split("@")[0],
      provider: "password",
      apiKey,
      expiresAt: Date.now() + (Number(data.expiresIn || 3600) * 1000)
    });

    window.rtLastStreamStatus = "polling";
    updateAuthUI();
    closeAuthModal();
    await syncAllNow({ silent: false });
  } catch (err) {
    showAuthError(mapFirebaseAuthErrorMessage(err?.message));
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = origBtnText || "Đăng nhập bằng Email";
    }
  }
}

// Xóa bộ nhớ đệm danh sách bệnh nhân khi chuyển sang bác sĩ khác để tránh lộ dữ liệu
function handleSwitchAccountCleanup(newUid) {
  const prev = getAuthSession();
  if (prev && prev.localId && prev.localId !== newUid) {
    localStorage.removeItem(PATIENTS_LOCAL_KEY);
    if (typeof DELETED_PATIENTS_KEY !== "undefined") {
      localStorage.removeItem(DELETED_PATIENTS_KEY);
    }
    if (typeof db !== "undefined" && db) {
      db.patients = [];
      if (typeof STORAGE_KEY !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      }
    }
    if (typeof uiState !== "undefined") {
      uiState.selectedPatientId = null;
    }
    if (typeof renderWardList === "function") renderWardList();
    if (typeof renderPatientWorkspace === "function") renderPatientWorkspace();
  }
}

function logoutFirebase() {
  syncAllInFlight = false;
  syncAllQueued = false;
  window.rtLastStreamStatus = "idle";
  try {
    if (window.firebase && typeof window.firebase.auth === "function") {
      window.firebase.auth().signOut().catch(() => {});
    }
  } catch (_) {}
  localStorage.removeItem(PATIENTS_LOCAL_KEY);
  if (typeof DELETED_PATIENTS_KEY !== "undefined") {
    localStorage.removeItem(DELETED_PATIENTS_KEY);
  }
  if (typeof db !== "undefined" && db) {
    db.patients = [];
    if (typeof STORAGE_KEY !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    }
  }
  if (typeof uiState !== "undefined") {
    uiState.selectedPatientId = null;
  }
  const passInput = document.getElementById("fbLoginPassword") || document.getElementById("authPassInput");
  if (passInput) passInput.value = "";
  clearAuthError();
  saveAuthSession(null);
  if (typeof renderWardList === "function") renderWardList();
  if (typeof renderPatientWorkspace === "function") renderPatientWorkspace();
  initGoogleSignInButton();
  setSyncStatus("Đã đăng xuất (Chế độ cục bộ)", "neutral");
  showToast("Đã đăng xuất tài khoản Cloud");
}

// ----------------------------------------------------------------------------
// 3. Chuyển đổi định dạng JSON <-> Firestore Document
// ----------------------------------------------------------------------------
function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    if (!Number.isFinite(val)) return { nullValue: null };
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(toFirestoreValue) } };
  }
  if (typeof val === "object") {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreValue(fv) {
  if (!fv || typeof fv !== "object") return null;
  if ("nullValue" in fv) return null;
  if ("booleanValue" in fv) return Boolean(fv.booleanValue);
  if ("integerValue" in fv) return Number(fv.integerValue);
  if ("doubleValue" in fv) return Number(fv.doubleValue);
  if ("stringValue" in fv) return String(fv.stringValue);
  if ("arrayValue" in fv) {
    return (fv.arrayValue.values || []).map(fromFirestoreValue);
  }
  if ("mapValue" in fv) {
    const obj = {};
    const fields = fv.mapValue.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      obj[k] = fromFirestoreValue(v);
    }
    return obj;
  }
  return null;
}

function parseFirestoreDoc(doc) {
  let obj = {};
  const fields = doc.fields || {};
  for (const [k, v] of Object.entries(fields)) {
    obj[k] = fromFirestoreValue(v);
  }
  // Tương thích với dữ liệu cũ lưu dạng chuỗi JSON hoặc object lồng nhau (payload_json / data / payload / json...)
  if (!obj.display_name && !obj.status) {
    const candidateKeys = ["payload_json", "payload", "data", "json", "patient_json", "patient", "record"];
    for (const k of [...candidateKeys, ...Object.keys(obj)]) {
      const val = obj[k];
      if (typeof val === "string" && val.trim().startsWith("{")) {
        try {
          const parsed = JSON.parse(val);
          if (parsed && typeof parsed === "object" && (parsed.display_name || parsed.status || parsed.id || parsed.name)) {
            obj = { ...obj, ...parsed };
            break;
          }
        } catch (_) {}
      } else if (val && typeof val === "object" && !Array.isArray(val) && (val.display_name || val.status || val.name)) {
        obj = { ...obj, ...val };
        break;
      }
    }
  }
  if (!obj.id && doc.name) {
    obj.id = doc.name.split("/").pop();
  }
  if (!obj.status && (obj.display_name || obj.name)) {
    obj.status = "active";
  }
  return obj;
}

// ----------------------------------------------------------------------------
// 4. Đồng bộ dữ liệu: Admin (Toàn quyền) vs User thường (Chỉ bệnh nhân của mình)
// ----------------------------------------------------------------------------
async function pullPatientsFromCloud(wardId, idToken) {
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${FB_PROJECT_ID}/databases/(default)/documents`;

  // LUỒNG ADMIN: Tải toàn bộ danh sách bệnh nhân trong khoa (có phân trang)
  if (isCurrentUserAdmin()) {
    let allDocs = [];
    let pageToken = "";
    do {
      const url = `${baseUrl}/wards/${encodeURIComponent(wardId)}/patients?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}`;
      const res = await fetchWithTimeout(url, {
        headers: { Authorization: `Bearer ${idToken}` }
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      }
      const json = await res.json();
      if (Array.isArray(json.documents)) {
        allDocs = allDocs.concat(json.documents.map(parseFirestoreDoc));
      }
      pageToken = json.nextPageToken || "";
    } while (pageToken);
    return allDocs;
  }

  // LUỒNG USER THƯỜNG: Chỉ truy vấn bệnh nhân có createdBy == uid hiện tại
  const uid = getCurrentUserUid();
  if (!uid) return [];

  const queryBody = {
    structuredQuery: {
      from: [{ collectionId: "patients" }],
      where: {
        fieldFilter: {
          field: { fieldPath: "createdBy" },
          op: "EQUAL",
          value: { stringValue: uid }
        }
      },
      limit: 300
    }
  };

  const res = await fetchWithTimeout(`${baseUrl}/wards/${encodeURIComponent(wardId)}:runQuery`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(queryBody)
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  }

  const rows = await res.json();
  return rows
    .filter(row => row.document)
    .map(row => parseFirestoreDoc(row.document));
}

async function pushPatientToCloud(wardId, idToken, patient) {
  const uid = getCurrentUserUid();
  const isAdmin = isCurrentUserAdmin();

  // Nếu là User thường: không đẩy hồ sơ thuộc về bác sĩ khác
  if (!isAdmin && patient.createdBy && patient.createdBy !== uid) {
    return;
  }

  // Đảm bảo luôn gắn createdBy = uid của người tạo để khớp Firestore Rules
  const payload = {
    ...patient,
    createdBy: patient.createdBy || uid,
    updatedAt: patient.updatedAt || Date.now()
  };

  const docId = encodeURIComponent(String(payload.id));
  const url = `https://firestore.googleapis.com/v1/projects/${FB_PROJECT_ID}/databases/(default)/documents/wards/${encodeURIComponent(wardId)}/patients/${docId}`;

  const fields = {};
  for (const [k, v] of Object.entries(payload)) {
    if (v !== undefined) fields[k] = toFirestoreValue(v);
  }

  const res = await fetchWithTimeout(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ fields })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Lỗi lưu BN ${payload.display_name || payload.name || payload.id}: HTTP ${res.status}${errText ? ` (${errText.slice(0, 120)})` : ""}`);
  }
}

async function deletePatientFromCloud(patientId) {
  const idToken = await ensureValidIdToken();
  if (!idToken) return; // Offline thì chỉ xóa local

  const wardId = getActiveWardId();
  const url = `https://firestore.googleapis.com/v1/projects/${FB_PROJECT_ID}/databases/(default)/documents/wards/${encodeURIComponent(wardId)}/patients/${encodeURIComponent(String(patientId))}`;

  const res = await fetchWithTimeout(url, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${idToken}` }
  });

  if (!res.ok && res.status !== 404) {
    throw new Error(`Không thể xóa trên Cloud: HTTP ${res.status}`);
  }
}

// Kho gợi ý dùng chung (/meta):
// - Admin: được đọc VÀ ghi đè lên Cloud
// - User thường: CHỈ đọc về lúc đầu (nếu local chưa có), tuyệt đối KHÔNG ghi đè lên Cloud (giữ chỉnh sửa riêng ở localStorage)
async function syncSharedMeta(wardId, idToken) {
  const url = `https://firestore.googleapis.com/v1/projects/${FB_PROJECT_ID}/databases/(default)/documents/wards/${encodeURIComponent(wardId)}/meta/shared`;
  const rulesKey = typeof RULES_KEY !== "undefined" ? RULES_KEY : "wardmate_rules_v3";

  if (isCurrentUserAdmin()) {
    const metaObj = (typeof rulePack !== "undefined" && rulePack)
      ? rulePack
      : JSON.parse(localStorage.getItem(rulesKey) || localStorage.getItem(META_LOCAL_KEY) || "null");
    if (!metaObj) return;
    localStorage.setItem(META_LOCAL_KEY, JSON.stringify(metaObj));
    const fields = {};
    for (const [k, v] of Object.entries(metaObj)) {
      if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    await fetchWithTimeout(url, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${idToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ fields })
    });
  } else {
    // User thường chỉ kéo kho gợi ý chung nếu máy chưa có dữ liệu local
    const hasLocalRules = Boolean(localStorage.getItem(rulesKey) || localStorage.getItem(META_LOCAL_KEY));
    if (!hasLocalRules) {
      const res = await fetchWithTimeout(url, {
        headers: { Authorization: `Bearer ${idToken}` }
      });
      if (res.ok) {
        const doc = await res.json();
        const parsed = parseFirestoreDoc(doc);
        delete parsed.id;
        if (Object.keys(parsed).length > 0) {
          localStorage.setItem(META_LOCAL_KEY, JSON.stringify(parsed));
          if (typeof rulePack !== "undefined" && rulePack) {
            Object.assign(rulePack, parsed);
            if (typeof ensureAllLabsInCatalog === "function") ensureAllLabsInCatalog();
            if (typeof syncPatientLabsIntoCatalog === "function") syncPatientLabsIntoCatalog();
            localStorage.setItem(rulesKey, JSON.stringify(rulePack));
          } else {
            localStorage.setItem(rulesKey, JSON.stringify(parsed));
          }
        }
      }
    }
  }
}

let syncAllInFlight = false;
let syncAllQueued = false;
let syncAllStartedAt = 0;

// Hàm đồng bộ tổng hợp 2 chiều
async function syncAllNow(options = {}) {
  let idToken = await ensureValidIdToken();
  if (!idToken) {
    if (getAuthSession()) {
      saveAuthSession(null);
    }
    window.rtLastStreamStatus = "idle";
    if (typeof updateSyncIndicator === "function") updateSyncIndicator();
    setSyncStatus("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.", "error");
    if (!options.silent) {
      showAuthError("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
      openAuthModal();
    }
    return;
  }
  if (!navigator.onLine) {
    window.rtLastStreamStatus = "offline";
    if (typeof updateSyncIndicator === "function") updateSyncIndicator();
    return;
  }
  if (syncAllInFlight) {
    if (Date.now() - syncAllStartedAt < 20000) {
      syncAllQueued = true;
      return;
    }
    syncAllInFlight = false;
  }
  syncAllInFlight = true;
  syncAllStartedAt = Date.now();
  if (typeof updateSyncIndicator === "function") updateSyncIndicator();

  const wardId = getActiveWardId();
  const uid = getCurrentUserUid();
  const isAdmin = isCurrentUserAdmin();

  setSyncStatus("Đang đồng bộ...", "syncing");

  try {
    const deletedMap = typeof getDeletedPatientsMap === "function" ? getDeletedPatientsMap() : {};

    // Xóa trên Cloud các bệnh nhân đã xóa offline trước khi kéo về
    for (const delId of Object.keys(deletedMap)) {
      try {
        await deletePatientFromCloud(delId);
        if (typeof clearDeletedPatientTombstone === "function") clearDeletedPatientTombstone(delId);
      } catch (_) {}
    }

    // 1. Kéo danh sách bệnh nhân từ Cloud về theo đúng phân quyền (tự làm mới token 1 lần nếu gặp 401)
    let rawCloudPatients;
    try {
      rawCloudPatients = await pullPatientsFromCloud(wardId, idToken);
    } catch (pullErr) {
      if (String(pullErr?.message || "").includes("HTTP 401")) {
        const refreshed = await ensureValidIdToken(true);
        if (!refreshed) {
          saveAuthSession(null);
          throw new Error("Phiên đăng nhập đã hết hạn (401). Vui lòng đăng nhập lại.");
        }
        idToken = refreshed;
        rawCloudPatients = await pullPatientsFromCloud(wardId, idToken);
      } else {
        throw pullErr;
      }
    }
    const cloudPatients = rawCloudPatients.filter(
      cp => !deletedMap[String(cp.id)]
    );
    const cloudMap = new Map(cloudPatients.map(p => [String(p.id), p]));

    // 2. Đọc danh sách bệnh nhân hiện có (ưu tiên db.patients của core.js nếu có)
    let localPatients = [];
    try {
      if (typeof db !== "undefined" && Array.isArray(db.patients)) {
        localPatients = db.patients;
      } else {
        localPatients = JSON.parse(localStorage.getItem(PATIENTS_LOCAL_KEY) || "[]");
      }
    } catch (e) {
      localPatients = [];
    }
    localPatients = localPatients.filter(lp => lp && !deletedMap[String(lp.id)]);

    const getUpdatedMs = (p) => {
      if (!p) return 0;
      const numTs = Number(p.updatedAt || 0) || 0;
      const isoTs = (p.sync_meta && p.sync_meta.updated_at) ? (Date.parse(p.sync_meta.updated_at) || 0) : 0;
      return Math.max(numTs, Number.isFinite(isoTs) ? isoTs : 0);
    };

    // Nếu là User thường: chỉ giữ và đẩy các bệnh nhân thuộc về chính User này (bỏ qua bệnh nhân mẫu PT-001 mặc định)
    if (!isAdmin) {
      localPatients = localPatients.filter(p => {
        if (String(p.id) === "PT-001" && p.createdBy !== uid) return false;
        return !p.createdBy || p.createdBy === uid;
      });
    }

    const mergedMap = new Map();

    // Đưa dữ liệu Cloud vào trước
    for (const cp of cloudPatients) {
      mergedMap.set(String(cp.id), cp);
    }

    // So sánh với dữ liệu Local: bản nào mới hơn thì giữ và đẩy lên Cloud
    const toPush = [];
    for (const lp of localPatients) {
      const id = String(lp.id);
      if (!lp.createdBy && uid) lp.createdBy = uid;

      const cp = cloudMap.get(id);
      const isPendingLocal = lp.sync_meta && lp.sync_meta.sync_status === "pending";
      if (!cp || isPendingLocal || (getUpdatedMs(lp) > getUpdatedMs(cp))) {
        lp.updatedAt = Math.max(getUpdatedMs(lp), Date.now());
        mergedMap.set(id, lp);
        toPush.push(lp);
      }
    }

    // 3. Đẩy các hồ sơ bệnh nhân mới/cập nhật lên Cloud
    const pushWarnings = [];
    const failedPushIds = new Set();
    for (const item of toPush) {
      try {
        await pushPatientToCloud(wardId, idToken, item);
      } catch (pushErr) {
        console.warn("[Push skipped]", item.id, pushErr);
        failedPushIds.add(String(item.id));
        pushWarnings.push(item.display_name || item.name || item.id);
      }
    }

    // 4. Lưu kết quả đã hợp nhất xuống localStorage và cập nhật giao diện
    const finalList = Array.from(mergedMap.values()).map(p => ({
      ...p,
      sync_meta: {
        ...(p.sync_meta || {}),
        sync_status: failedPushIds.has(String(p.id)) ? "pending" : "synced"
      }
    }));
    localStorage.setItem(PATIENTS_LOCAL_KEY, JSON.stringify(finalList));
    if (typeof db !== "undefined" && db && Array.isArray(db.patients)) {
      db.patients = finalList;
      if (typeof STORAGE_KEY !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      }
    }

    if (typeof uiState !== "undefined") {
      const stillExists = finalList.some(p => p.id === uiState.selectedPatientId);
      if (!stillExists) {
        uiState.selectedPatientId = finalList[0]?.id || null;
      }
    }

    // 5. Kho meta: Admin đẩy lên Cloud; User thường chỉ dùng localStorage của riêng mình
    await syncSharedMeta(wardId, idToken);
    if (typeof ensureAllLabsInCatalog === "function") ensureAllLabsInCatalog();
    if (typeof syncPatientLabsIntoCatalog === "function") syncPatientLabsIntoCatalog();

    window.rtLastStreamStatus = "polling";

    if (typeof renderWardList === "function") {
      renderWardList();
    } else if (typeof window.renderPatientList === "function") {
      window.renderPatientList();
    }
    if (typeof renderPatientWorkspace === "function" && (typeof isUserCurrentlyTypingInForm !== "function" || !isUserCurrentlyTypingInForm())) {
      renderPatientWorkspace();
    }
    if (typeof updateSyncIndicator === "function") {
      updateSyncIndicator();
    }

    const roleLabel = isAdmin ? "Admin (Toàn khoa)" : "Bác sĩ (Cá nhân)";
    setSyncStatus(`Đã đồng bộ (${wardId}: ${finalList.length} HS) • ${roleLabel}`, "success");
    if (!options.silent) {
      if (pushWarnings.length > 0) {
        showToast(`Đã đồng bộ, nhưng còn ${pushWarnings.length} hồ sơ chưa đẩy được: ${pushWarnings.join(", ")}`, "warn");
      } else if (isAdmin && cloudPatients.length === 0) {
        showToast(`Khoa "${wardId}" trên Cloud đang có 0 hồ sơ. Hãy bấm biểu tượng đồng bộ để thử khoa khác (vd: khoa-noi-1).`, "warn");
      } else {
        showToast(`Đồng bộ thành công: ${finalList.length} hồ sơ (${wardId})`);
      }
    }
  } catch (err) {
    console.error("[Sync Error]", err);
    window.rtLastStreamStatus = "error";
    if (typeof updateSyncIndicator === "function") {
      updateSyncIndicator();
    }
    setSyncStatus(`Lỗi đồng bộ: ${err.message}`, "error");
    if (!options.silent) {
      showToast(`Lỗi đồng bộ: ${err.message}`, "error");
      showAuthError(err.message);
    }
  } finally {
    syncAllInFlight = false;
    if (syncAllQueued) {
      syncAllQueued = false;
      setTimeout(() => syncAllNow({ silent: true }), 250);
    }
  }
}

// ----------------------------------------------------------------------------
// 5. Cập nhật trạng thái giao diện nút Đăng nhập / Modal / Cấu hình Sync / Backup
// ----------------------------------------------------------------------------
function updateAuthUI() {
  const s = getAuthSession();
  const isLoggedIn = Boolean(s && s.idToken);
  const label = !isLoggedIn
    ? "🔐 Đăng nhập"
    : isCurrentUserAdmin()
      ? "👑 Admin"
      : `🩺 ${s.displayName || "Bác sĩ"}`;
  const title = !isLoggedIn
    ? "Chưa đăng nhập — Dữ liệu đang lưu Offline trên máy"
    : isCurrentUserAdmin()
      ? `Đang đăng nhập Admin: ${s.email}`
      : `Đang đăng nhập User: ${s.email} (Chỉ đồng bộ bệnh nhân cá nhân)`;

  ["btnAuthStatus", "firebaseAuthBtn", "authBtn"].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.innerHTML = label;
      btn.title = title;
    }
  });

  const btnLogin = document.getElementById("btnAuthLogin");
  const badge = document.getElementById("authUserBadge");
  if (btnLogin && badge) {
    if (isLoggedIn) {
      btnLogin.style.display = "none";
      badge.style.display = "inline-flex";
      badge.textContent = label;
      badge.title = title;
    } else {
      btnLogin.style.display = "inline-flex";
      btnLogin.innerHTML = label;
      btnLogin.title = title;
      badge.style.display = "none";
    }
  } else if (btnLogin) {
    btnLogin.innerHTML = label;
    btnLogin.title = title;
  }

  const loggedInBox = document.getElementById("authLoggedInBox");
  const formsBox = document.getElementById("authLoginFormsBox");
  const loggedInInfo = document.getElementById("authLoggedInInfo");
  if (loggedInBox && formsBox) {
    loggedInBox.style.display = isLoggedIn ? "block" : "none";
    formsBox.style.display = isLoggedIn ? "none" : "block";
    if (isLoggedIn && loggedInInfo) {
      loggedInInfo.textContent = title;
    }
  }

  if (!isLoggedIn) {
    setSyncStatus(navigator.onLine ? "Chưa đăng nhập (Chế độ cục bộ)" : "Offline (Mất kết nối mạng)", "neutral");
  } else if (!navigator.onLine) {
    setSyncStatus("Offline (Mất kết nối mạng)", "neutral");
  }

  if (typeof updateSyncIndicator === "function") {
    updateSyncIndicator();
  }
}

function openAuthModal() {
  const modal = document.getElementById("firebaseAuthModal") || document.getElementById("authModal");
  if (modal) {
    updateAuthUI();
    modal.style.display = "flex";
    clearAuthError();
    if (!getAuthSession()?.idToken) {
      initGoogleSignInButton();
    }
  }
}

function syncAllPatientsToFirestore(silent = true) {
  return syncAllNow({ silent });
}

function closeAuthModal() {
  const modal = document.getElementById("firebaseAuthModal") || document.getElementById("authModal");
  if (modal) modal.style.display = "none";
}

const WARDS_LIST_KEY = "khamls_wards_list_v1";

function getSavedWardsList() {
  const defaults = ["khoa-noi-1", "khoa-noi-lao"];
  try {
    const saved = JSON.parse(localStorage.getItem(WARDS_LIST_KEY) || "[]");
    const merged = Array.from(new Set([...defaults, ...(Array.isArray(saved) ? saved : []), getActiveWardId()].filter(Boolean)));
    return merged;
  } catch (e) {
    return defaults;
  }
}

function addWardToSavedList(wardId) {
  const clean = String(wardId || "").trim();
  if (!clean) return;
  const list = getSavedWardsList();
  if (!list.includes(clean)) list.push(clean);
  localStorage.setItem(WARDS_LIST_KEY, JSON.stringify(list));
}

function renderWardSelectOptions() {
  const sel = document.getElementById("syncWardSelect");
  if (!sel) return;
  const current = getActiveWardId();
  const list = getSavedWardsList();
  sel.innerHTML = "";
  list.forEach(w => {
    const opt = document.createElement("option");
    opt.value = w;
    opt.textContent = w;
    if (w === current) opt.selected = true;
    sel.appendChild(opt);
  });
}

function onSelectWardChange(val) {
  const clean = String(val || "").trim();
  if (!clean) return;
  const wardInput = document.getElementById("syncWardIdInput") || document.getElementById("wardIdInput");
  if (wardInput) wardInput.value = clean;
}

function createAndSwitchWard() {
  const wardInput = document.getElementById("syncWardIdInput") || document.getElementById("wardIdInput");
  const raw = wardInput ? wardInput.value.trim() : "";
  if (!raw) {
    showToast("Vui lòng nhập mã khoa mới (ví dụ: khoa-noi-2).", "warn");
    return;
  }
  const clean = raw.toLowerCase().replace(/\s+/g, "-");
  addWardToSavedList(clean);
  localStorage.setItem(WARD_LOCAL_KEY, clean);
  if (wardInput) wardInput.value = clean;
  renderWardSelectOptions();
  showToast(`Đã chuyển sang khoa: ${clean}`);
  closeSyncModal();
  syncAllNow({ silent: false });
}


async function scanWardsOnCloud() {
  const idToken = await ensureValidIdToken();
  if (!idToken) {
    showToast("Vui lòng đăng nhập trước khi quét khoa trên Cloud.", "warn");
    return;
  }
  const list = getSavedWardsList();
  setSyncStatus("Đang quét dữ liệu các khoa trên Cloud...", "syncing");
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${FB_PROJECT_ID}/databases/(default)/documents`;
  const results = [];
  for (const w of list) {
    try {
      if (isCurrentUserAdmin()) {
        const res = await fetchWithTimeout(`${baseUrl}/wards/${encodeURIComponent(w)}/patients?pageSize=300`, {
          headers: { Authorization: `Bearer ${idToken}` }
        });
        if (res.ok) {
          const json = await res.json();
          const count = (json.documents || []).length;
          results.push(`${w}: ${count} HS`);
        } else {
          results.push(`${w}: Lỗi ${res.status}`);
        }
      } else {
        const pts = await pullPatientsFromCloud(w, idToken);
        results.push(`${w}: ${pts.length} HS`);
      }
    } catch (e) {
      results.push(`${w}: Lỗi`);
    }
  }
  setSyncStatus("Kết quả trên Cloud → " + results.join(" | "), "neutral");
}

function openSyncModal() {
  const modal = document.getElementById("syncModal") || document.getElementById("cloudSyncModal");
  if (modal) {
    addWardToSavedList(getActiveWardId());
    renderWardSelectOptions();
    const wardInput = document.getElementById("syncWardIdInput") || document.getElementById("wardIdInput");
    if (wardInput) wardInput.value = getActiveWardId();
    modal.style.display = "flex";
  } else {
    openAuthModal();
  }
}

function closeSyncModal() {
  const modal = document.getElementById("syncModal") || document.getElementById("cloudSyncModal");
  if (modal) modal.style.display = "none";
}

function saveSyncSettings() {
  const wardInput = document.getElementById("syncWardIdInput") || document.getElementById("wardIdInput");
  const sel = document.getElementById("syncWardSelect");
  const chosen = (wardInput && wardInput.value.trim()) || (sel && sel.value.trim()) || "";
  if (chosen) {
    addWardToSavedList(chosen);
    localStorage.setItem(WARD_LOCAL_KEY, chosen);
  }
  closeSyncModal();
  syncAllNow({ silent: false });
}

function exportBackupJson() {
  try {
    const patientsData = (typeof db !== "undefined" && Array.isArray(db.patients))
      ? db.patients
      : JSON.parse(localStorage.getItem(PATIENTS_LOCAL_KEY) || "[]");
    const metaData = (typeof rulePack !== "undefined" && rulePack)
      ? rulePack
      : JSON.parse(localStorage.getItem(META_LOCAL_KEY) || "{}");
    const backup = {
      exportedAt: new Date().toISOString(),
      wardId: getActiveWardId(),
      patients: patientsData,
      meta: metaData
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateStr = getLocalDateStr();
    a.href = url;
    a.download = `khamls-backup-${getActiveWardId()}-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (e) {
    alert("Lỗi xuất file sao lưu JSON: " + e.message);
  }
}

function importBackupJson(fileOrEvent) {
  const file = fileOrEvent?.target?.files?.[0] || fileOrEvent;
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      const importedPatients = Array.isArray(data.patients) ? data.patients : (Array.isArray(data) ? data : null);
      if (importedPatients) {
        localStorage.setItem(PATIENTS_LOCAL_KEY, JSON.stringify(importedPatients));
        if (typeof db !== "undefined" && db) {
          db.patients = importedPatients;
          if (typeof STORAGE_KEY !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
        }
      }
      if (data.meta && typeof data.meta === "object") {
        localStorage.setItem(META_LOCAL_KEY, JSON.stringify(data.meta));
        if (typeof rulePack !== "undefined" && rulePack) {
          Object.assign(rulePack, data.meta);
          if (typeof RULES_KEY !== "undefined") localStorage.setItem(RULES_KEY, JSON.stringify(rulePack));
        }
      }
      if (typeof renderWardList === "function") renderWardList();
      if (typeof renderPatientWorkspace === "function") renderPatientWorkspace();
      alert("Đã khôi phục dữ liệu từ file JSON thành công!");
    } catch (err) {
      alert("File JSON không hợp lệ: " + err.message);
    }
  };
  reader.readAsText(file);
}

function showAuthError(msg) {
  const box = document.getElementById("firebaseAuthError") || document.getElementById("authErrorBox");
  if (box) {
    box.textContent = msg;
    box.style.display = "block";
  }
}

function clearAuthError() {
  const box = document.getElementById("firebaseAuthError") || document.getElementById("authErrorBox");
  if (box) {
    box.textContent = "";
    box.style.display = "none";
  }
}

function setSyncStatus(text, state) {
  const el = document.getElementById("syncStatusText") || document.getElementById("cloudSyncStatus");
  if (!el) return;
  el.textContent = text;
  el.dataset.state = state || "neutral";
}

// ----------------------------------------------------------------------------
// 6. Cầu nối tương thích 100% với các hàm onclick trong index.html
// ----------------------------------------------------------------------------
window.loginWithGooglePopup = loginWithGooglePopup;
window.openFirebaseAuthModal = openAuthModal;
window.closeFirebaseAuthModal = closeAuthModal;
window.openAuthModal = openAuthModal;
window.closeAuthModal = closeAuthModal;
window.openSyncModal = openSyncModal;
window.closeSyncModal = closeSyncModal;
window.saveSyncSettings = saveSyncSettings;
window.scanWardsOnCloud = scanWardsOnCloud;
window.onSelectWardChange = onSelectWardChange;
window.createAndSwitchWard = createAndSwitchWard;
window.exportBackupJson = exportBackupJson;
window.importBackupJson = importBackupJson;
window.logoutFirebase = logoutFirebase;

async function hardResetAuthAndCache() {
  try {
    syncAllInFlight = false;
    syncAllQueued = false;
    localStorage.removeItem(SYNC_AUTH_STORAGE_KEY);
    if (window.firebase && typeof window.firebase.auth === "function") {
      await window.firebase.auth().signOut().catch(() => {});
    }
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.unregister()));
    }
  } catch (_) {}
  window.location.reload();
}
window.hardResetAuthAndCache = hardResetAuthAndCache;

window.syncNow = () => syncAllNow({ silent: false });
window.syncFirebaseNow = () => syncAllNow({ silent: false });
window.syncAllNow = syncAllNow;

window.submitFirebaseEmailLogin = function () {
  const email = document.getElementById("fbLoginEmail")?.value || document.getElementById("authEmailInput")?.value || "";
  const pass = document.getElementById("fbLoginPassword")?.value || document.getElementById("authPassInput")?.value || "";
  return loginWithEmailPassword(email, pass);
};

// Khởi chạy tự động khi mở app
window.getFirebaseAuthSession = getFirebaseAuthSession;
window.getFirestoreAuthHeaders = getFirestoreAuthHeaders;
window.syncAllPatientsToFirestore = syncAllPatientsToFirestore;
window.showToast = showToast;

window.addEventListener("DOMContentLoaded", () => {
  if (typeof renderWardList === "function") {
    renderWardList();
  }
  updateAuthUI();
  const form = document.getElementById("emailLoginForm") || document.getElementById("firebaseEmailLoginForm");
  if (form && !form.getAttribute("onsubmit")) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      window.submitFirebaseEmailLogin();
    });
  }

  if (getAuthSession()) {
    syncAllNow({ silent: true });
  }

  const pollMs = typeof RT_SYNC_POLL_MS !== "undefined" ? RT_SYNC_POLL_MS : 15000;
  setInterval(() => {
    if (!navigator.onLine || !getAuthSession()?.idToken) return;
    if (typeof isUserCurrentlyTypingInForm === "function" && isUserCurrentlyTypingInForm()) return;
    syncAllNow({ silent: true });
  }, pollMs);

  window.addEventListener("online", () => {
    if (getAuthSession()?.idToken) syncAllNow({ silent: true });
  });
});


// ----------------------------------------------------------------------------
// 7. Các hàm bổ trợ giao diện Bệnh án, Đi buồng, CLS & Sao chép (đã khôi phục)
// ----------------------------------------------------------------------------
function bindLongPressToElement(el, callback, durationMs = 450) {
  if (!el || typeof callback !== "function" || el.dataset.lpElemBound === "1") return;
  el.dataset.lpElemBound = "1";
  el.style.userSelect = "none";
  el.style.webkitUserSelect = "none";
  el.style.webkitTouchCallout = "none";
  let timer = null;
  let triggered = false;
  let touchHandled = false;
  let startX = 0;
  let startY = 0;

  const isInteractiveTarget = (t) => {
    if (!t || !t.closest) return false;
    return Boolean(t.closest("input, textarea, select, button, a"));
  };

  const cancel = () => {
    el.classList.remove("pressing");
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const startTimer = (x, y) => {
    triggered = false;
    startX = x;
    startY = y;
    cancel();
    el.classList.add("pressing");
    timer = setTimeout(() => {
      timer = null;
      triggered = true;
      el.classList.remove("pressing");
      if (navigator.vibrate) navigator.vibrate(25);
      callback(el);
    }, durationMs);
  };

  el.addEventListener("touchstart", (e) => {
    if (isInteractiveTarget(e.target)) return;
    touchHandled = true;
    const t = e.touches && e.touches[0];
    startTimer(t ? t.clientX : 0, t ? t.clientY : 0);
  }, { passive: true });

  el.addEventListener("touchmove", (e) => {
    if (!timer) return;
    const t = e.touches && e.touches[0];
    if (!t) return;
    if (Math.abs(t.clientX - startX) > 12 || Math.abs(t.clientY - startY) > 12) {
      cancel();
    }
  }, { passive: true });

  el.addEventListener("touchend", cancel);
  el.addEventListener("touchcancel", cancel);

  el.addEventListener("mousedown", (e) => {
    if (touchHandled) {
      touchHandled = false;
      return;
    }
    if (e.button !== 0 || isInteractiveTarget(e.target)) return;
    startTimer(e.clientX || 0, e.clientY || 0);
  });

  el.addEventListener("mousemove", (e) => {
    if (!timer) return;
    if (Math.abs((e.clientX || 0) - startX) > 12 || Math.abs((e.clientY || 0) - startY) > 12) {
      cancel();
    }
  });

  el.addEventListener("mouseup", cancel);
  el.addEventListener("mouseleave", cancel);
  el.addEventListener("contextmenu", (e) => {
    if (!isInteractiveTarget(e.target)) e.preventDefault();
  });
  el.addEventListener("click", (e) => {
    if (triggered) {
      e.stopPropagation();
      e.preventDefault();
      triggered = false;
    }
  }, true);
}

function renderRoundTodayLabsPreview(pt) {
  const box = document.getElementById("roundTodayLabsPreview");
  if (!box || !pt) return;
  const today = getLocalDateStr();
  const allLabs = Array.isArray(pt.labs) ? pt.labs : [];
  const todayLabs = allLabs.filter(l => String(l.date || "").slice(0, 10) === today);
  const showLabs = todayLabs.length ? todayLabs : allLabs.slice(0, 8);
  if (!showLabs.length) {
    box.innerHTML = `<div class="muted" style="font-size:12.5px;">Chưa có kết quả CLS nào.</div>`;
    return;
  }
  const title = todayLabs.length ? `CLS hôm nay (${today})` : "CLS gần nhất";
  box.innerHTML = `
    <div class="muted" style="font-size:12px; margin-bottom:4px;">${title}:</div>
    <div style="display:flex; flex-wrap:wrap; gap:5px;">
      ${showLabs.map(item => `
        <span class="lab-pill ${typeof isLabAbnormal === "function" && isLabAbnormal(item) ? "abnormal" : ""}" style="font-size:12px;">
          ${escapeHtml(item.name || item.code)}: <b>${escapeHtml(item.value)}</b> ${item.unit && item.unit !== "mô tả" ? escapeHtml(item.unit) : ""}
        </span>
      `).join("")}
    </div>
  `;
}

function openSymptomDetailAc(inpId, ctx) {
  if (typeof openFocusAc === "function") {
    openFocusAc(inpId, ctx || "round_sym_detail");
  }
}

function openRoundProblemActionModal(idx) {
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  if (!pt || !pt.problems || !pt.problems[idx]) return;
  const prb = pt.problems[idx];
  const modal = document.getElementById("modalContent");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Sửa / Xóa vấn đề lâm sàng</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <label>Tên vấn đề</label>
    <input type="text" id="editRndProbTitle" value="${escapeHtml(prb.title || "")}" />
    <div class="grid-2" style="margin-top:8px;">
      <div>
        <label>Trạng thái</label>
        <select id="editRndProbStatus">
          <option ${prb.status === "Đang xử trí" ? "selected" : ""}>Đang xử trí</option>
          <option ${prb.status === "Theo dõi sát" ? "selected" : ""}>Theo dõi sát</option>
          <option ${prb.status === "Ổn định" ? "selected" : ""}>Ổn định</option>
        </select>
      </div>
      <div>
        <label>Diễn tiến</label>
        <select id="editRndProbTrend">
          <option ${prb.trend === "Đỡ" ? "selected" : ""}>Đỡ</option>
          <option ${prb.trend === "Không đổi" ? "selected" : ""}>Không đổi</option>
          <option ${prb.trend === "Nặng hơn" ? "selected" : ""}>Nặng hơn</option>
        </select>
      </div>
    </div>
    <label style="margin-top:8px;">Mục tiêu điều trị</label>
    <input type="text" id="editRndProbTarget" value="${escapeHtml(prb.target || "")}" />
    <label style="margin-top:8px;">Ghi chú diễn tiến</label>
    <input type="text" id="editRndProbNote" value="${escapeHtml(prb.note || "")}" />
    <div style="display:flex; gap:8px; margin-top:14px;">
      <button type="button" class="btn-primary" style="flex:1;" onclick="saveEditedRoundProblem(${idx})">Lưu thay đổi</button>
      <button type="button" class="btn-danger" onclick="deleteEditedRoundProblem(${idx})">🗑 Xóa</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
  if (typeof enhanceAllInputsWithClearAndSuggest === "function") enhanceAllInputsWithClearAndSuggest(modal);
}

function saveEditedRoundProblem(idx) {
  const pt = getCurrentPatient();
  if (!pt || !pt.problems || !pt.problems[idx]) return;
  const title = (document.getElementById("editRndProbTitle")?.value || "").trim();
  const target = (document.getElementById("editRndProbTarget")?.value || "").trim();
  const note = (document.getElementById("editRndProbNote")?.value || "").trim();
  const status = document.getElementById("editRndProbStatus")?.value || pt.problems[idx].status;
  const trend = document.getElementById("editRndProbTrend")?.value || pt.problems[idx].trend;
  if (!title) return showToast("Tên vấn đề không được để trống", "warn");
  pushUndoSnapshot();
  pt.problems[idx].title = title;
  pt.problems[idx].status = status;
  pt.problems[idx].trend = trend;
  pt.problems[idx].target = target;
  pt.problems[idx].note = note;
  saveDb(pt.id);
  closeModal();
  renderRoundSection(pt);
  if (uiState.activeSection === "overview") renderOverviewSection(pt);
  showToast("Đã cập nhật vấn đề");
}

function deleteEditedRoundProblem(idx) {
  const pt = getCurrentPatient();
  if (!pt || !pt.problems || !pt.problems[idx]) return;
  askConfirm("Xóa vấn đề", `Xóa vấn đề "${pt.problems[idx].title}"?`, () => {
    pushUndoSnapshot();
    pt.problems.splice(idx, 1);
    saveDb(pt.id);
    closeModal();
    renderRoundSection(pt);
    if (uiState.activeSection === "overview") renderOverviewSection(pt);
    showToast("Đã xóa vấn đề");
  }, true);
}

function openRoundSymptomActionModal(type, idx) {
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  if (!pt) return;
  const rs = ensureRoundState(pt);
  const arr = type === "new" ? rs.newSymptoms : rs.admissionSymptoms;
  if (!arr || arr[idx] === undefined) return;
  const modal = document.getElementById("modalContent");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-header">
      <strong>Sửa / Xóa triệu chứng</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <label>Nội dung triệu chứng</label>
    <input type="text" id="editRndSymText" value="${escapeHtml(arr[idx] || "")}" />
    <div style="display:flex; gap:8px; margin-top:14px;">
      <button type="button" class="btn-primary" style="flex:1;" onclick="saveEditedRoundSymptom('${type}', ${idx})">Lưu</button>
      <button type="button" class="btn-danger" onclick="deleteEditedRoundSymptom('${type}', ${idx})">🗑 Xóa</button>
    </div>
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function saveEditedRoundSymptom(type, idx) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const rs = ensureRoundState(pt);
  const arr = type === "new" ? rs.newSymptoms : rs.admissionSymptoms;
  const val = (document.getElementById("editRndSymText")?.value || "").trim();
  if (!val) return showToast("Nội dung triệu chứng không được để trống", "warn");
  pushUndoSnapshot();
  arr[idx] = val;
  saveDb(pt.id);
  closeModal();
  renderRoundSection(pt);
  showToast("Đã cập nhật triệu chứng");
}

function deleteEditedRoundSymptom(type, idx) {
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
  closeModal();
  renderRoundSection(pt);
  if (typeof enhanceAllInputsWithClearAndSuggest === "function") enhanceAllInputsWithClearAndSuggest();
  showToast("Đã xóa triệu chứng");
}

function loadRoundIntoEntryForm(idx) {
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  if (!pt || !pt.rounds || !pt.rounds[idx]) return;
  const r = pt.rounds[idx];
  const rs = ensureRoundState(pt);
  uiState.editingRoundIdx = idx;
  uiState.roundFormOpen = true;
  rs.admissionSymptoms = [...(r.admissionSymptomsSnapshot || r.symptomsSnapshot || [])];
  rs.newSymptoms = [...(r.newSymptomsSnapshot || [])];
  rs.functional = { ...(r.functionalSnapshot || rs.functional || {}) };
  rs.organDetails = { ...(r.organNotesSnapshot || rs.organDetails || {}) };
  pt.handover_note = r.handover || "";
  if (Array.isArray(r.diagnosesSnapshot) && r.diagnosesSnapshot.length) {
    pt.current_diagnoses = JSON.parse(JSON.stringify(r.diagnosesSnapshot));
  }
  renderRoundSection(pt);
  if (typeof enhanceAllInputsWithClearAndSuggest === "function") enhanceAllInputsWithClearAndSuggest();
  window.scrollTo({ top: 0, behavior: "smooth" });
  showToast(`Đang sửa phiếu đi buồng (${typeof formatDateTimeDDMMYYYY === "function" ? formatDateTimeDDMMYYYY(r.timestamp) : r.timestamp})`);
}

function cancelEditingRoundMode() {
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  uiState.editingRoundIdx = null;
  uiState.roundFormOpen = false;
  const dEl = document.getElementById("roundEntryDateInput");
  const tEl = document.getElementById("roundEntryTimeInput");
  if (dEl) delete dEl.dataset.userEdited;
  if (tEl) delete tEl.dataset.userEdited;
  if (pt) renderRoundSection(pt);
  showToast("Đã hủy chế độ sửa phiếu");
}

function deleteCurrentlyEditingRound() {
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  const idx = uiState.editingRoundIdx;
  if (!pt || typeof idx !== "number" || !pt.rounds || !pt.rounds[idx]) return;
  const r = pt.rounds[idx];
  askConfirm("Xóa phiếu đi buồng", `Xóa vĩnh viễn phiếu đi buồng lúc ${typeof formatDateTimeDDMMYYYY === "function" ? formatDateTimeDDMMYYYY(r.timestamp) : r.timestamp}?`, () => {
    pushUndoSnapshot();
    pt.rounds.splice(idx, 1);
    uiState.editingRoundIdx = null;
    uiState.roundFormOpen = false;
    saveDb(pt.id);
    renderRoundSection(pt);
    if (uiState.activeSection === "overview") renderOverviewSection(pt);
    showToast("Đã xóa phiếu đi buồng");
  }, true);
}

function commitIntakeOrganQuickEntry(sysCode) {
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  if (!pt) return;
  const quickEl = document.getElementById(`organQuick_${sysCode}`);
  const noteTa = document.getElementById(`organNote_${sysCode}`);
  const val = (quickEl?.value || "").trim();
  if (val && noteTa) {
    const cur = noteTa.value.trim();
    noteTa.value = cur ? `${cur}. ${val}` : val;
    quickEl.value = "";
  }
  saveSingleIntakeOrganNote(sysCode);
  if (quickEl && typeof hideMobileKeyboard === "function") hideMobileKeyboard(quickEl);
}

function saveSingleIntakeOrganNote(sysCode) {
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  if (!pt) return;
  const noteTa = document.getElementById(`organNote_${sysCode}`);
  if (!noteTa) return;
  pt.organ_notes = pt.organ_notes || {};
  pt.organ_notes[sysCode] = noteTa.value.trim();
  saveDb(pt.id);
  const org = (rulePack.organSystems || []).find(o => o.system === sysCode);
  showToast(`Đã lưu khám ${org ? org.label : sysCode}`);
}

function saveSingleIntakeFunctionalField(el, inferredCtx) {
  if (typeof saveFunctionalBaseline === "function") saveFunctionalBaseline();
  if (el && typeof hideMobileKeyboard === "function") hideMobileKeyboard(el);
  showToast("Đã lưu sinh hoạt");
}

function handleOrganQuickSubmit(scope, sysCode) {
  if (scope === "intake") {
    commitIntakeOrganQuickEntry(sysCode);
  } else {
    const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
    if (!pt) return;
    const quickEl = document.getElementById(`rndOrganQuick_${sysCode}`);
    const noteTa = document.getElementById(`rndOrganNote_${sysCode}`);
    const val = (quickEl?.value || "").trim();
    if (val && noteTa) {
      const cur = noteTa.value.trim();
      noteTa.value = cur ? `${cur}. ${val}` : val;
      quickEl.value = "";
    }
    if (noteTa) {
      const rs = ensureRoundState(pt);
      rs.organDetails = rs.organDetails || {};
      rs.organDetails[sysCode] = noteTa.value.trim();
      saveDb(pt.id);
      const org = (rulePack.organSystems || []).find(o => o.system === sysCode);
      showToast(`Đã lưu khám ${org ? org.label : sysCode}`);
    }
    if (quickEl && typeof hideMobileKeyboard === "function") hideMobileKeyboard(quickEl);
  }
}

function handleOrganQuickKeydown(ev, scope, sysCode) {
  if ((ev.key === "Enter" || ev.keyCode === 13) && !ev.shiftKey) {
    ev.preventDefault();
    handleOrganQuickSubmit(scope, sysCode);
  }
}

function saveAllIntakeExamSilently(el, sugCtx) {
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  if (!pt) return;
  const ccEl = document.getElementById("txtCustomChiefComplaint");
  if (ccEl) {
    pt.custom_chief_complaint = ccEl.value.trim();
    if (pt.custom_chief_complaint && typeof addCustomSuggestionToRulePack === "function") {
      addCustomSuggestionToRulePack("cc", pt.custom_chief_complaint);
    }
  }
  const attrMap = [
    ["ccAttrLoc", "location", "attr_loc"],
    ["ccAttrRad", "radiation", "attr_rad"],
    ["ccAttrChar", "character", "attr_char"],
    ["ccAttrOnset", "onset", "attr_onset"],
    ["ccAttrDur", "duration", "attr_dur"],
    ["ccAttrAgg", "aggravatingRelieving", "attr_agg"],
    ["ccAttrAssoc", "associated", "attr_assoc"]
  ];
  if (document.getElementById("ccAttrLoc")) {
    pt.cc_7_attributes = pt.cc_7_attributes || {};
    attrMap.forEach(([id, key, ctx]) => {
      const inp = document.getElementById(id);
      if (inp) {
        const val = inp.value.trim();
        pt.cc_7_attributes[key] = val;
        if (val && typeof addCustomSuggestionToRulePack === "function") addCustomSuggestionToRulePack(ctx, val);
      }
    });
  }
  const hpiEl = document.getElementById("txtDetailedHpi");
  if (hpiEl) pt.detailed_hpi = hpiEl.value.trim();

  if (typeof ensureFunctionalFields === "function") {
    const fb = ensureFunctionalFields(pt);
    const funcMap = [
      ["funcAppetiteInput", "appetiteText", "func_appetite"],
      ["funcStoolInput", "stoolText", "func_stool"],
      ["funcUrineInput", "urineText", "func_urine"],
      ["funcSleepInput", "sleepText", "func_sleep"]
    ];
    funcMap.forEach(([id, key, ctx]) => {
      const inp = document.getElementById(id);
      if (inp) {
        const val = inp.value.trim();
        fb[key] = val;
        if (val && typeof addCustomSuggestionToRulePack === "function") addCustomSuggestionToRulePack(ctx, val);
      }
    });
  }

  const histEl = document.getElementById("txtOtherHistory");
  if (histEl) pt.other_history_text = histEl.value.trim();
  const priorEl = document.getElementById("txtPriorTreatments");
  if (priorEl) pt.prior_treatments_text = priorEl.value.trim();
  const quickPriorEl = document.getElementById("txtQuickPriorTxPick");
  if (quickPriorEl && quickPriorEl.value.trim()) {
    const qv = quickPriorEl.value.trim();
    pt.prior_treatments_text = pt.prior_treatments_text ? `${pt.prior_treatments_text}
${qv}` : qv;
    if (priorEl) priorEl.value = pt.prior_treatments_text;
    quickPriorEl.value = "";
  }

  pt.organ_notes = pt.organ_notes || {};
  (rulePack.organSystems || []).forEach(org => {
    const quick = document.getElementById(`organQuick_${org.system}`);
    const ta = document.getElementById(`organNote_${org.system}`);
    if (quick && quick.value.trim()) {
      const qv = quick.value.trim();
      if (ta) {
        ta.value = ta.value.trim() ? `${ta.value.trim()}. ${qv}` : qv;
      } else {
        pt.organ_notes[org.system] = pt.organ_notes[org.system] ? `${pt.organ_notes[org.system]}. ${qv}` : qv;
      }
      if (typeof addCustomSuggestionToRulePack === "function") addCustomSuggestionToRulePack(`organ_intake_${org.system}`, qv);
      quick.value = "";
    }
    if (ta) pt.organ_notes[org.system] = ta.value.trim();
  });

  if (el && sugCtx && el.value && el.value.trim() && typeof addCustomSuggestionToRulePack === "function") {
    addCustomSuggestionToRulePack(sugCtx, el.value.trim());
  }

  const pendingIntakeDx = (document.getElementById("intakeSingleDxInput")?.value || "").trim();
  if (pendingIntakeDx && typeof addIntakeSingleDiagnosis === "function") {
    addIntakeSingleDiagnosis();
    return;
  }

  saveDb(pt.id);
  if (el && typeof hideMobileKeyboard === "function") hideMobileKeyboard(el);
}

function saveRoundInlineFieldOnEnter(el, sugCtx, silent = false) {
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  if (!pt) return;
  const rs = ensureRoundState(pt);

  // Lưu các ô đánh giá chi tiết triệu chứng đang mở inline
  const syncSymInline = (arr, type) => {
    if (!Array.isArray(arr)) return;
    arr.forEach((raw, idx) => {
      const detEl = document.getElementById(`rndSymInlineDetail_${type}_${idx}`);
      if (!detEl) return;
      const str = String(raw || "").trim();
      const ci = str.indexOf(":");
      const baseName = (ci > 0 ? str.slice(0, ci) : str).trim();
      const detVal = detEl.value.trim();
      arr[idx] = detVal ? `${baseName}: ${detVal}` : baseName;
      if (detVal && typeof addCustomSuggestionToRulePack === "function") {
        addCustomSuggestionToRulePack("round_sym_detail", detVal);
      }
    });
  };
  syncSymInline(rs.admissionSymptoms, "admission");
  syncSymInline(rs.newSymptoms, "new");

  // Nếu đang chuyển tab mà người dùng mới gõ tên/chi tiết triệu chứng chưa bấm Thêm -> tự động thêm
  if (silent) {
    [["admission", "rndAdmSymInput", "rndAdmSymDetailInput"], ["new", "rndNewSymInput", "rndNewSymDetailInput"]].forEach(([tp, nId, dId]) => {
      const nEl = document.getElementById(nId);
      const dEl = document.getElementById(dId);
      const nVal = (nEl?.value || "").trim();
      const dVal = (dEl?.value || "").trim();
      if (nVal || dVal) {
        const combined = nVal && dVal ? `${nVal}: ${dVal}` : (nVal || dVal);
        const targetArr = tp === "new" ? rs.newSymptoms : rs.admissionSymptoms;
        if (!targetArr.includes(combined)) targetArr.push(combined);
        if (nVal && typeof addCustomSuggestionToRulePack === "function") addCustomSuggestionToRulePack("rnd_symptom", nVal);
        if (nEl) nEl.value = "";
        if (dEl) dEl.value = "";
      }
    });
  }

  if (document.getElementById("rndFuncAppetite")) {
    rs.functional = {
      appetiteText: document.getElementById("rndFuncAppetite")?.value.trim() || "",
      stoolText: document.getElementById("rndFuncStool")?.value.trim() || "",
      urineText: document.getElementById("rndFuncUrine")?.value.trim() || "",
      sleepText: document.getElementById("rndFuncSleep")?.value.trim() || ""
    };
    rs.functionalEditedInRound = true;
    if (typeof addCustomSuggestionToRulePack === "function") {
      if (rs.functional.appetiteText) addCustomSuggestionToRulePack("func_appetite", rs.functional.appetiteText);
      if (rs.functional.stoolText) addCustomSuggestionToRulePack("func_stool", rs.functional.stoolText);
      if (rs.functional.urineText) addCustomSuggestionToRulePack("func_urine", rs.functional.urineText);
      if (rs.functional.sleepText) addCustomSuggestionToRulePack("func_sleep", rs.functional.sleepText);
    }
  }

  rs.organDetails = rs.organDetails || {};
  (rulePack.organSystems || []).forEach(org => {
    const quick = document.getElementById(`rndOrganQuick_${org.system}`);
    const ta = document.getElementById(`rndOrganNote_${org.system}`);
    if (quick && quick.value.trim()) {
      const qv = quick.value.trim();
      if (ta) {
        ta.value = ta.value.trim() ? `${ta.value.trim()}. ${qv}` : qv;
      } else {
        rs.organDetails[org.system] = rs.organDetails[org.system] ? `${rs.organDetails[org.system]}. ${qv}` : qv;
      }
      if (typeof addCustomSuggestionToRulePack === "function") addCustomSuggestionToRulePack(`organ_round_${org.system}`, qv);
      quick.value = "";
    }
    if (ta) rs.organDetails[org.system] = ta.value.trim();
  });
  rs.organEditedInRound = true;

  (pt.problems || []).forEach((prb, idx) => {
    const trEl = document.getElementById(`rndTrend_${idx}`);
    const ntEl = document.getElementById(`rndNote_${idx}`);
    if (trEl) prb.trend = trEl.value;
    if (ntEl) prb.note = ntEl.value.trim();
  });

  if (document.getElementById("rndPuLocation")) {
    pt.pressure_ulcer = pt.pressure_ulcer || {};
    pt.pressure_ulcer.location = document.getElementById("rndPuLocation").value.trim();
    pt.pressure_ulcer.stage = document.getElementById("rndPuStage")?.value || pt.pressure_ulcer.stage || "";
    pt.pressure_ulcer.size = document.getElementById("rndPuSize")?.value.trim() || "";
    pt.pressure_ulcer.care = document.getElementById("rndPuCare")?.value.trim() || "";
  }

  const handoverEl = document.getElementById("rndHandoverInput");
  if (handoverEl) pt.handover_note = handoverEl.value.trim();

  if (el && sugCtx && el.value && el.value.trim() && typeof addCustomSuggestionToRulePack === "function") {
    addCustomSuggestionToRulePack(sugCtx, el.value.trim());
  }

  if (silent) {
    const pendingRndDx = (document.getElementById("roundSingleDxInput")?.value || "").trim();
    if (pendingRndDx && typeof addRoundSingleDiagnosis === "function") {
      addRoundSingleDiagnosis();
      return;
    }
  }

  saveDb(pt.id);
  if (el && typeof hideMobileKeyboard === "function") hideMobileKeyboard(el);
  if (!silent) showToast("Đã lưu thông tin đi buồng");
}

function copyTextToClipboard(text, successMsg = "Đã sao chép vào khay nhớ tạm") {
  const str = String(text || "");
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(str).then(() => showToast(successMsg)).catch(() => {
      fallbackCopyText(str, successMsg);
    });
  } else {
    fallbackCopyText(str, successMsg);
  }
}

function fallbackCopyText(str, successMsg) {
  const ta = document.createElement("textarea");
  ta.value = str;
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
    showToast(successMsg);
  } catch (_) {
    showToast("Không thể sao chép tự động", "warn");
  }
  ta.remove();
}

function downloadCurrentRulePack() {
  try {
    const data = typeof rulePack !== "undefined" ? rulePack : JSON.parse(localStorage.getItem("wardmate_rules_v3") || "{}");
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `khamls_du_lieu_nen_${getLocalDateStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    showToast("Lỗi tải dữ liệu nền: " + e.message, "error");
  }
}

function exportSinglePatientJson() {
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  if (!pt) return;
  const blob = new Blob([JSON.stringify(pt, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `benh_an_${(pt.code || pt.id || "bn").replace(/[^a-zA-Z0-9_-]/g, "_")}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function openRuleImportModal() {
  const modal = document.getElementById("modalContent");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-header">
      <strong>⬆ Nạp dữ liệu JSON (Bệnh án hoặc Dữ liệu nền)</strong>
      <button class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    <p class="muted" style="font-size:13px;">Chọn file JSON đã sao lưu (bệnh án hoặc kho gợi ý) để nạp vào máy:</p>
    <input type="file" accept=".json,application/json" onchange="handleGeneralJsonImport(event)" />
  `;
  document.getElementById("modalBackdrop").classList.add("open");
}

function handleGeneralJsonImport(ev) {
  const file = ev.target.files && ev.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || "{}"));
      if (parsed && Array.isArray(parsed.patients)) {
        importBackupJson({ target: { files: [file] } });
        closeModal();
        return;
      }
      if (parsed && parsed.id && (parsed.display_name || parsed.name)) {
        pushUndoSnapshot();
        const idx = db.patients.findIndex(p => p.id === parsed.id);
        if (idx >= 0) db.patients[idx] = parsed;
        else db.patients.unshift(parsed);
        saveDb(parsed.id);
        renderWardList();
        renderPatientWorkspace();
        closeModal();
        showToast("Đã nạp hồ sơ bệnh nhân");
        return;
      }
      if (parsed && (parsed.diagnosisRules || parsed.organSystems || parsed.drugSuggestions)) {
        if (typeof rulePack !== "undefined") {
          Object.assign(rulePack, parsed);
          saveDb(null, { syncSharedMeta: true });
          closeModal();
          showToast("Đã nạp dữ liệu nền gợi ý");
          return;
        }
      }
      showToast("Định dạng JSON không hợp lệ", "warn");
    } catch (e) {
      showToast("Lỗi đọc file JSON: " + e.message, "error");
    }
  };
  reader.readAsText(file);
}

function openAddCustomLabModal() {
  if (typeof openAddCustomLabCatalogModal === "function") {
    openAddCustomLabCatalogModal();
  }
}


// ----------------------------------------------------------------------------
// 8. Hiển thị tab CLS hiện đại: nút nhóm, bảng Công thức máu 3 dòng & dòng kết quả gọn
// ----------------------------------------------------------------------------
const CBC_WBC_CODES = ["WBC", "NEU", "NEU_PCT", "NEU_ABS", "NEUPCT", "NEU#", "NEU%", "LYM", "LYM_PCT", "LYM_ABS", "LYMPCT", "LYM#", "LYM%", "MONO", "MONO_PCT", "MONO_ABS", "EOS", "EOS_PCT", "EOS_ABS", "BASO", "BASO_PCT", "BASO_ABS", "IG", "IG_PCT", "NRBC", "NRBC_PCT", "NRBC_ABS"];
const CBC_RBC_CODES = ["RBC", "HGB", "HB", "HCT", "MCV", "MCH", "MCHC", "RDW", "RDW_CV", "RDW_SD"];
const CBC_PLT_CODES = ["PLT", "MPV", "PDW", "PCT_PLT"];
const CBC_CODES_ORDER = [...CBC_WBC_CODES, ...CBC_RBC_CODES, ...CBC_PLT_CODES];

function isCbcLabItem(item, meta) {
  const code = String(item?.code || "").toUpperCase();
  const name = String(item?.name || "").toLowerCase();
  const grp = String(item?.group || meta?.group || "").toLowerCase();
  if (
    name.includes("niệu") || name.includes("nước tiểu") || grp.includes("nước tiểu") || code.startsWith("URINE_") ||
    grp.includes("dịch") || name.includes("dịch màng") || name.includes("dịch báng") || name.includes("dịch não tủy") || name.includes("dịch khớp") ||
    name.includes("ascit") || name.includes("pleural") || name.includes("csf") ||
    /^(ASC_|DMB_|DMP_|DNT_|CSF_|PLEUR_|DICH_)/.test(code)
  ) return false;
  if (grp.includes("huyết học") || grp.includes("công thức máu") || grp === "ctm") return true;
  if (CBC_CODES_ORDER.includes(code)) return true;
  return /^(wbc|neu|lym|mono|eos|baso|ig|nrbc|rbc|hgb|hct|mcv|mch|mchc|rdw|plt|mpv|pdw)\b/i.test(code) ||
    name.includes("bạch cầu") || name.includes("hemoglobin") || name.includes("hematocrit") || name.includes("tiểu cầu") || name.includes("hồng cầu");
}

function getNormalizedLabGroup(item) {
  const meta = (typeof rulePack !== "undefined" && rulePack.labCatalog)
    ? rulePack.labCatalog.find(c => c.code === item.code)
    : null;
  const rawGrp = String(item.group || (meta && meta.group) || "").trim();
  const grpLow = rawGrp.toLowerCase();
  const nameLow = String(item.name || "").toLowerCase();
  const codeUp = String(item.code || "").toUpperCase();
  const isImagingOrUs = grpLow.includes("siêu âm") || grpLow.includes("hình ảnh") ||
    nameLow.includes("siêu âm") || nameLow.includes("x-quang") || nameLow.includes("ct ") || nameLow.includes("mri ") || nameLow.includes("nội soi") ||
    codeUp.startsWith("US_") || codeUp === "ECHO";
  const isFluidOrUrine = !isImagingOrUs && (
    grpLow.includes("dịch") || grpLow.includes("nước tiểu") ||
    nameLow.includes("dịch màng") || nameLow.includes("dịch báng") || nameLow.includes("dịch não tủy") || nameLow.includes("nước tiểu") || nameLow.includes("niệu") ||
    /^(ASC_|DMB_|DMP_|DNT_|CSF_|PLEUR_|DICH_|URINE_)/.test(codeUp)
  );

  if (!isFluidOrUrine && isCbcLabItem(item, meta)) return "Công thức máu";

  if (typeof normalizeLabGroupName === "function") {
    return normalizeLabGroupName(rawGrp, item.code, item.name);
  }
  const grpLower = rawGrp.toLowerCase();
  const name = String(item.name || "").toLowerCase();
  const code = String(item.code || "").toUpperCase();

  if (grpLower === "huyết học" || grpLower === "công thức máu") {
    return "Công thức máu";
  }
  if (name.includes("niệu") || grpLower.includes("nước tiểu") || code.startsWith("URINE_")) {
    return "Nước tiểu";
  }
  if (
    grpLower.includes("gan") || grpLower.includes("mật") || grpLower.includes("tụy") || grpLower.includes("tiêu hóa") ||
    ["AST", "ALT", "GGT", "BIL_T", "BIL_D", "BIL_I", "TBIL", "DBIL", "IBIL", "ALB", "NH3", "ALP", "TP_PROT", "TP", "AMYLASE", "LIPASE"].includes(code) ||
    name.includes("bilirubin") || name.includes("albumin") || name.includes("amoniac") || name.includes("amylase") || name.includes("lipase") || name.includes("protein toàn phần")
  ) {
    return "Gan - Mật - Tụy";
  }
  if (
    grpLower.includes("hồi sức") || grpLower.includes("khí máu") ||
    ["PH", "PCO2", "PO2", "HCO3", "LACTATE", "BE", "SO2"].includes(code)
  ) {
    return "Khí máu - Hồi sức";
  }
  if (grpLower.includes("siêu âm") || name.includes("siêu âm") || code.startsWith("US_") || code === "ECHO") {
    return "Siêu âm";
  }
  if (
    grpLower.includes("hình ảnh") || grpLower.includes("thăm dò") || grpLower.includes("cđha") ||
    ["ECG", "CXR", "CT_CHEST", "CT_ABD", "CT_BRAIN", "ENDO_GI"].includes(code) ||
    name.includes("x-quang") || name.includes("điện tâm đồ") || name.includes("ct ") || name.includes("nội soi")
  ) {
    return "Chẩn đoán hình ảnh & TDCN";
  }
  if (grpLower.includes("tim mạch") || ["TROP_I", "TROP_T", "BNP", "PRO_BNP", "CK_MB"].includes(code)) {
    return "Tim mạch";
  }
  if (
    grpLower === "chuyển hóa" || grpLower.includes("tụy") || grpLower.includes("tiêu hóa") ||
    grpLower.includes("sinh hóa") || grpLower.includes("điện giải")
  ) {
    return "Sinh hóa - Điện giải";
  }
  if (rawGrp) return rawGrp;
  return "CLS khác";
}

function toggleLabGroupPanel(groupKey) {
  if (typeof uiState === "undefined") return;
  uiState.expandedLabGroups = uiState.expandedLabGroups || new Set();
  if (uiState.expandedLabGroups.has(groupKey)) {
    uiState.expandedLabGroups.delete(groupKey);
  } else {
    uiState.expandedLabGroups.add(groupKey);
  }
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  const dateVal = document.getElementById("labDateFilterSelect")?.value || "all";
  if (pt) renderLabsByDateList(pt, dateVal);
}

function setAllLabGroupsExpanded(expandAll, groupKeysJson) {
  if (typeof uiState === "undefined") return;
  uiState.expandedLabGroups = uiState.expandedLabGroups || new Set();
  if (expandAll) {
    try {
      JSON.parse(groupKeysJson || "[]").forEach(k => uiState.expandedLabGroups.add(k));
    } catch (_) {}
  } else {
    uiState.expandedLabGroups.clear();
  }
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  const dateVal = document.getElementById("labDateFilterSelect")?.value || "all";
  if (pt) renderLabsByDateList(pt, dateVal);
}

function formatLabRefText(low, high, rawRef) {
  if (rawRef && String(rawRef).trim()) return String(rawRef).trim();
  const hasLow = low !== undefined && low !== null && low !== "" && !isNaN(Number(low));
  const hasHigh = high !== undefined && high !== null && high !== "" && !isNaN(Number(high));
  if (hasLow && hasHigh) {
    const l = Number(low);
    const h = Number(high);
    if (h >= 9000) return `> ${l}`;
    if (l === 0) return `< ${h}`;
    return `${l}–${h}`;
  }
  if (hasHigh) return `< ${Number(high)}`;
  if (hasLow) return `> ${Number(low)}`;
  return "";
}

function getLabDirectionTag(item) {
  const code = String((item && item.code) || "").toUpperCase();
  const meta = (typeof rulePack !== "undefined" && rulePack.labCatalog)
    ? rulePack.labCatalog.find(c => c.code === item.code)
    : null;
  const extra = (typeof getEffectiveExtraRange === "function")
    ? getEffectiveExtraRange(code, item)
    : (typeof EXTRA_LAB_RANGES !== "undefined" ? EXTRA_LAB_RANGES[code] : null);

  const low = (item && item.low !== undefined && item.low !== null && item.low !== "") ? Number(item.low)
    : (meta && meta.low !== undefined ? meta.low : (extra ? extra[0] : undefined));
  const high = (item && item.high !== undefined && item.high !== null && item.high !== "") ? Number(item.high)
    : (meta && meta.high !== undefined ? meta.high : (extra ? extra[1] : undefined));

  const abn = typeof isLabAbnormal === "function" && isLabAbnormal(item);
  let dir = "";
  const flag = String((item && item.flag) || "").trim().toUpperCase();
  if (flag === "H" || flag === "HH") dir = "↑";
  else if (flag === "L" || flag === "LL") dir = "↓";
  if (!dir && abn) {
    const num = parseFloat(String((item && item.value) || "").replace(",", "."));
    if (!isNaN(num)) {
      if (high !== undefined && !isNaN(high) && num > high) dir = "↑";
      else if (low !== undefined && !isNaN(low) && num < low) dir = "↓";
    }
  }
  const refTxt = formatLabRefText(low, high, item && item.ref);
  return { abn, dir: dir || (abn ? "!" : ""), refTxt };
}

function renderCbcLineageGrid(title, items) {
  if (!items.length) return "";
  return `
    <div class="cbc-lineage-label">${title}</div>
    <div class="cbc-grid">
      ${items.map(item => {
        const { abn, dir, refTxt } = getLabDirectionTag(item);
        const unitTxt = item.unit && item.unit !== "mô tả" ? ` <span class="cbc-cell-unit">${escapeHtml(item.unit)}</span>` : "";
        return `
          <div class="cbc-cell ${abn ? "abnormal" : ""}"
            data-lab-id="${escapeHtml(item.id || "")}"
            data-longpress-key="${escapeHtml(item.code || "")}"
            ondblclick="event.stopPropagation(); openEditLabModal('${escapeHtml(item.id || "")}')"
            title="Chạm/giữ xem biểu đồ • Chạm đúp sửa/xóa">
            <div class="cbc-cell-name">
              <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(item.name)}</span>
              ${abn ? `<span style="color:var(--danger); font-weight:800;">${dir}</span>` : ""}
            </div>
            <div class="cbc-cell-val">${escapeHtml(item.value)}${unitTxt}</div>
            ${refTxt ? `<div class="cbc-cell-ref">BT: ${escapeHtml(refTxt)}</div>` : ""}
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function renderLabGroupItemsHtml(dayItems) {
  const shortItems = [];
  const descItems = [];
  dayItems.forEach(item => {
    const isLong = String(item.value || "").length > 36 || item.unit === "mô tả";
    if (isLong) descItems.push(item);
    else shortItems.push(item);
  });

  let html = "";
  if (shortItems.length) {
    html += `<div class="lab-clean-list">` + shortItems.map(item => {
      const { abn, dir, refTxt } = getLabDirectionTag(item);
      const unitTxt = item.unit && item.unit !== "mô tả" ? ` ${escapeHtml(item.unit)}` : "";
      return `
        <div class="lab-clean-row ${abn ? "abnormal" : ""}"
          data-lab-id="${escapeHtml(item.id || "")}"
          data-longpress-key="${escapeHtml(item.code || "")}"
          ondblclick="event.stopPropagation(); openEditLabModal('${escapeHtml(item.id || "")}')"
          title="Chạm/giữ xem biểu đồ • Chạm đúp sửa/xóa">
          <span class="lab-clean-name">${escapeHtml(item.name)}</span>
          ${refTxt ? `<span class="lab-clean-ref">BT: ${refTxt}</span>` : ""}
          <span class="lab-clean-val">
            ${escapeHtml(item.value)}<span style="font-weight:500; font-size:12px; color:var(--muted);">${unitTxt}</span>
            ${abn ? `<span class="badge badge-danger" style="font-size:10px; padding:1px 5px; margin-left:4px;">${dir}</span>` : ""}
          </span>
        </div>
      `;
    }).join("") + `</div>`;
  }

  if (descItems.length) {
    html += descItems.map(item => {
      const { abn } = getLabDirectionTag(item);
      return `
        <div class="lab-desc-box ${abn ? "abnormal" : ""}"
          data-lab-id="${escapeHtml(item.id || "")}"
          data-longpress-key="${escapeHtml(item.code || "")}"
          ondblclick="event.stopPropagation(); openEditLabModal('${escapeHtml(item.id || "")}')"
          title="Chạm đúp sửa/xóa">
          <div style="font-weight:700; color:#0b2545; margin-bottom:3px;">${escapeHtml(item.name)}</div>
          <div>${escapeHtml(item.value)}</div>
        </div>
      `;
    }).join("");
  }
  return html;
}


const URINE_PRIMARY_ORDER = ["URINE_GLU", "URINE_KET", "URINE_PRO", "URINE_BLD", "URINE_NIT", "URINE_LEU"];

function getUrinePrimarySlotIndex(item) {
  const code = String(item?.code || "").toUpperCase();
  const canon = (typeof canonicalizeLabCode === "function") ? canonicalizeLabCode(code) : code;
  const idx = URINE_PRIMARY_ORDER.indexOf(canon);
  if (idx !== -1) return idx;
  const name = String(item?.name || "").toLowerCase();
  if (name.includes("glucose") || name.includes("đường")) return 0;
  if (name.includes("ceton") || name.includes("keton")) return 1;
  if ((name.includes("protein") || name.includes("đạm")) && !name.includes("creatinin") && !name.includes("uacr")) return 2;
  if (name.includes("hồng cầu") || name.includes("bld") || name.includes("blood") || name.includes("ery")) return 3;
  if (name.includes("nitrit")) return 4;
  if (name.includes("bạch cầu") || name.includes("leu")) return 5;
  return -1;
}

function toggleUrineDateExpand(dk) {
  if (typeof uiState === "undefined") return;
  uiState.expandedUrineDates = uiState.expandedUrineDates || new Set();
  if (uiState.expandedUrineDates.has(dk)) uiState.expandedUrineDates.delete(dk);
  else uiState.expandedUrineDates.add(dk);
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  const dateVal = document.getElementById("labDateFilterSelect")?.value || "all";
  if (pt) renderLabsByDateList(pt, dateVal);
}

function renderLabsByDateList(pt, selectedDate = "all") {
  const container = document.getElementById("labsByDateContainer");
  if (!container || !pt) return;

  const allLabs = Array.isArray(pt.lab_results) ? pt.lab_results : [];
  if (!allLabs.length) {
    container.innerHTML = `<div class="muted">Chưa có kết quả cận lâm sàng nào. Bấm <b>+ Thêm kết quả CLS</b> hoặc <b>⬆ Nạp JSON CLS</b> để nhập.</div>`;
    return;
  }

  const q = (typeof uiState !== "undefined" && uiState.labSearchQuery ? uiState.labSearchQuery : "").trim().toLowerCase();
  const filtered = allLabs.filter(item => {
    if (selectedDate && selectedDate !== "all" && item.date !== selectedDate) return false;
    if (!q) return true;
    const grp = getNormalizedLabGroup(item).toLowerCase();
    const abn = typeof isLabAbnormal === "function" && isLabAbnormal(item);
    if (q === "bất thường" || q === "bat thuong") return abn;
    return String(item.name || "").toLowerCase().includes(q) ||
      String(item.code || "").toLowerCase().includes(q) ||
      String(item.value || "").toLowerCase().includes(q) ||
      grp.includes(q);
  });

  if (!filtered.length) {
    container.innerHTML = `<div class="muted">Không tìm thấy kết quả CLS phù hợp bộ lọc hiện tại.</div>`;
    return;
  }

  const groupMap = new Map();
  filtered.forEach(item => {
    const grp = getNormalizedLabGroup(item);
    if (!groupMap.has(grp)) groupMap.set(grp, []);
    groupMap.get(grp).push(item);
  });

  const preferredOrder = [
    "Công thức máu",
    "Gan - Mật - Tụy",
    "Chức năng thận",
    "Sinh hóa - Điện giải",
    "Viêm - Nhiễm trùng",
    "Tim mạch",
    "Đông máu",
    "Khí máu - Hồi sức",
    "Nước tiểu",
    "Siêu âm",
    "Chẩn đoán hình ảnh & TDCN"
  ];
  const groupKeys = Array.from(groupMap.keys()).sort((a, b) => {
    const ia = preferredOrder.indexOf(a);
    const ib = preferredOrder.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b, "vi");
  });

  uiState.expandedLabGroups = uiState.expandedLabGroups || new Set();
  const isSearching = Boolean(q);

  const buttonsHtml = `
    <div class="lab-group-bar">
      ${groupKeys.map(grp => {
        const items = groupMap.get(grp);
        const abnCount = items.filter(it => typeof isLabAbnormal === "function" && isLabAbnormal(it)).length;
        const isOpen = isSearching || uiState.expandedLabGroups.has(grp);
        return `
          <button type="button"
            class="lab-group-btn ${isOpen ? "active" : ""}"
            onclick="toggleLabGroupPanel('${escapeHtml(grp).replace(/'/g, "\'")}')">
            <span class="lab-group-title">${escapeHtml(grp)}</span>
            <span class="lab-group-meta">
              <span class="lab-group-cnt">${items.length}</span>
              ${abnCount > 0 ? `<span class="lab-group-abn">${abnCount}!</span>` : ""}
            </span>
          </button>
        `;
      }).join("")}
    </div>
    ${groupKeys.length > 1 ? `
      <div style="display:flex; justify-content:flex-end; gap:6px; margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid #e2e8f0;">
        <button type="button" class="btn-xs" onclick="setAllLabGroupsExpanded(true, '${escapeHtml(JSON.stringify(groupKeys)).replace(/'/g, "\'")}')">Mở tất cả</button>
        <button type="button" class="btn-xs" onclick="setAllLabGroupsExpanded(false, '[]')">Thu gọn</button>
      </div>
    ` : ""}
  `;

  const panelsHtml = groupKeys.map(grp => {
    const isOpen = isSearching || uiState.expandedLabGroups.has(grp);
    if (!isOpen) return "";

    const items = groupMap.get(grp);
    const byDate = new Map();
    items.forEach(it => {
      const dk = `${it.date || "Không rõ ngày"}${it.time ? " " + it.time : ""}`;
      if (!byDate.has(dk)) byDate.set(dk, []);
      byDate.get(dk).push(it);
    });
    const sortedDateKeys = Array.from(byDate.keys()).sort((a, b) => b.localeCompare(a));

    uiState.expandedCbcDates = uiState.expandedCbcDates || new Set();
    const formatDkDisplay = (dkStr) => {
      const parts = String(dkStr || "").split(" ");
      const dFormatted = (typeof formatDateDDMM === "function" && /^\d{4}-\d{2}-\d{2}$/.test(parts[0]))
        ? formatDateDDMM(parts[0], true)
        : parts[0];
      return parts[1] ? `${dFormatted} ${parts[1]}` : dFormatted;
    };

    const bodyHtml = sortedDateKeys.map(dk => {
      const dayItems = byDate.get(dk);
      const dkLabel = formatDkDisplay(dk);
      if (grp === "Công thức máu") {
        const sortByOrder = (arr) => [...arr].sort((a, b) => {
          const ia = CBC_CODES_ORDER.indexOf(String(a.code || "").toUpperCase());
          const ib = CBC_CODES_ORDER.indexOf(String(b.code || "").toUpperCase());
          if (ia !== -1 && ib !== -1) return ia - ib;
          if (ia !== -1) return -1;
          if (ib !== -1) return 1;
          return String(a.name || "").localeCompare(String(b.name || ""), "vi");
        });
        const sortedAll = sortByOrder(dayItems);
        const primaryCodes = new Set(["WBC", "HGB", "PLT"]);
        const primaryList = sortedAll.filter(it => primaryCodes.has(String(it.code || "").toUpperCase()));
        const subList = sortedAll.filter(it => !primaryCodes.has(String(it.code || "").toUpperCase()));
        const subAbnCount = subList.filter(it => typeof isLabAbnormal === "function" && isLabAbnormal(it)).length;
        const isCbcExpanded = isSearching || uiState.expandedCbcDates.has(dk) || primaryList.length === 0;

        const wbcList = [];
        const rbcList = [];
        const pltList = [];
        const otherCbc = [];
        if (isCbcExpanded) {
          sortedAll.forEach(it => {
            const c = String(it.code || "").toUpperCase();
            const n = String(it.name || "").toLowerCase();
            if (CBC_WBC_CODES.includes(c) || /bạch cầu|neu|lym|mono|eos|baso|nrbc/i.test(n)) wbcList.push(it);
            else if (CBC_RBC_CODES.includes(c) || /hồng cầu|hemoglobin|hematocrit|mcv|mch|rdw/i.test(n)) rbcList.push(it);
            else if (CBC_PLT_CODES.includes(c) || /tiểu cầu|mpv|pdw/i.test(n)) pltList.push(it);
            else otherCbc.push(it);
          });
        }
        return `
          <div class="cbc-date-block">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
              <strong style="font-size:13px; color:#0b2545;">🩸 Công thức máu — ${escapeHtml(dkLabel)}</strong>
              <div style="display:flex; align-items:center; gap:6px;">
                ${subList.length > 0 ? `
                  <button type="button" class="btn-xs" data-cbc-dk="${escapeHtml(dk)}" onclick="toggleCbcDateExpand(this.dataset.cbcDk)">
                    ${isCbcExpanded ? "Thu gọn" : `Mở rộng (+${subList.length} chỉ số phụ${subAbnCount ? ` • ${subAbnCount} !` : ""})`}
                  </button>
                ` : `<span class="muted" style="font-size:12px;">${dayItems.length} chỉ số</span>`}
              </div>
            </div>
            ${isCbcExpanded ? `
              ${renderCbcLineageGrid("Bạch cầu & Công thức bạch cầu", wbcList)}
              ${renderCbcLineageGrid("Hồng cầu & Hemoglobin", rbcList)}
              ${renderCbcLineageGrid("Tiểu cầu", pltList)}
              ${renderCbcLineageGrid("Chỉ số khác", otherCbc)}
            ` : `
              ${renderCbcLineageGrid("Chỉ số chính (BC • Hb • TC)", primaryList)}
            `}
          </div>
        `;
      }
      if (grp === "Nước tiểu") {
        uiState.expandedUrineDates = uiState.expandedUrineDates || new Set();
        const primaryUrine = [];
        const subUrine = [];
        dayItems.forEach(it => {
          const slotIdx = getUrinePrimarySlotIndex(it);
          if (slotIdx !== -1) primaryUrine.push({ it, slotIdx });
          else subUrine.push(it);
        });
        primaryUrine.sort((a, b) => a.slotIdx - b.slotIdx);
        const primaryList = primaryUrine.map(x => x.it);
        const subAbnCount = subUrine.filter(it => typeof isLabAbnormal === "function" && isLabAbnormal(it)).length;
        const isUrineExpanded = isSearching || uiState.expandedUrineDates.has(dk) || primaryList.length === 0;
        const displayList = isUrineExpanded ? [...primaryList, ...subUrine] : primaryList;
        return `
          <div class="cbc-date-block">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
              <strong style="font-size:13px; color:#0b2545;">🧪 Nước tiểu — ${escapeHtml(dkLabel)}</strong>
              <div style="display:flex; align-items:center; gap:6px;">
                ${subUrine.length > 0 ? `
                  <button type="button" class="btn-xs" data-urine-dk="${escapeHtml(dk)}" onclick="toggleUrineDateExpand(this.dataset.urineDk)">
                    ${isUrineExpanded ? "Thu gọn" : `Mở rộng (+${subUrine.length} chỉ số phụ${subAbnCount ? ` • ${subAbnCount} !` : ""})`}
                  </button>
                ` : `<span class="muted" style="font-size:12px;">${dayItems.length} chỉ số</span>`}
              </div>
            </div>
            ${renderLabGroupItemsHtml(displayList)}
          </div>
        `;
      }
      return `
        <div style="margin-bottom:10px;">
          <div class="muted" style="font-size:12px; font-weight:700; margin-bottom:5px;">📅 ${escapeHtml(dkLabel)}</div>
          ${renderLabGroupItemsHtml(dayItems)}
        </div>
      `;
    }).join("");

    return `
      <div class="lab-panel-card">
        <div class="lab-panel-head">
          <strong style="color:#0b2545; font-size:14.5px;">${escapeHtml(grp)}</strong>
          <button type="button" class="btn-xs" onclick="toggleLabGroupPanel('${escapeHtml(grp).replace(/'/g, "\'")}')">Thu gọn</button>
        </div>
        ${bodyHtml}
      </div>
    `;
  }).join("");

  const hasAnyOpen = isSearching || groupKeys.some(g => uiState.expandedLabGroups.has(g));
  container.innerHTML = buttonsHtml + (hasAnyOpen
    ? panelsHtml
    : `<div class="muted" style="font-size:13px; padding:4px 0;">Bấm vào tên nhóm CLS phía trên để mở xem kết quả chi tiết.</div>`);
  if (typeof bindLabLongPressHandlers === "function") bindLabLongPressHandlers(pt);
}
function toggleCbcDateExpand(dk) {
  uiState.expandedCbcDates = uiState.expandedCbcDates || new Set();
  if (uiState.expandedCbcDates.has(dk)) uiState.expandedCbcDates.delete(dk);
  else uiState.expandedCbcDates.add(dk);
  const pt = typeof getCurrentPatient === "function" ? getCurrentPatient() : null;
  if (pt) {
    const df = document.getElementById("labDateFilterSelect")?.value || "all";
    renderLabsByDateList(pt, df);
  }
}
window.toggleCbcDateExpand = toggleCbcDateExpand;
window.renderLabsByDateList = renderLabsByDateList;
window.toggleLabGroupPanel = toggleLabGroupPanel;
window.setAllLabGroupsExpanded = setAllLabGroupsExpanded;

// Xuất ra window để các module khác trong app gọi được
window.AppSync = {
  syncAllNow,
  pushPatientToCloud: async (patient) => {
    const token = await ensureValidIdToken();
    if (!token) return;
    return pushPatientToCloud(getActiveWardId(), token, patient);
  },
  deletePatientFromCloud,
  logoutFirebase,
  openAuthModal,
  closeAuthModal,
  openSyncModal,
  closeSyncModal,
  exportBackupJson,
  importBackupJson,
  isCurrentUserAdmin,
  getCurrentUserUid
};