# Lab 06 — Engineering Validation & Evidence

เอกสารหลักฐานการตรวจสอบความถูกต้องทางวิศวกรรมอิเล็กทรอนิกส์ของ **FET Bias & Q-Point Analyzer**  
ผล `Observed` มาจากการรันจริง 2 ทางอิสระก่อนกัน:
1. **Web UI** (`web/index.html`) — รันในเบราว์เซอร์ กดปุ่ม **รัน Self-test** → `15 / 15 PASS`
2. **Python validator** (`py -3 tests/validate_lab06.py`) — แก้สมการในโดเมน `I_D` (คนละพารามิเตอร์กับ `web/fet_engine.js` ที่แก้ในโดเมน `V_GS`) → `14 / 14 PASS` บันทึกไว้ที่ `outputs/lab06_validation_report.md`

หน่วยทั้งหมด: **V, kΩ, mA** (`mA × kΩ = V`), e-MOSFET ใช้ `K` ใน **mA/V²**

---

## 1) Coverage — EE01–EE09 (ผลรันจริงจาก Web UI)

| Case | Device · Bias | สถานะ | I_DQ (mA) | V_GSQ (V) | V_DSQ (V) | V_G (V) | V_S (V) | V_D (V) | V_DS ≥ V_GS − V_off |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| EE01 | JFET · Fixed | valid | 2.000000 | −2.000000 | 11.000000 | −2.000 | 0.000 | 11.000 | 11.000 ≥ 2.000 ✓ |
| EE02 | JFET · Self | valid | 2.000000 | −2.000000 | 9.000000 | 0.000 | 2.000 | 11.000 | 9.000 ≥ 2.000 ✓ |
| EE03 | JFET · Divider | valid | 4.127017 | −1.127017 | 6.745967 | 3.000 | 4.127 | 10.873 | 6.746 ≥ 2.873 ✓ |
| EE04 | d-MOSFET · Fixed | valid | 12.500000 | +1.000000 | 8.750000 | 1.000 | 0.000 | 8.750 | 8.750 ≥ 5.000 ✓ |
| EE05 | d-MOSFET · Self | valid | 2.000000 | −2.000000 | 12.000000 | 0.000 | 2.000 | 14.000 | 12.000 ≥ 2.000 ✓ |
| EE06 | d-MOSFET · Divider | valid | 11.266028 | +0.746794 | 7.113780 | 3.000 | 2.253 | 9.367 | 7.114 ≥ 4.747 ✓ |
| EE07 | e-MOSFET · Fixed | valid | 4.000000 | +4.000000 | 7.000000 | 4.000 | 0.000 | 7.000 | 7.000 ≥ 2.000 ✓ |
| EE08 | e-MOSFET · Divider | valid | 2.000000 | +4.000000 | 10.000000 | 5.000 | 1.000 | 11.000 | 10.000 ≥ 2.000 ✓ |
| EE09 | e-MOSFET · Feedback | valid | 4.000000 | +4.000000 | 4.000000 | 4.000 | 0.000 | 4.000 | 4.000 ≥ 2.000 ✓ |

ค่า EE01 และ EE05 เลือกจากค่าตัวอย่างในวิชา/อ้างอิง EE02–EE04 โดยรักษาเงื่อนไขของวงจร:
- EE01: `V_G = −2 V` อยู่ในช่วง `V_P ≤ V_GS ≤ 0` ของ JFET และ `R_S = 0`
- EE05: ใช้ชุดค่าเดียวกับ EE02 แต่เปลี่ยน `R_D = 0.5 kΩ` ตาม EE04 → จุดตัดเดียวกัน `V_GS = −2 V, I_D = 2 mA` และผ่าน Region

---

## 2) Equation Consistency — ตรวจสมการมืออย่างน้อย 3 ชนิด

### 2.1 JFET · Self-Bias (EE02) — Shockley ∩ Bias Line
`VDD=15, RD=2, RS=1, IDSS=8, VP=−4`

สมการอุปกรณ์: `I_D = 8(1 − V_GS/(−4))² = 8(1 + V_GS/4)²`  
สมการไบอัส: `V_GS = −I_D·1` ⟺ `I_D = −V_GS`

ให้ `x = −V_GS ≥ 0`: `x = 8(1 − x/4)² = 8 − 4x + 0.5x²`  
→ `0.5x² − 5x + 8 = 0` → `x² − 10x + 16 = 0` → `x = 2 หรือ 8`

