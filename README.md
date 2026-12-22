# FET Bias & Q-Point Analyzer (Lab 06)

พัฒนาต่อยอดจาก **Lab 05 — JFET Analyzer** เป็น Web UI สำหรับวิเคราะห์ DC Q-point ของ **N-channel JFET, d-MOSFET และ e-MOSFET** ครบ 9 กรณี **EE01–EE09** พร้อมสมการ ขั้นตอนแทนค่า กราฟ Schematic และหลักฐานตรวจสอบความถูกต้อง

> หน่วยที่ใช้ตลอดระบบ: **V, kΩ, mA** (`mA × kΩ = V`), e-MOSFET ใช้ `K` ใน **mA/V²**  
> เปิดไฟล์ `web/index.html` ได้โดยตรงบน `file://` **ไม่ต้องรันเซิร์ฟเวอร์ ไม่ต้องติดตั้ง dependency**

---

## วิธีเปิดระบบ (ส่งงาน)

1. โคลน/ดาวน์โหลด repo นี้ (`https://github.com/B6812980Atthakowit/jfet-analysis`)
2. ดับเบิลคลิก **`web/index.html`** เพื่อเปิดในเบราว์เซอร์ (Chrome / Edge)
3. กดปุ่ม **EE01–EE09** เพื่อโหลดชุดค่าอ้างอิง หรือเลือก Device–Bias แล้วปรับพารามิเตอร์ → ผล Q-Point, Schematic และกราฟอัปเดตทันที
4. กด **รัน Self-test** ด้านล่างหน้าเว็บ → ควรเห็น **`15 / 15 PASS`**

ตรวจอิสระด้วย Python (stdlib เท่านั้น):
```bash
py -3 tests/validate_lab06.py
```
ผลควรเป็น **`14 / 14 PASS`** พร้อมอัปเดต `outputs/lab06_validation_report.md`

---

## ความครอบคลุม EE01–EE09

| Case | Device · Bias | I_DQ (mA) | V_GSQ (V) | V_DSQ (V) |
|---|---|---:|---:|---:|
| EE01 | JFET · Fixed | 2.000 | −2.000 | 11.000 |
| EE02 | JFET · Self | 2.000 | −2.000 | 9.000 |
| EE03 | JFET · Divider | 4.127 | −1.127 | 6.746 |
| EE04 | d-MOSFET · Fixed | 12.500 | +1.000 | 8.750 |
| EE05 | d-MOSFET · Self | 2.000 | −2.000 | 12.000 |
| EE06 | d-MOSFET · Divider | 11.266 | +0.747 | 7.114 |
| EE07 | e-MOSFET · Fixed | 4.000 | +4.000 | 7.000 |
| EE08 | e-MOSFET · Divider | 2.000 | +4.000 | 10.000 |
| EE09 | e-MOSFET · Drain-to-Gate Feedback | 4.000 | +4.000 | 4.000 |

ดูค่าพารามิเตอร์ทั้งหมดและเงื่อนไขของแต่ละกรณีใน `docs/lab06_cases.md` (`web/cases.js` เป็นแหล่งค่าร่วมของ JS และ Python)

---

## สมการและเกณฑ์ที่ใช้

- **JFET / d-MOSFET (Shockley):** `I_D = I_DSS(1 − V_GS/V_P)²`, `V_P = V_GS(off) < 0`  
  JFET จำกัด `V_P ≤ V_GS ≤ 0`; d-MOSFET อนุญาต `V_GS > 0`; `V_GS ≤ V_P` → Cutoff
- **e-MOSFET (Square-law):** `I_D = K(V_GS − V_T)²` เมื่อ `V_GS > V_T`, `V_T > 0`; `V_GS ≤ V_T` → Cutoff
- **Bias relations:** Fixed `V_GS = V_G` · Self `V_GS = −I_D R_S` · Divider `V_G = V_DD R₂/(R₁+R₂)`, `V_GS = V_G − I_D R_S` · Feedback `I_G ≈ 0 → V_G ≈ V_D = V_DD − I_D R_D`
- **Node voltages:** `V_S = I_D R_S`, `V_D = V_DD − I_D R_D`, `V_DS = V_DD − I_D(R_D+R_S)`
- **Operating Region:** `V_DS ≥ V_GS − V_P` (JFET/d-MOSFET) หรือ `V_DS ≥ V_GS − V_T` (e-MOSFET)
- **กราฟ:** (A) Transfer × Bias Line บนแกน `V_GS–I_D` ตัดที่ Q · (B) DC Drain Load Line แยกแกน `V_DS–I_D` พร้อมขอบเขต Saturation
- **ความปลอดภัยของผลลัพธ์:** หาก `invalid_input`, `cutoff`, Region ไม่ผ่าน หรือไม่มี Physical Root ระบบจะไม่รับรอง Q และล้างค่าที่ค้างไว้ทันที (ไม่แสดงผลเดิม)

