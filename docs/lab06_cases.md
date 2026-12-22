# Lab 06 — Reference Cases & Coverage (EE01–EE09)

ไฟล์นี้สรุปขอบเขตและชุดค่าอ้างอิงจากใบงาน Lab 06 เพื่อใช้ตรวจสอบ Web UI  
**Single source of truth สำหรับค่าตั้งต้นคือ `web/cases.js`** (JSON literal ที่ทั้ง JavaScript และ `tests/validate_lab06.py` อ่านร่วมกัน)

## หน่วยและนิยาม (Unit Contract)

| หน่วย | ใช้กับ | หมายเหตุ |
|---|---|---|
| `V` | `V_DD, V_G, V_P, V_T, V_GS, V_D, V_S, V_DS` | อ้างอิงกราวด์ (Source/Supply return) ทุกแรงดัน |
| `kΩ` | `R_D, R_S, R_G, R₁, R₂` | `mA × kΩ = V` จึงแทนค่าตรง ๆ ได้โดยไม่แปลงหน่วย |
| `mA` | `I_DSS, I_DQ, I_D` | |
| `mA/V²` | `K` | ของ e-MOSFET Square-law |

`V_P = V_GS(off) < 0` สำหรับ N-channel JFET และ d-MOSFET; `V_T > 0` สำหรับ e-MOSFET

## ตารางความครอบคลุม (Device × Bias)

| รหัส | ชนิด FET | วงจรไบอัส | ค่าอ้างอิง (V, kΩ, mA) | สิ่งที่ต้องตรวจ |
|---|---|---|---|---|
| EE01 | JFET | Fixed Bias | `VDD=15; RD=2; RS=0; VG=−2; IDSS=8; VP=−4` | เลือกค่าเองจากวิชา; `V_GS = V_G` อยู่ในช่วง `V_P ≤ V_GS ≤ 0` |
| EE02 | JFET | Self-Bias | `VDD=15; RD=2; RS=1; IDSS=8; VP=−4` | เส้น Shockley ตัด Bias Line ที่ `(−2 V, 2 mA)`; Q อยู่บน Drain Load Line `V_DS = 15 − 3I_D` |
| EE03 | JFET | Voltage Divider | `VDD=15; RD=1; RS=1; R1=400; R2=100; IDSS=8; VP=−4` | `V_G = 3 V ≠ V_GSQ`; เลือก Physical Root ใน `[V_P, 0]` |
| EE04 | d-MOSFET | Fixed Bias | `VDD=15; RD=0.5; RS=0; VG=+1; IDSS=8; VP=−4` | d-MOSFET ทำงานที่ `V_GS > 0` ได้ภายใต้โมเดล Shockley |
| EE05 | d-MOSFET | Self-Bias | `VDD=15; RD=0.5; RS=1; IDSS=8; VP=−4` | เลือกค่าจาก EE02/EE04; `V_GS = −I_D·R_S` |
| EE06 | d-MOSFET | Voltage Divider | `VDD=15; RD=0.5; RS=0.2; R1=400; R2=100; IDSS=8; VP=−4` | `V_G = 3 V` ร่วมกับ `R_S`; ตรวจ Region |
| EE07 | e-MOSFET | Fixed Bias | `VDD=15; RD=2; RS=0; VT=2; K=1; VG=+4` | Square-law + Threshold; ลด `V_G < V_T` ต้องเป็น Cutoff |
| EE08 | e-MOSFET | Voltage Divider | `VDD=15; RD=2; RS=0.5; R1=200; R2=100; VT=2; K=0.5` | `V_G = 5 V`; ตัดรากที่ `V_GS ≤ V_T` ทิ้ง |
| EE09 | e-MOSFET | Drain-to-Gate Feedback | `VDD=12; RD=2; RS=0; VT=2; K=1; Gate–Drain ผ่าน R_G` | `I_G ≈ 0 → V_G ≈ V_D`; หา Q จาก Square-law ร่วมกับ Feedback Line |

**หมายเหตุการตีความวงจร**
- `Self-Bias` = Gate ผ่าน `R_G` ลงกราวด์ + `R_S` (ไม่ใช้กับ e-MOSFET ในแลบนี้เพราะไม่สร้าง `V_GS > V_T`)
- `Feedback Bias` = **Drain-to-Gate Feedback** ผ่าน `R_G` (ไม่ใช่คำเดียวกับ Self-Bias)
- `Fixed Bias` และ `Feedback Bias` ในชุดนี้ให้ `R_S = 0` (Source อ้างกราวด์) ตามสมการที่เรียน
- d-MOSFET Zero-Bias (`V_GS = 0`) เป็นกรณีพิเศษของ Fixed Bias ที่ทดสอบเพิ่มได้

## สมการที่ใช้ร่วมกันทุกกรณี

**สมการอุปกรณ์**
- JFET / d-MOSFET: `I_D = I_DSS(1 − V_GS/V_P)²` เมื่อ `V_GS ≥ V_P` (JFET จำกัด `V_GS ≤ 0`; d-MOSFET อนุญาต `V_GS > 0`); ถ้า `V_GS ≤ V_P` → Cutoff (`I_D = 0`)
- e-MOSFET: `I_D = K(V_GS − V_T)²` เมื่อ `V_GS > V_T`; ถ้า `V_GS ≤ V_T` → Cutoff (`I_D = 0`)

**สมการไบอัส (Bias Relation)**

| วงจร | ความสัมพันธ์ | รูปเส้นบนกราฟ Transfer |
|---|---|---|
| Fixed | `V_GS = V_G` | เส้นตั้งที่ `V_GS = V_G` |
| Self | `V_G ≈ 0, V_GS = −I_D·R_S` ⟺ `I_D = −V_GS/R_S` | เส้นทะลุจุดกำเนิด ความชัน `−1/R_S` |
| Divider | `V_G = V_DD·R₂/(R₁+R₂), V_GS = V_G − I_D·R_S` ⟺ `I_D = (V_G − V_GS)/R_S` | เส้นตัดแกน `I_D` ที่ `V_G/R_S` |
| Feedback | `V_G ≈ V_D = V_DD − I_D·R_D` ⟺ `I_D = (V_DD − V_GS)/R_D` | เส้นตัดแกน `I_D` ที่ `V_DD/R_D` |

**Node voltages และเงื่อนไข Operating Region**
- `V_S = I_D·R_S`, `V_D = V_DD − I_D·R_D`, `V_DS = V_D − V_S = V_DD − I_D(R_D + R_S)`
- JFET / d-MOSFET (Saturation): `V_DS ≥ V_GS − V_P`
- e-MOSFET (Saturation): `V_DS ≥ V_GS − V_T`
- ถ้าไม่ผ่านเงื่อนไข → `warning_model_not_applicable` (ห้ามยืนยันว่าเป็น Q-point ที่ใช้ได้)