- `x = 8` → `V_GS = −8 V < V_P = −4 V` **ตัดทิ้ง** (นอกช่วง Shockley / Cutoff)
- `x = 2` → `V_GSQ = −2 V, I_DQ = 2 mA` ✓ (ตรวจ: `8(1 − (−2)/(−4))² = 8(0.5)² = 2 mA`)

Node voltages: `V_S = 2×1 = 2 V`, `V_D = 15 − 2×2 = 11 V`, `V_DS = 11 − 2 = 9 V`  
Region: `V_DS = 9 ≥ V_GS − V_P = −2 − (−4) = 2 V` → ผ่าน  
**Observed:** `I_DQ=2.000000, V_GSQ=−2.000000, V_DSQ=9.000000` → ตรงทุกค่า

### 2.2 d-MOSFET · Voltage-Divider (EE06) — V_GS บวกด้วย Divider + R_S
`VDD=15, RD=0.5, RS=0.2, R1=400, R2=100, IDSS=8, VP=−4`

`V_G = 15·100/(400+100) = 3 V` ; `V_GS = 3 − 0.2 I_D` ⟺ `I_D = (3 − V_GS)/0.2 = 15 − 5V_GS`

จุดตัด Shockley: `8(1 + V_GS/4)² = 15 − 5V_GS`  
→ `8 + 4V_GS + 0.5V_GS² = 15 − 5V_GS` → `0.5V_GS² + 9V_GS − 7 = 0` → `V_GS² + 18V_GS − 14 = 0`  
→ `V_GS = −9 ± √95 = 0.746794 V หรือ −18.746794 V`

- `−18.747 V < V_P = −4 V` **ตัดทิ้ง**
- `V_GSQ = +0.746794 V` → `I_DQ = 15 − 5(0.746794) = 11.266028 mA`  
  ตรวจ Shockley: `8(1 + 0.746794/4)² = 11.266028 mA` ✓ (d-MOSFET อนุญาต `V_GS > 0`)

`V_S = 11.266028×0.2 = 2.253206 V`, `V_D = 15 − 11.266028×0.5 = 9.366986 V`, `V_DS = 7.113780 V`  
Region: `7.1138 ≥ 0.7468 − (−4) = 4.7468 V` → ผ่าน  
**Observed:** `I_DQ=11.266028, V_GSQ=0.746794, V_DSQ=7.113780` → ตรงทุกค่า

### 2.3 e-MOSFET · Voltage-Divider (EE08) — Square-law + เลือก Physical Root
`VDD=15, RD=2, RS=0.5, R1=200, R2=100, VT=2, K=0.5`

`V_G = 15·100/(200+100) = 5 V` ; `V_GS = 5 − 0.5 I_D` ⟺ `I_D = 10 − 2V_GS`

จุดตัด Square-law: `0.5(V_GS − 2)² = 10 − 2V_GS`  
→ `0.5V_GS² − 2V_GS + 2 = 10 − 2V_GS` → `0.5V_GS² = 8` → `V_GS = ±4 V`

- `V_GS = −4 V ≤ V_T = 2 V` **ตัดทิ้ง** (อุปกรณ์ Cutoff ไม่ใช้สมการ Square-law)
- `V_GSQ = +4 V` → `I_DQ = 0.5(4 − 2)² = 2 mA` และ `10 − 2(4) = 2 mA` ✓

`V_S = 2×0.5 = 1 V`, `V_D = 15 − 2×2 = 11 V`, `V_DS = 10 V`  
Region: `10 ≥ V_GS − V_T = 2 V` → ผ่าน  
**Observed:** `I_DQ=2.000000, V_GSQ=4.000000, V_DSQ=10.000000` → ตรงทุกค่า

### 2.4 e-MOSFET · Drain-to-Gate Feedback (EE09)
`VDD=12, RD=2, RS=0, VT=2, K=1` ; `I_G ≈ 0 → V_G ≈ V_D = 12 − 2I_D = V_GS`

`(V_GS − 2)² = (12 − V_GS)/2` → `V_GS² − 3.5V_GS − 2 = 0` → `V_GS = 4 V หรือ −0.5 V`  
ตัด `−0.5 V ≤ V_T` ทิ้ง → `V_GSQ = V_G = V_D = 4 V`, `I_DQ = (4−2)² = 4 mA`, `V_DS = 4 V ≥ 2 V` ✓

---

## 3) Graphical Q-point Consistency (ER-04)

