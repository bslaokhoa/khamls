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
  return s && s.localId ? String(s.localId) : "";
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

// Làm mới ID Token tự động khi sắp hết hạn (mỗi 55 phút)
async function ensureValidIdToken() {
  const s = getAuthSession();
  if (!s || !s.idToken) return null;

  const now = Date.now();
  if (s.expiresAt && now < s.expiresAt - 120000) {
    return s.idToken;
  }

  if (!s.refreshToken) return s.idToken;
  const apiKey = getActiveApiKey();
  if (!apiKey) return s.idToken;

  try {
    const res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(s.refreshToken)}`
    });
    if (!res.ok) return s.idToken;
    const data = await res.json();
    const updated = {
      ...s,
      idToken: data.id_token,
      refreshToken: data.refresh_token || s.refreshToken,
      localId: data.user_id || s.localId,
      expiresAt: Date.now() + (Number(data.expires_in || 3600) * 1000)
    };
    saveAuthSession(updated);
    return updated.idToken;
  } catch (e) {
    return s.idToken;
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
      refreshToken: user.refreshToken || "",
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
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${encodeURIComponent(apiKey)}`, {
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

async function loginWithEmailPassword(email, password) {
  clearAuthError();
  const apiKey = getActiveApiKey();
  if (!apiKey) {
    showAuthError("Thiếu cấu hình Firebase API Key.");
    return;
  }

  try {
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.trim(),
        password,
        returnSecureToken: true
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error?.message || "Sai email hoặc mật khẩu.");
    }

    handleSwitchAccountCleanup(data.localId);

    saveAuthSession({
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      localId: data.localId,
      email: data.email,
      displayName: data.email.split("@")[0],
      provider: "password",
      apiKey,
      expiresAt: Date.now() + (Number(data.expiresIn || 3600) * 1000)
    });

    closeAuthModal();
    await syncAllNow({ silent: false });
  } catch (err) {
    showAuthError(err.message);
  }
}

// Xóa bộ nhớ đệm danh sách bệnh nhân khi chuyển sang bác sĩ khác để tránh lộ dữ liệu
function handleSwitchAccountCleanup(newUid) {
  const prev = getAuthSession();
  if (prev && prev.localId && prev.localId !== newUid) {
    localStorage.removeItem(PATIENTS_LOCAL_KEY);
    if (typeof window.renderPatientList === "function") {
      window.renderPatientList();
    }
  }
}

function logoutFirebase() {
  localStorage.removeItem(PATIENTS_LOCAL_KEY);
  saveAuthSession(null);
  if (typeof window.renderPatientList === "function") {
    window.renderPatientList();
  }
  setSyncStatus("Đã đăng xuất (Chế độ Offline cục bộ)", "neutral");
}

// ----------------------------------------------------------------------------
// 3. Chuyển đổi định dạng JSON <-> Firestore Document
// ----------------------------------------------------------------------------
function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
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
      const res = await fetch(url, {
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

  const res = await fetch(`${baseUrl}/wards/${encodeURIComponent(wardId)}:runQuery`, {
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

  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ fields })
  });

  if (!res.ok) {
    throw new Error(`Lỗi lưu BN ${payload.name || payload.id}: HTTP ${res.status}`);
  }
}