---

## หลักฐานตรวจสอบความถูกต้อง

- `docs/lab06_validation.md` — สมการมือ EE02/EE06/EE08/EE09, Graphical Q, Sensitivity (`R_S`, `V_G`, `R₁`, `V_DD`), Model Limits และคำตอบแนวทางข้อ 10 ของใบงาน
- `outputs/lab06_validation_report.md` — รายงานจาก Python validator อิสระ (แก้สมการในโดเมน `I_D` เพื่อ cross-check กับ JS ที่แก้ในโดเมน `V_GS`) → **14 / 14 PASS**
- Self-test ในหน้าเว็บ (`web/selftest.js`) → **15 / 15 PASS**

---

## โครงสร้างไฟล์

```text
jfet-analysis/
├── README.md
├── main.py                        # Lab 05 CLI (คงไว้ ไม่แก้)
├── docs/
│   ├── ideas.md, design.md, validation.md   # เอกสาร Lab 05
│   ├── lab06_cases.md             # อ้างอิงกรณี EE01–EE09
│   └── lab06_validation.md        # หลักฐาน Lab 06 (สมการมือ/กราฟ/Sensitivity/Limits)
├── src/
│   ├── jfet_model.py, self_bias.py # โมเดล Lab 05 (คงไว้ ไม่แก้)
├── tests/
│   └── validate_lab06.py          # Python validator อิสระ
├── web/
│   ├── index.html, styles.css     # หน้า Web UI
│   ├── cases.js                   # ค่าตั้งต้น EE01–EE09 (single source of truth)
│   ├── fet_engine.js              # Engine คำนวณ DC Q-point (ไม่ใช้ DOM)
│   ├── schematic.js               # Schematic SVG แยก JFET / d-MOS / e-MOS
│   ├── graphs.js                  # Transfer×Bias Line + DC Drain Load Line
│   ├── selftest.js                # Self-test ในเบราว์เซอร์
│   └── app.js                     # Controller
└── outputs/
    ├── transfer_curve.png, calculator.html, report.html  # ผล Lab 05
    └── lab06_validation_report.md  # รายงานตรวจอิสระ Lab 06
```

---

## Lab 05 (ต้นฉบับ — ยังรันได้เหมือนเดิม)

โปรแกรม Python สำหรับวิเคราะห์ **N-channel JFET** (DC): Transfer Characteristic (Shockley) และ Self-Bias Q-point พร้อมตรวจช่วงใช้งานโมเดล  
> Scope ของ Lab 05: CLI + plot (matplotlib) เท่านั้น ไม่ใช้เว็บ/Flask/ngspice

**Requirements:** Python 3.x, `matplotlib`
```bash
python -m pip install matplotlib
python main.py
```
ผลรันจริงตรงกับ `docs/validation.md` (กรณี J1–J6): J4 `VDD=15 V` → `status=valid`, `I_DQ=2.0 mA, V_GSQ=−2.0 V, V_DS=9.0 V`; J5 `VDD=6 V` → `warning_model_not_applicable` (`V_DS=0 < V_GS−V_P=2 V`)

### ข้อจำกัดของโมเดล Lab 05
- รองรับ N-channel JFET เท่านั้น และกำหนด `V_P < 0`; ใช้ Shockley เฉพาะ `V_P ≤ V_GS ≤ 0`
- `V_GS ≤ V_P` → cutoff; `V_GS > 0` อยู่นอกโมเดล
- Q เชื่อถือได้เมื่อ `V_DS ≥ V_GS − V_P` เท่านั้น หากไม่ผ่านจะแสดง `warning_model_not_applicable`