| กรณี | จุดตัดบนกราฟ A `(V_GSQ, I_DQ)` | จุด Q บนกราฟ B `(V_DSQ, I_DQ)` | ตรวจสมการกราฟ |
|---|---|---|---|
| EE02 | `(−2 V, 2 mA)` | `(9 V, 2 mA)` | `V_DS = 15 − (2+1)·2 = 9` ✓ |
| EE03 | `(−1.127 V, 4.127 mA)` | `(6.746 V, 4.127 mA)` | `V_DS = 15 − (1+1)·4.127 = 6.746` ✓ |
| EE06 | `(+0.747 V, 11.266 mA)` | `(7.114 V, 11.266 mA)` | `V_DS = 15 − (0.5+0.2)·11.266 = 7.114` ✓ |
| EE08 | `(+4 V, 2 mA)` | `(10 V, 2 mA)` | `V_DS = 15 − (2+0.5)·2 = 10` ✓ |
| EE09 | `(+4 V, 4 mA)` | `(4 V, 4 mA)` | `V_DS = 12 − 2·4 = 4` ✓ |

กราฟ A วาด Device Transfer กับ Bias Line **บนแกน `V_GS–I_D` เดียวกัน**; กราฟ B วาดเฉพาะ **DC Drain Load Line** บนแกน `V_DS–I_D` พร้อมเส้นขอบเขต Saturation ไม่ได้นำ Shockley ไปตัดกับ Drain Load Line บนแกนคนละชุด

---

## 4) Sensitivity — ปรับค่าแล้ว Q/กราฟเปลี่ยนตามสมการ (ER-01)

| การเปลี่ยน | ผลที่สังเกต (Observed) | คำอธิบายทางวิศวกรรม |
|---|---|---|
| EE02: `R_S` 1 → 1.5 kΩ | `I_DQ` 2.0000 → **1.5086 mA**, `V_GSQ` −2.0000 → **−2.2630 V**, `V_DSQ` 9.000 → 9.720 V | Bias Line `I_D = −V_GS/R_S` มีความชันน้อยลง (แบนลง) จุดตัดเลื่อนไปทาง `V_GS` มากลบและ `I_D` ลดลง; `V_S` เพิ่มขึ้นจน `V_DS` สูงขึ้นด้วย |
| EE07: `V_G` 4 → 1.5 V | `valid` → **cutoff**, `I_DQ = 0 mA`, `V_DSQ = 15 V` | `V_GS = 1.5 V ≤ V_T = 2 V` อุปกรณ์ปิด Square-law ใช้ไม่ได้ ต้องรายงาน Cutoff |
| EE08: `R₁` 200 → 1000 kΩ | `valid` → **cutoff**, `V_G = 1.364 V ≤ V_T = 2 V` | Divider ไม่สร้างแรงดัน Gate สูงพอเปิด e-MOSFET |
| EE02: `V_DD` 15 → 6 V | `valid` → **warning_model_not_applicable**, `V_DSQ = 0 V` | จุดตัด Transfer/Bias เดิมยังอยู่ที่ `(−2 V, 2 mA)` แต่ Load Line เลื่อนลงจน `V_DS = 0 < V_GS − V_P = 2 V` แบบจำลอง Saturation ไม่ครอบคลุม |

---

## 5) Model Limits & Status (ER-02)

| กรณีทดสอบ | Status ที่ระบบแสดง | เหตุผลทางวิศวกรรม / พฤติกรรมของระบบ |
|---|---|---|
| EE07 `V_G = 1.5 V` (`V_GS ≤ V_T`) | `cutoff` | แสดง `I_DQ = 0`, `V_DSQ = V_DD` พร้อมเหตุผล Threshold |
| EE04 `V_G = −5 V` (`V_GS ≤ V_P`) | `cutoff` | d-MOSFET เข้าโหมด Cutoff ใช้ Shockley ต่อไม่ได้ |
| EE02 `V_DD = 6 V` | `warning_model_not_applicable` | `V_DS = 0 < 2 V`; Q บนกราฟแสดงเป็นวงกลมส้ม `[ไม่รับรอง]` และข้อความเตือน |
| EE01 `V_G = +1 V` (JFET) | `invalid_input` | `V_GS > 0` ทำให้ Gate ไบอัสไปข้างหน้า อยู่นอกแบบจำลอง Shockley ของแลบนี้; **ล้างค่า Q เดิมทันที** |
| EE02 `V_P = +4 V` | `invalid_input` | ผิดนิยาม `V_P = V_GS(off) < 0` ของ N-channel; **ไม่แสดงผลเก่า** |
| EE08 `R₁ = 0` | `invalid_input` | Divider ต้องมี `R₁, R₂ > 0`; **ตาราง Q แสดง `—` ทั้งหมด** |

