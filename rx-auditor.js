/* ==========================================================================
   18. PRESCRIPTION & BHYT AUDITOR (STANDALONE MODULE - rx-auditor.js)
   ========================================================================== */
function normalizeAuditText(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function getLatestLabValueByKeywords(pt, keywords) {
  if (!pt || !Array.isArray(pt.lab_results) || pt.lab_results.length === 0) return null;
  const kwList = keywords.map(normalizeAuditText);
  const matched = pt.lab_results
    .filter(r => {
      const codeN = normalizeAuditText(r.code);
      const nameN = normalizeAuditText(r.name);
      return kwList.some(k => {
        if (k === "k+" && codeN === "k") return true;
        return codeN.includes(k) || nameN.includes(k);
      });
    })
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  if (!matched.length) return null;
  const top = matched[0];
  const num = parseFloat(String(top.value).replace(",", "."));
  return {
    raw: top.value,
    num: Number.isFinite(num) ? num : null,
    unit: top.unit || "",
    date: top.date || ""
  };
}

function estimatePatientEgfrForAudit(pt) {
  const directEgfr = getLatestLabValueByKeywords(pt, ["egfr", "muc loc cau than", "gfr"]);
  if (directEgfr && directEgfr.num !== null) {
    return { val: directEgfr.num, source: `CLS (${directEgfr.date && typeof formatDateDDMM === "function" ? formatDateDDMM(directEgfr.date, true) : (directEgfr.date || "mới nhất")})` };
  }
  const creat = getLatestLabValueByKeywords(pt, ["creatinin", "creatinine", "cre"]);
  if (!creat || creat.num === null || !pt.age) return null;

  let scrMg = creat.num > 20 ? creat.num / 88.4 : creat.num;
  if (scrMg <= 0) return null;
  const isFemale = normalizeAuditText(pt.sex).includes("nu");
  const kappa = isFemale ? 0.7 : 0.9;
  const alpha = isFemale ? -0.241 : -0.302;
  const minRatio = Math.min(scrMg / kappa, 1);
  const maxRatio = Math.max(scrMg / kappa, 1);
  let egfr = 142 * Math.pow(minRatio, alpha) * Math.pow(maxRatio, -1.2) * Math.pow(0.9938, Number(pt.age));
  if (isFemale) egfr *= 1.012;
  return {
    val: Math.round(egfr * 10) / 10,
    source: `CKD-EPI 2021 từ Creatinin ${creat.raw} ${creat.unit} (${creat.date && typeof formatDateDDMM === "function" ? formatDateDDMM(creat.date, true) : (creat.date || "mới nhất")})`
  };
}

function collectPrescriptionAuditContext(pt, customOrders, rxLabel) {
  const activeOrders = Array.isArray(customOrders)
    ? customOrders.map(o => ({
        drugName: o.drugName || "",
        route: o.route || "PO",
        regimen: o.regimen || o.dose || ""
      })).filter(o => o.drugName)
    : (pt.orders || []).filter(o => o.status !== "stopped");
  const dxList = (typeof ensureCurrentDiagnoses === "function" ? ensureCurrentDiagnoses(pt) : (pt.diagnoses || []))
    .map(d => (typeof formatDiagnosisLineText === "function" ? formatDiagnosisLineText(d) : (d.label || d.name || String(d))));

  const egfrInfo = estimatePatientEgfrForAudit(pt);
  const kLab = getLatestLabValueByKeywords(pt, ["kali", "k+", "potassium"]);
  const astLab = getLatestLabValueByKeywords(pt, ["ast", "sgot"]);
  const altLab = getLatestLabValueByKeywords(pt, ["alt", "sgpt"]);
  const hba1cLab = getLatestLabValueByKeywords(pt, ["hba1c"]);
  const lipidLab = getLatestLabValueByKeywords(pt, ["ldl", "cholesterol", "triglycerid"]);

  return {
    pt,
    activeOrders,
    rxLabel: rxLabel || "Đơn thuốc hiện tại",
    dxList,
    allergies: Array.isArray(pt.allergies) ? pt.allergies : [],
    egfrInfo,
    kLab,
    astLab,
    altLab,
    hba1cLab,
    lipidLab
  };
}

function runLocalPrescriptionAudit(ctx) {
  const { pt, activeOrders, dxList, allergies, egfrInfo, kLab, astLab, altLab, hba1cLab, lipidLab } = ctx;
  const layer1 = [];
  const layer2 = [];
  const layer3 = [];
  const layer4 = [];
  const missingLabs = [];

  const age = Number(pt.age || 0);
  const dxNorm = normalizeAuditText(dxList.join(" | "));
  const DRUG_AUDIT_TAG_ALIASES = {
    acei_arb: "perindopril losartan",
    mra: "spironolacton",
    bb: "bisoprolol",
    sglt2i: "empagliflozin",
    dpp4i: "sitagliptin",
    metformin: "metformin",
    dm_other: "gliclazid",
    statin: "atorvastatin",
    antiplatelet: "clopidogrel",
    doac: "rivaroxaban",
    anticoagulant: "warfarin",
    nsaid: "meloxicam",
    steroid: "methylprednisolon",
    ppi: "pantoprazol",
    ppi_eso_ome: "omeprazol",
    allopurinol: "allopurinol",
    k_supp: "kaliclorid",
    hoi_chan_bhyt: "meropenem"
  };

  const tagMap = (typeof rulePack !== "undefined" && rulePack && rulePack.drugAuditTags && typeof rulePack.drugAuditTags === "object")
    ? rulePack.drugAuditTags
    : {};

  const resolveTagAliases = (drugName) => {
    const rawKey = String(drugName || "").trim().toLowerCase();
    const normKey = normalizeAuditText(drugName);
    let tagVal = tagMap[rawKey] || tagMap[normKey] || "";
    if (!tagVal && normKey) {
      for (const [k, v] of Object.entries(tagMap)) {
        const kn = normalizeAuditText(k);
        if (kn && (normKey === kn || normKey.includes(kn))) {
          tagVal = v;
          break;
        }
      }
    }
    if (!tagVal) return "";
    const parts = Array.isArray(tagVal) ? tagVal : String(tagVal).split(/[,;|\s]+/);
    return parts.map(t => {
      const tn = normalizeAuditText(t);
      return DRUG_AUDIT_TAG_ALIASES[tn] ? `${tn} ${DRUG_AUDIT_TAG_ALIASES[tn]}` : tn;
    }).join(" ");
  };

  const drugs = activeOrders.map(o => {
    const extraTags = resolveTagAliases(o.drugName);
    return {
      raw: `${o.drugName} (${o.route || "PO"}) — ${o.regimen || o.dose || ""}`,
      name: o.drugName || "",
      norm: normalizeAuditText(`${o.drugName} ${o.regimen || o.dose || ""} ${extraTags}`),
      route: normalizeAuditText(o.route || "PO")
    };
  });

  const hasDrug = (kws) => drugs.filter(d => kws.some(k => d.norm.includes(normalizeAuditText(k))));
  const hasDx = (kws) => kws.some(k => dxNorm.includes(normalizeAuditText(k)));

  // --- TẦNG 1: AN TOÀN & LIỀU THẬN / GAN ---
  if (allergies.length > 0) {
    const algNorm = normalizeAuditText(allergies.join(" "));
    drugs.forEach(d => {
      if (algNorm.split(/[\s,;]+/).some(w => w.length >= 4 && d.norm.includes(w))) {
        layer1.push(`<b>Cảnh báo dị ứng:</b> Thuốc <b>${escapeHtml(d.name)}</b> trùng khớp tiền sử dị ứng (${escapeHtml(allergies.join(", "))}).`);
      }
    });
  }

  const egfr = egfrInfo ? egfrInfo.val : null;
  const metformin = hasDrug(["metformin", "glucophage", "panfor"]);
  const sglt2i = hasDrug(["empagliflozin", "dapagliflozin", "jardiance", "forxiga"]);
  const enoxaparin = hasDrug(["enoxaparin", "lovenox"]);
  const doacs = hasDrug(["rivaroxaban", "xarelto", "apixaban", "eliquis", "dabigatran", "pradaxa"]);
  const allopurinol = hasDrug(["allopurinol", "zyloric"]);
  const nsaids = hasDrug(["meloxicam", "celecoxib", "etoricoxib", "diclofenac", "ibuprofen", "piroxicam", "ketorolac", "naproxen", "mobic", "celebrex", "arcoxia"]);
  const aceiArb = hasDrug(["perindopril", "coversyl", "enalapril", "lisinopril", "ramipril", "captopril", "losartan", "valsartan", "telmisartan", "irbesartan", "candesartan", "sacubitril", "entresto"]);
  const mra = hasDrug(["spironolacton", "aldacton", "eplerenon"]);
  const statins = hasDrug(["atorvastatin", "rosuvastatin", "simvastatin", "pravastatin", "lipitor", "crestor"]);
  const antiplatelets = hasDrug(["aspirin", "clopidogrel", "plavix", "ticagrelor", "brilinta"]);
  const anticoagulants = [...enoxaparin, ...doacs, ...hasDrug(["warfarin", "sintrom", "acenocoumarol", "heparin"])];
  const steroids = hasDrug(["methylprednisolon", "medrol", "prednisolon", "prednison", "dexamethason", "hydrocortison"]);
  const ppis = hasDrug(["omeprazol", "esomeprazol", "pantoprazol", "rabeprazol", "lansoprazol", "nexium", "controloc", "pariet"]);
  const macrolidesAzoles = hasDrug(["clarithromycin", "erythromycin", "itraconazol", "ketoconazol", "voriconazol", "fluconazol"]);
  const firstGenAntihist = hasDrug(["clorpheniramin", "diphenhydramin", "promethazin", "hydroxyzin"]);
  const benzoLong = hasDrug(["diazepam", "seduxen", "clonazepam"]);

  const renalSensitive = [...metformin, ...sglt2i, ...enoxaparin, ...doacs, ...allopurinol, ...aceiArb, ...mra];
  if (renalSensitive.length > 0 && egfr === null) {
    missingLabs.push("Creatinin / eGFR (bắt buộc để hiệu chỉnh liều thuốc thải trừ qua thận)");
  }

  if (egfr !== null) {
    if (metformin.length && egfr < 30) {
      layer1.push(`<b>Chống chỉ định Metformin:</b> eGFR hiện tại ${egfr} mL/phút/1.73m² (< 30). Ngừng Metformin để tránh nhiễm toan lactic.`);
    } else if (metformin.length && egfr < 45) {
      layer1.push(`<b>Giảm liều Metformin:</b> eGFR ${egfr} mL/phút/1.73m² (30–44) — giới hạn liều tối đa ≤ 1000 mg/ngày và theo dõi sát chức năng thận.`);
    }
    if (sglt2i.length && egfr < 20) {
      layer1.push(`<b>Lưu ý SGLT2i:</b> eGFR ${egfr} mL/phút/1.73m² (< 20) — không khởi trị mới theo khuyến cáo KDIGO.`);
    }
    if (enoxaparin.length && egfr < 30) {
      layer1.push(`<b>Hiệu chỉnh Enoxaparin:</b> eGFR ${egfr} mL/phút/1.73m² (< 30) — giảm liều điều trị còn 1 mg/kg x 1 lần/ngày (hoặc 30 mg/ngày nếu dự phòng).`);
    }
    if (doacs.length && egfr < 30) {
      layer1.push(`<b>Cảnh báo DOACs:</b> eGFR ${egfr} mL/phút/1.73m² (< 30) — kiểm tra ngưỡng chống chỉ định/giảm liều cụ thể của từng hoạt chất.`);
    }
    if (allopurinol.length && egfr < 60) {
      layer1.push(`<b>Hiệu chỉnh Allopurinol:</b> eGFR ${egfr} mL/phút/1.73m² (< 60) — khởi đầu liều thấp (50–100 mg/ngày) và chỉnh liều theo eGFR để giảm nguy cơ hội chứng Stevens-Johnson/DRESS.`);
    }
    if (nsaids.length && egfr < 60) {
      layer1.push(`<b>Tránh NSAIDs trên bệnh thận:</b> eGFR ${egfr} mL/phút/1.73m² (< 60) — nguy cơ tổn thương thận cấp (AKI) và giữ muối nước.`);
    }
  }

  if ((aceiArb.length || mra.length) && !kLab) {
    missingLabs.push("Điện giải đồ (Kali máu) do đơn có ACEi/ARB hoặc kháng Aldosterone");
  } else if ((aceiArb.length || mra.length) && kLab && kLab.num !== null && kLab.num > 5.0) {
    layer1.push(`<b>Tăng Kali máu (K+ = ${kLab.raw} ${kLab.unit}):</b> Cân nhắc giảm liều/tạm ngưng ACEi/ARB hoặc Spironolacton.`);
  }

  const transaminaseHigh = (astLab && astLab.num > 120) || (altLab && altLab.num > 120);
  if (transaminaseHigh && statins.length) {
    layer1.push(`<b>Men gan tăng cao (AST ${astLab?.raw || "-"}, ALT ${altLab?.raw || "-"}):</b> Kiểm tra ngưỡng > 3x ULN trước khi duy trì/tăng liều Statin.`);
  }

  if (age >= 65) {
    if (nsaids.length) {
      layer1.push(`<b>Tiêu chuẩn Beers (≥ 65 tuổi):</b> NSAIDs toàn thân (${nsaids.map(x => x.name).join(", ")}) tăng nguy cơ XHTH, AKI và tăng huyết áp ở người cao tuổi.`);
    }
    if (firstGenAntihist.length) {
      layer1.push(`<b>Tiêu chuẩn Beers (≥ 65 tuổi):</b> Kháng histamin thế hệ 1 (${firstGenAntihist.map(x => x.name).join(", ")}) gây tác dụng kháng cholinergic, lú lẫn, bí tiểu.`);
    }
    if (benzoLong.length) {
      layer1.push(`<b>Tiêu chuẩn Beers (≥ 65 tuổi):</b> Benzodiazepin tác dụng dài (${benzoLong.map(x => x.name).join(", ")}) tăng nguy cơ té ngã và sảng.`);
    }
  }

  // --- TẦNG 2: TƯƠNG TÁC & TRÙNG NHÓM ---
  if (aceiArb.length && mra.length) {
    layer2.push(`<b>Tương tác ACEi/ARB + Kháng Aldosterone:</b> Nguy cơ tăng Kali máu nặng — cần theo dõi K+ và Creatinin sau 3–7 ngày.`);
  }
  const kSupp = hasDrug(["kaliclorid", "kali clorid", "kaleorid", "panangin"]);
  if ((aceiArb.length || mra.length) && kSupp.length) {
    layer2.push(`<b>Tương tác giữ Kali:</b> Phối hợp ${[...aceiArb, ...mra].map(x => x.name).join("/")} với bổ sung Kali (${kSupp.map(x => x.name).join(", ")}) dễ gây tăng Kali máu nguy hiểm.`);
  }
  if (statins.length && macrolidesAzoles.length) {
    layer2.push(`<b>Tương tác CYP3A4:</b> Statin + ${macrolidesAzoles.map(x => x.name).join(", ")} làm tăng nồng độ Statin, tăng nguy cơ tiêu cơ vân.`);
  }
  const clopi = hasDrug(["clopidogrel", "plavix"]);
  const omeEso = hasDrug(["omeprazol", "esomeprazol", "nexium"]);
  if (clopi.length && omeEso.length) {
    layer2.push(`<b>Tương tác Clopidogrel + Omeprazol/Esomeprazol:</b> Ức chế CYP2C19 làm giảm hoạt tính chống kết tập tiểu cầu của Clopidogrel — ưu tiên đổi sang Pantoprazol hoặc Rabeprazol.`);
  }
  if (nsaids.length && (anticoagulants.length || antiplatelets.length || steroids.length)) {
    layer2.push(`<b>Tương tác tăng nguy cơ xuất huyết tiêu hóa:</b> NSAIDs dùng chung với chống đông / kháng tiểu cầu / corticoid.`);
  }

  if (aceiArb.length >= 2) layer2.push(`<b>Trùng nhóm ức chế hệ RAAS:</b> Đang kê ${aceiArb.length} thuốc nhóm ACEi/ARB (${aceiArb.map(x => x.name).join(", ")}).`);
  if (nsaids.length >= 2) layer2.push(`<b>Trùng nhóm NSAIDs:</b> Đang kê ${nsaids.length} thuốc NSAIDs (${nsaids.map(x => x.name).join(", ")}).`);
  if (ppis.length >= 2) layer2.push(`<b>Trùng nhóm PPI:</b> Đang kê ${ppis.length} thuốc PPI (${ppis.map(x => x.name).join(", ")}).`);
  if (statins.length >= 2) layer2.push(`<b>Trùng nhóm Statin:</b> Đang kê ${statins.length} thuốc Statin (${statins.map(x => x.name).join(", ")}).`);

  // --- TẦNG 3: CHỐNG BỎ SÓT PHÁC ĐỒ ---
  const isHf = hasDx(["suy tim", "i50", "hfref", "hfmref", "hfpef"]);
  const bb = hasDrug(["bisoprolol", "concor", "carvedilol", "metoprolol", "betaloc", "nebivolol", "nebilet"]);
  if (isHf) {
    const missingPillars = [];
    if (!aceiArb.length) missingPillars.push("ARNI/ACEi/ARB");
    if (!bb.length) missingPillars.push("Chẹn beta (Bisoprolol/Carvedilol/Metoprolol)");
    if (!mra.length) missingPillars.push("MRA (Spironolacton)");
    if (!sglt2i.length) missingPillars.push("SGLT2i (Empagliflozin/Dapagliflozin)");
    if (missingPillars.length) {
      layer3.push(`<b>Rà soát 4 trụ cột suy tim (ESC):</b> Chưa thấy nhóm <b>${missingPillars.join(", ")}</b> trong đơn hiện tại (kiểm tra chống chỉ định/huyết động nếu chưa khởi trị).`);
    }
  }

  const isCadOrStroke = hasDx(["nhoi mau co tim", "hoi chung vanh", "benh tim thieu mau", "nhoi mau nao", "i20", "i21", "i25", "i63"]);
  if (isCadOrStroke) {
    if (!antiplatelets.length && !anticoagulants.length) {
      layer3.push(`<b>Thiếu thuốc kháng huyết khối:</b> Chẩn đoán bệnh mạch vành / nhồi máu não nhưng chưa thấy thuốc kháng kết tập tiểu cầu hoặc chống đông.`);
    }
    if (!statins.length) {
      layer3.push(`<b>Thiếu Statin:</b> Chẩn đoán bệnh mạch vành / nhồi máu não nên có Statin cường độ cao (Atorvastatin 40–80 mg hoặc Rosuvastatin 20–40 mg).`);
    }
  }

  const highGiRisk = (nsaids.length && (steroids.length || antiplatelets.length || anticoagulants.length)) ||
                     (antiplatelets.length >= 2 && age >= 65);
  if (highGiRisk && !ppis.length) {
    layer3.push(`<b>Thiếu thuốc bảo vệ dạ dày (PPI):</b> Phối hợp thuốc nguy cơ cao xuất huyết tiêu hóa (NSAID + Corticoid/Kháng đông/Kháng tiểu cầu hoặc DAPT ở người ≥ 65 tuổi) nhưng chưa có PPI dự phòng.`);
  }

  // --- TẦNG 4: RÀ SOÁT BHYT (TT 20/2022/TT-BYT & CHUẨN XML ICD-10 4-5 KÝ TỰ) ---
  const hasGiDxForPpi = hasDx([
    "da day", "ta trang", "trao nguoc", "gerd", "loet", "viem da day", "xuat huyet tieu hoa",
    "k21.0", "k21.9", "k25.", "k26.", "k27.", "k28.", "k29.0", "k29.1", "k29.3", "k29.4", "k29.5", "k29.6", "k29.7", "k29.8", "k29.9", "k92.2"
  ]);
  const hasUlcerogenicCoRx = nsaids.length > 0 || steroids.length > 0;
  if (ppis.length && !hasGiDxForPpi && !hasUlcerogenicCoRx) {
    layer4.push(`<b>Nguy cơ xuất toán PPI (TT 20/2022/TT-BYT):</b> Đơn có <b>${ppis.map(x => x.name).join(", ")}</b> nhưng chưa có mã bệnh lý dạ dày – tá tràng/trào ngược chi tiết (VD: <code>K21.0</code>, <code>K21.9</code>, <code>K25.9</code>, <code>K26.9</code>, <code>K29.7</code>) và cũng không kèm NSAIDs/Corticoid để thanh toán theo diện dự phòng.`);
  }

  const hasMskOrPainDx = hasDx([
    "khop", "cot song", "dau", "viem", "gout", "gut", "thoai hoa", "thoat vi", "dau than kinh toa",
    "m05.", "m06.", "m10.", "m13.", "m15.", "m16.", "m17.", "m19.", "m47.", "m51.", "m54.", "m75.", "m79."
  ]);
  if (nsaids.length && !hasMskOrPainDx) {
    layer4.push(`<b>Nguy cơ xuất toán NSAIDs:</b> Chưa có mã bệnh lý cơ xương khớp / giảm đau chi tiết (VD: <code>M10.9</code>, <code>M17.9</code>, <code>M47.8</code>, <code>M54.5</code>) đi kèm cho <b>${nsaids.map(x => x.name).join(", ")}</b>.`);
  }

  const hasLipidOrAscvdDx = hasDx([
    "roi loan lipid", "mo mau", "tang cholesterol", "tang triglycerid",
    "e78.0", "e78.1", "e78.2", "e78.4", "e78.5",
    "i20.", "i21.", "i25.", "i63.", "i70."
  ]);
  if (statins.length && (!lipidLab || !hasLipidOrAscvdDx)) {
    const missingStatParts = [];
    if (!hasLipidOrAscvdDx) missingStatParts.push("mã bệnh chi tiết (VD: <code>E78.0</code>, <code>E78.2</code>, <code>E78.5</code> hoặc bệnh tim mạch xơ vữa <code>I25.1</code>, <code>I63.9</code>)");
    if (!lipidLab) missingStatParts.push("kết quả CLS bilan lipid máu trong hồ sơ");
    layer4.push(`<b>Rà soát điều kiện thanh toán Statin:</b> Đơn có <b>${statins.map(x => x.name).join(", ")}</b> — cần bổ sung ${missingStatParts.join(" và ")}.`);
  }

  const dpp4i = hasDrug(["sitagliptin", "januvia", "vildagliptin", "galvus", "linagliptin", "trajenta", "saxagliptin", "onglyza"]);
  const antiDiabetics = [...metformin, ...sglt2i, ...dpp4i, ...hasDrug(["gliclazid", "diamicron", "glimepirid", "insulin"])];
  const hasDmDx = hasDx(["dai thao duong", "tieu duong", "e10.", "e11.", "e13.", "e14."]);
  if (antiDiabetics.length) {
    if (!hasDmDx) {
      layer4.push(`<b>Thiếu mã bệnh Đái tháo đường chi tiết:</b> Đơn có <b>${antiDiabetics.map(x => x.name).join(", ")}</b> nhưng chưa ghi mã ICD-10 chi tiết (VD: <code>E11.9</code>, <code>E11.2</code>, <code>E11.6</code>).`);
    }
    if (!hba1cLab) {
      layer4.push(`<b>Thiếu CLS HbA1c / Đường huyết:</b> Cần có kết quả <b>HbA1c</b> hoặc glucose máu đói làm căn cứ chỉ định/điều chỉnh thuốc hạ đường huyết.`);
    }
    if ((dpp4i.length || sglt2i.length) && !metformin.length && !hasDx(["suy tim", "benh than man", "i50.", "n18."])) {
      layer4.push(`<b>Lưu ý điều kiện TT 20/2022/TT-BYT (DPP-4i / SGLT2i):</b> Nhóm <b>${[...dpp4i, ...sglt2i].map(x => x.name).join(", ")}</b> cần ghi rõ trong hồ sơ lý do không dùng hoặc không dung nạp/chống chỉ định Metformin (nếu dùng đơn trị), hoặc có chỉ định suy tim (<code>I50.9</code>) / bệnh thận mạn (<code>N18.3</code>) đi kèm đối với SGLT2i.`);
    }
  }

  const consultRequiredDrugs = hasDrug(["albumin", "meropenem", "imipenem", "ertapenem", "doripenem", "vancomycin", "teicoplanin", "linezolid", "colistin", "voriconazol", "caspofungin", "micafungin"]);
  if (consultRequiredDrugs.length) {
    layer4.push(`<b>Thuốc bắt buộc hội chẩn (TT 20/2022/TT-BYT):</b> Đơn có <b>${consultRequiredDrugs.map(x => x.name).join(", ")}</b> — bắt buộc lưu <b>Biên bản hội chẩn</b> (có chữ ký lãnh đạo/hội đồng theo phân cấp), kết quả vi sinh/kháng sinh đồ (nếu có) và đúng hạng bệnh viện được thanh toán.`);
  }

  return { layer1, layer2, layer3, layer4, missingLabs };
}

function buildPrescriptionAuditPrompt(ctx) {
  const { pt, activeOrders, dxList, allergies, egfrInfo, kLab, astLab, altLab, hba1cLab, lipidLab } = ctx;
  const lines = [];
  lines.push("Duyệt đơn thuốc lâm sàng & rà soát thanh toán BHYT (Thông tư 20/2022/TT-BYT) cho ca bệnh sau:");
  lines.push(`- Bệnh nhân: ${pt.age || "?"} tuổi, giới tính: ${pt.sex || "?"}`);
  lines.push(`- Tiền sử dị ứng: ${allergies.length ? allergies.join(", ") : "Chưa ghi nhận"}`);
  lines.push(`- Chẩn đoán hiện tại: ${dxList.length ? dxList.join("; ") : "Chưa ghi nhận"}`);

  const labParts = [];
  if (egfrInfo) labParts.push(`eGFR: ${egfrInfo.val} mL/phút/1.73m² (${egfrInfo.source})`);
  if (kLab) labParts.push(`K+: ${kLab.raw} ${kLab.unit} (${typeof formatDateDDMM === "function" ? formatDateDDMM(kLab.date, true) : kLab.date})`);
  if (astLab) labParts.push(`AST: ${astLab.raw} ${astLab.unit}`);
  if (altLab) labParts.push(`ALT: ${altLab.raw} ${altLab.unit}`);
  if (hba1cLab) labParts.push(`HbA1c: ${hba1cLab.raw} ${hba1cLab.unit}`);
  if (lipidLab) labParts.push(`Lipid: ${lipidLab.raw} ${lipidLab.unit}`);
  lines.push(`- Cận lâm sàng liên quan: ${labParts.length ? labParts.join(" | ") : "Chưa nhập CLS"}`);

  lines.push(`- ${ctx.rxLabel || "Đơn thuốc hiện tại"}:`);
  activeOrders.forEach((o, i) => {
    lines.push(`  ${i + 1}. ${o.drugName} (${o.route || "PO"}) — ${o.regimen || o.dose || ""}`);
  });

  lines.push("\nHãy trả lời ngắn gọn, trực diện, xuống dòng rõ ràng theo đúng 4 mục (mỗi ý 1 gạch đầu dòng, KHÔNG viết liền thành 1 đoạn, KHÔNG dùng ký hiệu LaTeX như $K^+$, hãy viết K+, Na+, eGFR bình thường):");
  lines.push("1. [AN TOÀN & LIỀU THẬN/GAN]");
  lines.push("2. [TƯƠNG TÁC & TRÙNG NHÓM]");
  lines.push("3. [CHỐNG BỎ SÓT PHÁC ĐỒ]");
  lines.push("4. [RÀ SOÁT BHYT (TT 20/2022/TT-BYT)]");
  return lines.join("\n");
}

function renderAuditLayerHtml(title, items) {
  const isPass = !items || items.length === 0;
  return `
    <div class="rx-audit-layer">
      <div class="rx-audit-layer-head">
        <span>${title}</span>
        <span class="badge ${isPass ? "badge-ok" : "badge-danger"}">${isPass ? "Đạt" : `${items.length} lưu ý`}</span>
      </div>
      ${isPass
        ? `<div class="muted" style="font-size:13px;">Đạt — chưa phát hiện bất thường theo quy tắc kiểm tra.</div>`
        : `<ul class="rx-audit-list">${items.map(i => `<li>${i}</li>`).join("")}</ul>`
      }
    </div>
  `;
}

function onChangeRxAuditSource(val) {
  openPrescriptionAuditModal(val === "current" ? null : Number(val));
}

function openPrescriptionAuditModal(savedIdx) {
  const pt = getCurrentPatient();
  if (!pt) return;
  const currentActive = (pt.orders || []).filter(o => o.status !== "stopped");
  const savedList = Array.isArray(pt.saved_prescriptions) ? pt.saved_prescriptions : [];

  let useSavedIdx = (typeof savedIdx === "number" && Number.isInteger(savedIdx) && savedList[savedIdx]) ? savedIdx : null;
  if (useSavedIdx === null && currentActive.length === 0) {
    if (savedList.length > 0) {
      useSavedIdx = 0;
    } else {
      return alert("Chưa có thuốc nào trong đơn hiện tại hoặc đơn đã lưu để duyệt.");
    }
  }

  const selectedSaved = useSavedIdx !== null ? savedList[useSavedIdx] : null;
  const rxLabel = selectedSaved
    ? `Đơn thuốc đã lưu ngày ${selectedSaved.date && typeof formatDateDDMM === "function" ? formatDateDDMM(selectedSaved.date, true) : (selectedSaved.date || "?")}${selectedSaved.time ? " (" + selectedSaved.time + ")" : ""}`
    : "Đơn thuốc hiện tại";
  const targetOrders = selectedSaved ? (selectedSaved.items || []) : null;

  const ctx = collectPrescriptionAuditContext(pt, targetOrders, rxLabel);
  if (ctx.activeOrders.length === 0) {
    return alert("Đơn thuốc được chọn chưa có thuốc nào để duyệt.");
  }

  const res = runLocalPrescriptionAudit(ctx);
  const promptText = buildPrescriptionAuditPrompt(ctx);
  const savedApiKey = localStorage.getItem("gemini_rx_audit_api_key") || "";

  const sourceSelectorHtml = savedList.length > 0 ? `
    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
      <label for="rxAuditSourceSelect" style="font-size:12.5px; font-weight:600; white-space:nowrap;">Nguồn đơn:</label>
      <select id="rxAuditSourceSelect" onchange="onChangeRxAuditSource(this.value)" style="flex:1; min-width:200px; min-height:34px; font-size:13px;">
        <option value="current" ${useSavedIdx === null ? "selected" : ""} ${currentActive.length === 0 ? "disabled" : ""}>
          Đơn hiện tại (${currentActive.length} thuốc)
        </option>
        ${savedList.map((rx, idx) => `
          <option value="${idx}" ${useSavedIdx === idx ? "selected" : ""}>
            Đơn ngày ${escapeHtml(rx.date && typeof formatDateDDMM === "function" ? formatDateDDMM(rx.date, true) : (rx.date || "?"))}${rx.time ? " (" + escapeHtml(rx.time) + ")" : ""} — ${(rx.items || []).length} thuốc
          </option>
        `).join("")}
      </select>
    </div>
  ` : "";

  const modal = document.getElementById("modalContent");
  modal.innerHTML = `
    <div class="modal-header">
      <div>
        <strong>🩺 Duyệt đơn & Rà soát BHYT</strong>
        <div class="muted" style="font-size:12px;">${escapeHtml(pt.display_name)} (${pt.age || "?"}T - ${escapeHtml(pt.sex || "")}) • ${escapeHtml(rxLabel)} • ${ctx.activeOrders.length} thuốc</div>
      </div>
      <button type="button" class="btn-sm" onclick="closeModal()">Đóng</button>
    </div>
    ${sourceSelectorHtml}

    <div style="background:var(--surface-2); border:1px solid var(--border); border-radius:10px; padding:8px 10px; margin-bottom:10px; font-size:12.5px;">
      <div><b>Chẩn đoán:</b> ${ctx.dxList.length ? escapeHtml(ctx.dxList.join("; ")) : `<span class="muted">Chưa nhập chẩn đoán</span>`}</div>
      <div style="margin-top:3px;"><b>eGFR / CLS:</b> ${ctx.egfrInfo ? `eGFR ${ctx.egfrInfo.val} (${escapeHtml(ctx.egfrInfo.source)})` : `<span style="color:var(--warn); font-weight:600;">Chưa có Creatinin/eGFR</span>`} ${ctx.kLab ? `• K+: ${escapeHtml(String(ctx.kLab.raw))}` : ""}</div>
    </div>

    ${renderAuditLayerHtml("1. [AN TOÀN & LIỀU THẬN/GAN]", res.layer1)}
    ${renderAuditLayerHtml("2. [TƯƠNG TÁC & TRÙNG NHÓM]", res.layer2)}
    ${renderAuditLayerHtml("3. [CHỐNG BỎ SÓT PHÁC ĐỒ]", res.layer3)}
    ${renderAuditLayerHtml("4. [RÀ SOÁT BHYT (TT 20/2022/TT-BYT)]", res.layer4)}

    ${res.missingLabs.length ? `
      <div style="background:var(--warn-soft); border:1px solid #fcd34d; border-radius:10px; padding:8px 10px; margin-bottom:10px; font-size:13px; color:#92400e;">
        <b>CLS cần bổ sung để đánh giá đầy đủ:</b> ${res.missingLabs.join("; ")}.
      </div>
    ` : ""}

    <div style="border-top:1px solid var(--border); padding-top:10px; margin-top:10px;">
      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
        <button type="button" class="btn-sm" onclick="copyRxAuditPromptToClipboard()">📋 Chép Prompt ca bệnh</button>
        <button type="button" class="btn-sm btn-primary" onclick="runGeminiDeepPrescriptionAudit()">✨ Phân tích sâu bằng Gemini AI</button>
      </div>
      <details style="font-size:12.5px;">
        <summary class="muted" style="cursor:pointer;">Cấu hình Gemini API Key (tùy chọn khi có mạng)</summary>
        <div style="display:flex; gap:6px; margin-top:6px;">
          <input type="password" id="rxAuditGeminiKeyInput" value="${escapeHtml(savedApiKey)}" placeholder="Dán Gemini API Key (AIza...)..." style="min-height:34px; font-size:13px;" />
          <button type="button" class="btn-sm" onclick="saveRxAuditGeminiKey()">Lưu Key</button>
        </div>
      </details>
      <div id="rxAuditAiOutputContainer"></div>
    </div>
  `;

  window.__lastRxAuditPrompt = promptText;
  document.getElementById("modalBackdrop").classList.add("open");
}

function saveRxAuditGeminiKey() {
  const val = (document.getElementById("rxAuditGeminiKeyInput")?.value || "").trim();
  localStorage.setItem("gemini_rx_audit_api_key", val);
  if (typeof showToast === "function") showToast("Đã lưu Gemini API Key!");
  else alert("Đã lưu Gemini API Key!");
}

function copyRxAuditPromptToClipboard() {
  const text = window.__lastRxAuditPrompt || "";
  if (!text) return;
  if (typeof copyTextToClipboard === "function") {
    copyTextToClipboard(text, "Đã chép Prompt duyệt đơn!");
  } else {
    navigator.clipboard?.writeText(text);
    alert("Đã chép Prompt duyệt đơn!");
  }
}

async function runGeminiDeepPrescriptionAudit() {
  const outBox = document.getElementById("rxAuditAiOutputContainer");
  const keyInput = document.getElementById("rxAuditGeminiKeyInput");
  const apiKey = (keyInput?.value || localStorage.getItem("gemini_rx_audit_api_key") || "").trim();

  if (!apiKey) {
    if (outBox) {
      outBox.innerHTML = `<div class="rx-audit-ai-box" style="color:var(--warn);">Chưa có Gemini API Key. Hãy mở mục <b>Cấu hình Gemini API Key</b> ngay phía trên để dán key, hoặc bấm <b>📋 Chép Prompt ca bệnh</b> để dán sang ứng dụng Gemini.</div>`;
    }
    return;
  }

  localStorage.setItem("gemini_rx_audit_api_key", apiKey);
  if (outBox) outBox.innerHTML = `<div class="rx-audit-ai-box muted">Đang phân tích đơn thuốc & đối chiếu TT 20/2022/TT-BYT bằng Gemini...</div>`;

  try {
    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: window.__lastRxAuditPrompt || "" }] }],
        generationConfig: { temperature: 0.2 }
      })
    });
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data?.error?.message || `HTTP ${resp.status}`);
    }
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "Không nhận được phản hồi từ Gemini.";
    if (outBox) {
      outBox.innerHTML = `<div class="rx-audit-ai-box" style="white-space:normal; line-height:1.55; font-size:13.5px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:12px; margin-top:8px;">
        <div style="font-weight:700; color:#0f172a; margin-bottom:8px; font-size:14px;">✨ Nhận định từ Gemini AI</div>
        ${formatRxAuditAiHtml(reply)}
      </div>`;
    }
  } catch (err) {
    if (outBox) {
      outBox.innerHTML = `<div class="rx-audit-ai-box" style="color:var(--danger);">Lỗi kết nối Gemini AI: ${escapeHtml(err.message || String(err))}</div>`;
    }
  }
}

