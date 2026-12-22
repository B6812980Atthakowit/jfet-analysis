/* Lab 06 — Reference cases EE01–EE09 (single source of truth).
 * Loaded by web/index.html via <script src="cases.js"> (works on file:// without a server).
 * tests/validate_lab06.py parses the JSON literal assigned to LAB06_CASES.
 *
 * Unit contract (Lab 05 -> Lab 06): V, kOhm, mA ; K in mA/V^2 ; R_G in kOhm.
 * Since mA * kOhm = V, all circuit equations use these numbers directly.
 */

window.LAB06_SUPPORTED_BIAS = {
  jfet: ["fixed", "self", "divider"],
  dmosfet: ["fixed", "self", "divider"],
  emosfet: ["fixed", "divider", "feedback"]
};

window.LAB06_CASES = [
  {
    "code": "EE01",
    "device": "jfet",
    "bias": "fixed",
    "title": "JFET · Fixed Bias",
    "source": "เลือกค่าเองจากตัวอย่างในวิชา (อ้างอิง EE02/EE04)",
    "note": "กำหนด V_GS จากแหล่งจ่าย Gate V_GG โดยตรง และ Source อ้างกราวด์ (R_S = 0) เลือก V_G = −2 V ให้อยู่ในช่วง V_P ≤ V_GS ≤ 0",
    "check": "V_GS = V_G = −2 V → I_DQ = 8(1 − (−2)/(−4))² = 2 mA; V_DS = 11 V ≥ V_GS − V_P = 2 V",
    "params": { "vdd": 15, "rd": 2, "rs": 0, "rg": 1000, "r1": 400, "r2": 100, "vg": -2, "idss": 8, "vp": -4, "vt": 2, "k": 1 }
  },
  {
    "code": "EE02",
    "device": "jfet",
    "bias": "self",
    "title": "JFET · Self-Bias",
    "source": "ชุดค่าอ้างอิงในใบงาน Lab 06",
    "note": "Gate ผ่าน R_G ลงกราวด์ (V_G ≈ 0) และใช้ R_S สร้าง V_GS = −I_D·R_S; ต่อเนื่องจาก Lab 05 (J4)",
    "check": "เส้น Shockley ตัด Self-Bias Line ที่ (−2 V, 2 mA); Q อยู่บน Drain Load Line V_DS = 15 − 3I_D",
    "params": { "vdd": 15, "rd": 2, "rs": 1, "rg": 1000, "r1": 400, "r2": 100, "vg": -2, "idss": 8, "vp": -4, "vt": 2, "k": 1 }
  },
  {
    "code": "EE03",
    "device": "jfet",
    "bias": "divider",
    "title": "JFET · Voltage-Divider Bias",
    "source": "ชุดค่าอ้างอิงในใบงาน Lab 06",
    "note": "V_G จาก R₁, R₂ ร่วมกับ R_S กำหนด V_GS = V_G − I_D·R_S; ต้องเลือก Physical Root ในช่วง V_P ≤ V_GS ≤ 0",
    "check": "V_G = 3.00 V แต่ V_GSQ ≠ V_G (ประมาณ −1.127 V); รากอื่น (−8.873 V) อยู่นอกช่วงโมเดล",
    "params": { "vdd": 15, "rd": 1, "rs": 1, "rg": 1000, "r1": 400, "r2": 100, "vg": -2, "idss": 8, "vp": -4, "vt": 2, "k": 1 }
  },
  {
    "code": "EE04",
    "device": "dmosfet",
    "bias": "fixed",
    "title": "d-MOSFET · Fixed Bias",
    "source": "ชุดค่าอ้างอิงในใบงาน Lab 06",
    "note": "V_GS = V_G = +1 V; d-MOSFET สามารถทำงานที่ V_GS บวกได้ภายใต้แบบจำลอง Shockley ที่ขยายช่วง",
    "check": "I_DQ = 8(1 − 1/(−4))² = 12.5 mA; V_DS = 8.75 V ≥ V_GS − V_P = 5 V",
    "params": { "vdd": 15, "rd": 0.5, "rs": 0, "rg": 1000, "r1": 400, "r2": 100, "vg": 1, "idss": 8, "vp": -4, "vt": 2, "k": 1 }
  },
  {
    "code": "EE05",
    "device": "dmosfet",
    "bias": "self",
    "title": "d-MOSFET · Self-Bias",
    "source": "เลือกค่าจาก EE02/EE04 แล้วอธิบายการเลือก",
    "note": "Gate ผ่าน R_G ลงกราวด์ (V_G ≈ 0) และใช้ Source Resistor Feedback R_S ทำให้ V_GS = −I_D·R_S (ทำงานในโหมด Depletion)",
    "check": "จุดตัดเดียวกับ EE02 คือ (−2 V, 2 mA); V_DS = 15 − 2(0.5 + 1) = 12 V ≥ V_GS − V_P = 2 V",
    "params": { "vdd": 15, "rd": 0.5, "rs": 1, "rg": 1000, "r1": 400, "r2": 100, "vg": 1, "idss": 8, "vp": -4, "vt": 2, "k": 1 }
  },
  {
    "code": "EE06",
    "device": "dmosfet",
    "bias": "divider",
    "title": "d-MOSFET · Voltage-Divider Bias",
    "source": "ชุดค่าอ้างอิงในใบงาน Lab 06",
    "note": "V_G = 3 V จาก Divider ร่วมกับ R_S = 0.2 kΩ; จุดทำงานอยู่ฝั่ง V_GS บวกเล็กน้อย",
    "check": "V_GSQ ≈ +0.747 V, I_DQ ≈ 11.266 mA; ตรวจ V_DS ≥ V_GS − V_P",
    "params": { "vdd": 15, "rd": 0.5, "rs": 0.2, "rg": 1000, "r1": 400, "r2": 100, "vg": 1, "idss": 8, "vp": -4, "vt": 2, "k": 1 }
  },
  {
    "code": "EE07",
    "device": "emosfet",
    "bias": "fixed",
    "title": "e-MOSFET · Fixed Bias",
    "source": "ชุดค่าอ้างอิงในใบงาน Lab 06",
    "note": "ใช้ Square-law I_D = K(V_GS − V_T)² เมื่อ V_GS > V_T; ลด V_G ต่ำกว่า V_T แล้วต้องเป็น Cutoff",
    "check": "V_GS = 4 V → I_DQ = 1·(4 − 2)² = 4 mA; V_DS = 7 V ≥ V_GS − V_T = 2 V",
    "params": { "vdd": 15, "rd": 2, "rs": 0, "rg": 1000, "r1": 400, "r2": 100, "vg": 4, "idss": 8, "vp": -4, "vt": 2, "k": 1 }
  },
  {
    "code": "EE08",
    "device": "emosfet",
    "bias": "divider",
    "title": "e-MOSFET · Voltage-Divider Bias",
    "source": "ชุดค่าอ้างอิงในใบงาน Lab 06",
    "note": "V_G = 15·100/(200+100) = 5 V สูงกว่า V_T และ V_GS = V_G − I_D·R_S",
    "check": "V_GSQ = 4.000 V, I_DQ = 2.000 mA; ราก V_GS = −4 V ต้องตัดทิ้งเพราะ V_GS ≤ V_T (Cutoff)",
    "params": { "vdd": 15, "rd": 2, "rs": 0.5, "rg": 1000, "r1": 200, "r2": 100, "vg": 4, "idss": 8, "vp": -4, "vt": 2, "k": 0.5 }
  },
  {
    "code": "EE09",
    "device": "emosfet",
    "bias": "feedback",
    "title": "e-MOSFET · Drain-to-Gate Feedback Bias",
    "source": "ชุดค่าอ้างอิงในใบงาน Lab 06",
    "note": "Gate ต่อ Drain ผ่าน R_G และ I_G ≈ 0 → V_G ≈ V_D = V_DD − I_D·R_D (Source ลงกราวด์)",
    "check": "V_GSQ = V_DQ = 4.000 V, I_DQ = 4.000 mA; ราก −0.5 V ตัดทิ้งเพราะ V_GS ≤ V_T",
    "params": { "vdd": 12, "rd": 2, "rs": 0, "rg": 1000, "r1": 400, "r2": 100, "vg": 4, "idss": 8, "vp": -4, "vt": 2, "k": 1 }
  }
];