รายการตรวจทั้งหมดกดปุ่ม **รัน Self-test** ในหน้าเว็บได้ (15 รายการ: EE01–EE09 + Residual + Sensitivity + Cutoff/Region/Invalid)

---

## 6) แนวทางตีความคำถามสรุปการเรียนรู้ (ข้อ 10 ของใบงาน)

1. **จุดตัด Transfer × Bias Line ให้ผลอะไร?**  
   คือจุดที่กระแสที่อุปกรณ์ต้องการ (`I_D(V_GS)`) เท่ากับกระแสที่วงจรไบอัสบังคับ (`I_D = (A − V_GS)/B`) พร้อมกัน จึงได้ `(V_GSQ, I_DQ)` ที่เป็นไปได้ทั้งสองสมการ
2. **เหตุใด e-MOSFET ต้องพิจารณา `V_T` ต่างจาก JFET?**  
   JFET/d-MOSFET เป็นอุปกรณ์ Depletion ที่นำกระแสที่ `V_GS = 0` และปิดที่ `V_GS ≤ V_P < 0` ส่วน e-MOSFET เป็น Normally-off ต้อง `V_GS > V_T > 0` จึงใช้ Square-law `K(V_GS − V_T)²` และต้องออกแบบ Gate Bias ให้สูงกว่า `V_T`
3. **การเปลี่ยน `R_S` ส่งผลต่อเส้น Bias และ Q อย่างไร?**  
   `V_GS = V_G − I_D R_S` → ความชันของเส้น Bias ในกราฟ `I_D–V_GS` คือ `−1/R_S`; เพิ่ม `R_S` ทำให้เส้นแบนลง เกิด Self-bias ที่ `V_GS` มากลบขึ้น `I_DQ` ลดลง และ `V_DSQ` สูงขึ้น (DMY ตรงกับ Sensitivity ในข้อ 4)
4. **Feedback Bias ต่างจาก Self-Bias อย่างไร?**  
   Self-Bias ใช้ `R_S` ที่ Source กับ Gate อ้างกราวด์ (`V_GS = −I_D R_S`) ส่วน Drain-to-Gate Feedback ต่อ `R_G` จาก Drain ไป Gate ทำให้ `V_G ≈ V_D = V_DD − I_D R_D` (เมื่อ `I_G ≈ 0`) และ `V_GS` สัมพันธ์กับกระแส Drain ผ่านแรงดันตกบน `R_D` ไม่ใช่ผ่าน `R_S`
5. **เหตุใดผลจากสมการเดียวอาจไม่ใช่ Q ที่ใช้ได้จริง?**  
   เพราะสมการ Transfer ใช้สมมติฐาน Saturation (`V_DS ≥ V_GS − V_off`); ถ้า Load Line ทำให้ `V_DS` ต่ำกว่านั้น อุปกรณ์อยู่ในโหมด Ohmic/Triode และแบบจำลองที่ใช้ไม่ครอบคลุม อีกทั้งรากของสมการกำลังสองอาจมี 2 ค่าที่รากหนึ่งอยู่นอกช่วงฟิสิกส์ (`V_GS ≤ V_P` หรือ `≤ V_T`) จึงต้องตรวจ Physical Root และ Operating Region ทุกครั้ง

---

## 7) วิธีทำซ้ำ (Reproduce)

1. เปิด `web/index.html` โดยตรงในเบราว์เซอร์ (ไม่ต้องรันเซิร์ฟเวอร์ ไม่ต้อง install dependency)
2. กดปุ่ม EE01–EE09 เพื่อตรวจ Coverage หรือปรับค่าพารามิเตอร์เพื่อดู Q/กราฟอัปเดตทันที
3. กด **รัน Self-test** ที่ด้านล่าง → ควรเห็น `15 / 15 PASS`
4. รันตรวจอิสระด้วย Python: `py -3 tests/validate_lab06.py` → `14 / 14 PASS` และอัปเดต `outputs/lab06_validation_report.md`
5. Lab 05 เดิมยังรันได้เหมือนเดิม: `py -3 main.py`