function formatRxAuditAiHtml(rawText) {
  let clean = String(rawText || "").trim();
  // Strip LaTeX math wrappers like $K^+$, $Na^+$, $Cl^-$
  clean = clean
    .replace(/\$([^$]+)\$/g, (_, inner) => inner.replace(/\^\{?([+-]|\d+[+-]?)\}?/g, "$1").replace(/_\{?([^}]+)\}?/g, "$1"))
    .replace(/\r\n/g, "\n");

  // If AI returned a single long line with inline section markers like "**1. [AN TOÀN...]" or "1. [AN TOÀN...]", insert line breaks
  clean = clean
    .replace(/\s+(?=\*{0,2}\d+\.\s*\[)/g, "\n\n")
    .replace(/\s+-\s+(?=\*{1,2}[^*]+\*{1,2})/g, "\n- ");

  const safe = escapeHtml(clean);
  const applyInline = (s) => s
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");

  const lines = safe.split("\n");
  const out = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
  };

  lines.forEach(rawLine => {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      return;
    }

    // Section heading: "1. [AN TOÀN...]" or "### ..." or "**1. ...**"
    const isSectionHead = /^(\*\*)?(?:#{1,4}\s*)?\d+\.\s*\[[^\]]+\]/.test(line) || /^#{1,4}\s+/.test(line);
    if (isSectionHead) {
      closeList();
      const headText = applyInline(line.replace(/^#{1,4}\s*/, ""));
      out.push(`<div style="margin-top:10px; margin-bottom:4px; padding:5px 8px; background:#e0f2fe; border-left:3px solid #0284c7; border-radius:6px; font-weight:700; color:#0c4a6e;">${headText}</div>`);
      return;
    }

    // Bullet item: "- ...", "* ...", "• ..."
    const bulletMatch = line.match(/^(?:-|•|\*(?!\*))\s+(.*)$/);
    if (bulletMatch) {
      if (!inList) {
        out.push(`<ul style="margin:4px 0 8px 18px; padding:0;">`);
        inList = true;
      }
      out.push(`<li style="margin-bottom:4px;">${applyInline(bulletMatch[1])}</li>`);
      return;
    }

    closeList();
    out.push(`<p style="margin:4px 0 6px 0;">${applyInline(line)}</p>`);
  });

  closeList();
  return out.join("");
}