async function deletePatientFromCloud(patientId) {
  const idToken = await ensureValidIdToken();
  if (!idToken) return; // Offline thì chỉ xóa local

  const wardId = getActiveWardId();
  const url = `https://firestore.googleapis.com/v1/projects/${FB_PROJECT_ID}/databases/(default)/documents/wards/${encodeURIComponent(wardId)}/patients/${encodeURIComponent(String(patientId))}`;

  const res = await fetch(url, {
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

  if (isCurrentUserAdmin()) {
    const rawMeta = localStorage.getItem(META_LOCAL_KEY);
    if (!rawMeta) return;
    const metaObj = JSON.parse(rawMeta);
    const fields = {};
    for (const [k, v] of Object.entries(metaObj)) {
      if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    await fetch(url, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${idToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ fields })
    });
  } else {
    // User thường chỉ kéo kho gợi ý chung nếu máy chưa có dữ liệu local
    if (!localStorage.getItem(META_LOCAL_KEY)) {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${idToken}` }
      });
      if (res.ok) {
        const doc = await res.json();
        const parsed = parseFirestoreDoc(doc);
        delete parsed.id;
        localStorage.setItem(META_LOCAL_KEY, JSON.stringify(parsed));
      }
    }
  }
}

// Hàm đồng bộ tổng hợp 2 chiều
async function syncAllNow(options = {}) {
  const idToken = await ensureValidIdToken();
  if (!idToken) {
    if (!options.silent) openAuthModal();
    return;
  }

  const wardId = getActiveWardId();
  const uid = getCurrentUserUid();
  const isAdmin = isCurrentUserAdmin();

  setSyncStatus("Đang đồng bộ...", "syncing");

  try {
    // 1. Kéo danh sách bệnh nhân từ Cloud về theo đúng phân quyền
    const cloudPatients = await pullPatientsFromCloud(wardId, idToken);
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

    const getUpdatedMs = (p) => {
      if (!p) return 0;
      if (p.updatedAt) return Number(p.updatedAt) || 0;
      if (p.sync_meta && p.sync_meta.updated_at) {
        const t = Date.parse(p.sync_meta.updated_at);
        return Number.isFinite(t) ? t : 0;
      }
      return 0;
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
      if (!lp.createdBy) lp.createdBy = uid;

      const cp = cloudMap.get(id);
      if (!cp || (getUpdatedMs(lp) > getUpdatedMs(cp))) {
        mergedMap.set(id, lp);
        toPush.push(lp);
      }
    }

    // 3. Đẩy các hồ sơ bệnh nhân mới/cập nhật lên Cloud (bỏ qua riêng từng hồ sơ nếu bị 403 để không chặn các hồ sơ khác)
    const pushWarnings = [];
    for (const item of toPush) {
      try {
        await pushPatientToCloud(wardId, idToken, item);
      } catch (pushErr) {
        console.warn("[Push skipped]", item.id, pushErr);
        pushWarnings.push(item.display_name || item.name || item.id);
      }
    }

    // 4. Lưu kết quả đã hợp nhất xuống localStorage và cập nhật giao diện
    const finalList = Array.from(mergedMap.values()).map(p => ({
      ...p,
      sync_meta: { ...(p.sync_meta || {}), sync_status: "synced" }
    }));
    localStorage.setItem(PATIENTS_LOCAL_KEY, JSON.stringify(finalList));
    if (typeof db !== "undefined" && db && Array.isArray(db.patients)) {
      db.patients = finalList;
      if (typeof STORAGE_KEY !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      }
    }

    // 5. Kho meta: Admin đẩy lên Cloud; User thường chỉ dùng localStorage của riêng mình
    await syncSharedMeta(wardId, idToken);

    if (typeof renderWardList === "function") {
      renderWardList();
    } else if (typeof window.renderPatientList === "function") {
      window.renderPatientList();
    }
    if (typeof updateSyncIndicator === "function") {
      updateSyncIndicator();
    }

    const roleLabel = isAdmin ? "Admin (Toàn khoa)" : "Bác sĩ (Cá nhân)";
    setSyncStatus(`Đã đồng bộ (${wardId}: ${finalList.length} HS) • ${roleLabel}`, "success");
    if (!options.silent) {
      if (pushWarnings.length > 0) {
        showToast(`Đã đồng bộ, nhưng bỏ qua ${pushWarnings.length} hồ sơ không có quyền ghi: ${pushWarnings.join(", ")}`, "warn");
      } else if (isAdmin && cloudPatients.length === 0) {
        showToast(`Khoa "${wardId}" trên Cloud đang có 0 hồ sơ. Hãy bấm biểu tượng đồng bộ để thử khoa khác (vd: khoa-noi-1).`, "warn");
      } else {
        showToast(`Đồng bộ thành công: ${finalList.length} hồ sơ (${wardId})`);
      }
    }
  } catch (err) {
    console.error("[Sync Error]", err);
    setSyncStatus(`Lỗi đồng bộ: ${err.message}`, "error");
    if (!options.silent) {
      showToast(`Lỗi đồng bộ: ${err.message}`, "error");
      showAuthError(err.message);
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
        const res = await fetch(`${baseUrl}/wards/${encodeURIComponent(w)}/patients?pageSize=300`, {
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
    const backup = {
      exportedAt: new Date().toISOString(),
      wardId: getActiveWardId(),
      patients: JSON.parse(localStorage.getItem(PATIENTS_LOCAL_KEY) || "[]"),
      meta: JSON.parse(localStorage.getItem(META_LOCAL_KEY) || "{}")
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateStr = new Date().toISOString().slice(0, 10);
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
      if (Array.isArray(data.patients)) {
        localStorage.setItem(PATIENTS_LOCAL_KEY, JSON.stringify(data.patients));
      } else if (Array.isArray(data)) {
        localStorage.setItem(PATIENTS_LOCAL_KEY, JSON.stringify(data));
      }
      if (data.meta && typeof data.meta === "object") {
        localStorage.setItem(META_LOCAL_KEY, JSON.stringify(data.meta));
      }
      if (typeof window.renderPatientList === "function") {
        window.renderPatientList();
      }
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
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      window.submitFirebaseEmailLogin();
    });
  }

  if (getAuthSession()) {
    syncAllNow({ silent: true });
  }
});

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