window.LAB06_PARAM_META = {
  "vdd":  { "label": "V_DD",       "unit": "V",      "hint": "แหล่งจ่าย Drain ต่อขา D ผ่าน R_D (ต้อง > 0)" },
  "rd":   { "label": "R_D",        "unit": "kΩ",     "hint": "ตัวต้านทาน Drain (ต้อง ≥ 0)" },
  "rs":   { "label": "R_S",        "unit": "kΩ",     "hint": "ตัวต้านทาน Source; ใช้ใน Self-Bias / Divider" },
  "rg":   { "label": "R_G",        "unit": "kΩ",     "hint": "ตัวต้านทาน Gate; I_G ≈ 0 จึงไม่ส่งผลต่อ DC แต่จำกัดกระแส Gate" },
  "r1":   { "label": "R₁",         "unit": "kΩ",     "hint": "Divider ด้าน V_DD (ต้อง > 0)" },
  "r2":   { "label": "R₂",         "unit": "kΩ",     "hint": "Divider ด้านกราวด์ (ต้อง > 0); V_G = V_DD·R₂/(R₁+R₂)" },
  "vg":   { "label": "V_G (V_GG)", "unit": "V",      "hint": "แรงดัน Gate สำหรับ Fixed Bias (อ้างกราวด์)" },
  "idss": { "label": "I_DSS",      "unit": "mA",     "hint": "Drain current ที่ V_GS = 0 ของ JFET / d-MOSFET (ต้อง > 0)" },
  "vp":   { "label": "V_P = V_GS(off)", "unit": "V", "hint": "Pinch-off / Gate cutoff ของ N-channel (ต้อง < 0)" },
  "vt":   { "label": "V_T",        "unit": "V",      "hint": "Threshold voltage ของ e-MOSFET (ต้อง > 0)" },
  "k":    { "label": "K",          "unit": "mA/V²",  "hint": "ค่าคงที่ Square-law ของ e-MOSFET (ต้อง > 0)" }
};
