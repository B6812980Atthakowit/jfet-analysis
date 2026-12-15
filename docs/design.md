# Lab 05 Design — JFET Analyzer (N-channel, Self-Bias)

## 1) Problem Statement
นักศึกษาวิศวกรรมไฟฟ้าต้องการเครื่องมือ Python สำหรับวิเคราะห์ N-channel JFET ในหัวข้อ DC Transfer Characteristic และวงจร Self-Bias เพื่อคำนวณค่าที่ตรวจสอบย้อนกลับได้ (จากสมการมือ) ลดความผิดพลาดเรื่องหน่วย/ช่วงการใช้งานของโมเดล และเห็นผลกระทบของพารามิเตอร์ต่อกราฟและจุดทำงาน Q-point ได้อย่างชัดเจน

## 2) Scope

### In-Scope (ทำใน Lab 5)
- N-channel JFET 1 ตัว
- DC Transfer Characteristic ด้วยสมการ Shockley
- DC Self-Bias (gate grounded ผ่าน RG, source มี RS)
- คำนวณและแสดง `I_DQ`, `V_GSQ`, `V_DS`, `V_D`, `V_S`
- ตรวจช่วงใช้งานโมเดลและแสดง Warning/Invalid/Cutoff
- แสดงกราฟ `I_D (mA)` vs `V_GS (V)` และตาราง/ผลลัพธ์ใน CLI

### Out-of-Scope
- AC small-signal analysis, gain, frequency response
- MOSFET/BJT/อุปกรณ์ชนิดอื่น
- Web app/Flask/GUI/Desktop GUI
- ngspice/SPICE simulation
- Playwright/automated browser test
- ฐานข้อมูล/ระบบผู้ใช้หลายคน

## 3) Functional Requirements (FR)

- **FR-01 Transfer Calculation:** โปรแกรมต้องรับ `I_DSS` (mA), `V_P` (V, ค่าลบ), และช่วง `V_GS` (V) แล้วคำนวณค่า `I_D` ตามสมการ Shockley ในช่วงที่โมเดลใช้ได้ เพื่อสร้างชุดข้อมูลสำหรับกราฟ Transfer
- **FR-02 Transfer Plot/Output:** โปรแกรมต้องแสดงผลข้อมูล Transfer และสร้างกราฟ `I_D (mA)` vs `V_GS (V)` พร้อมแกนและหน่วยชัดเจน โดยครอบคลุมช่วงจาก `V_P` ถึง `0 V`
- **FR-03 Self-Bias Q-Point Solver:** โปรแกรมต้องรับ `V_DD` (V), `R_D` (kΩ), `R_S` (kΩ), `I_DSS` (mA), `V_P` (V) แล้วคำนวณ Q-point (`I_DQ`, `V_GSQ`, `V_DS`, `V_D`, `V_S`) โดยใช้ความสัมพันธ์ `V_GS = -I_D * R_S`
- **FR-04 Model Validity/Region Check:** โปรแกรมต้องตรวจความถูกต้องของ input และช่วงการทำงาน (เช่น `V_P < 0`, cutoff, saturation condition) แล้วแสดงสถานะ `Valid`, `Cutoff`, `Invalid Input`, หรือ `Warning` ตามกรณี

## 4) Non-Functional Requirements (NFR)

- **NFR-01 Unit Consistency & Clarity:** ทุก input/output ต้องระบุหน่วยชัดเจน และใช้ระบบหน่วยสอดคล้องกัน (`mA, kΩ, V`) ตลอดการคำนวณ/แสดงผล
- **NFR-02 Reproducibility:** ผู้ใช้สามารถรันโปรแกรมซ้ำด้วยคำสั่งที่ระบุใน README และได้ผลลัพธ์รูปแบบเดิมเมื่อใช้ input เดิม
- **NFR-03 Safe Failure:** เมื่อ input ไม่ถูกต้องหรืออยู่นอกช่วงโมเดล โปรแกรมต้องไม่แสดงผลลัพธ์ผิดพลาดเป็นความสำเร็จเงียบ ๆ แต่ต้องแสดงข้อความ/สถานะที่เหมาะสม

## 5) Acceptance Criteria (Input → Expected Behavior)

- **AC-01 (J1 Transfer @ VGS=0):** Input `I_DSS=8 mA`, `V_P=-4 V`, `V_GS=0 V` → Expected: `I_D = 8.0 mA` (ต้องเท่ากับ `I_DSS`)
- **AC-02 (J2 Cutoff @ VGS=VP):** Input `I_DSS=8 mA`, `V_P=-4 V`, `V_GS=-4 V` → Expected: `I_D = 0.0 mA` (หรือเข้าใกล้ศูนย์ตามโมเดล cutoff)
- **AC-03 (J3 Transfer @ VGS=-2V):** Input `I_DSS=8 mA`, `V_P=-4 V`, `V_GS=-2 V` → Expected: `I_D = 2.0 mA` ตาม Shockley `8*(1 - (-2/-4))^2 = 8*(0.5)^2`
- **AC-04 (J4 Self-Bias valid case):** Input `V_DD=15 V`, `R_D=2 kΩ`, `R_S=1 kΩ`, `I_DSS=8 mA`, `V_P=-4 V` → Expected: ได้ Q-point ที่ฟิสิกส์สมเหตุสมผล (`V_P <= V_GS <= 0`) โดยคำนวณได้ประมาณ `I_DQ=2.0 mA`, `V_GSQ=-2.0 V`, `V_D=11.0 V`, `V_S=2.0 V`, `V_DS=9.0 V` และผ่านเงื่อนไข saturation
- **AC-05 (J5 Model warning case):** Input เดิมกับ J4 แต่ `V_DD=6 V` → Expected: โปรแกรมต้องประเมินเงื่อนไขโมเดล/operating region แล้วแสดง `Warning` หากไม่ผ่าน saturation (ไม่รายงานเป็น Q-point ที่เชื่อถือได้โดยไม่มีคำเตือน)
- **AC-06 (J6 Invalid input/model limit):** Input เช่น `V_P=+4 V` หรือ `V_GS=+1 V` (เกินขอบเขตแลบ) → Expected: โปรแกรมปฏิเสธ input/แจ้งข้อจำกัดโมเดล พร้อมข้อความชัดเจนและไม่คำนวณผลแบบผิดบริบท

## 6) Input / Output Contract

### 6.1 หน่วยและระบบที่ใช้
- ใช้ระบบหน่วยเดียว: **mA, kΩ, V**
- เหตุผล: `mA * kΩ = V` (สอดคล้องและลดการแปลงหน่วย)
- ภายในฟังก์ชันคำนวณจะใช้ตัวเลขตามหน่วยนี้โดยตรง (ไม่ผสม A/Ω กับ mA/kΩ)

### 6.2 Inputs

| ชื่อ | ความหมาย | หน่วย | เงื่อนไข/ช่วงที่รับ | หมายเหตุ |
|---|---|---:|---|---|
| `I_DSS` | Drain current at `V_GS=0` | mA | `I_DSS > 0` | ค่าจาก datasheet/โจทย์ |
| `V_P` | Pinch-off voltage (`V_GS(off)`) | V | `V_P < 0` | สำหรับ N-channel ตามนิยามแลบ |
| `V_GS` | Gate-to-source voltage | V | โดยทั่วไป `V_P <= V_GS <= 0` สำหรับการคำนวณ Shockley | `V_GS < V_P` = cutoff, `V_GS > 0` = นอกขอบเขต |
| `V_DD` | Drain supply voltage | V | `V_DD > 0` | Self-bias |
| `R_D` | Drain resistor | kΩ | `R_D >= 0` | ใช้ kΩ |
| `R_S` | Source resistor | kΩ | `R_S > 0` สำหรับ self-bias solver นี้ | ต้องมี RS เพื่อสร้าง bias |
| `V_GS_start`, `V_GS_stop`, `step` | ช่วงกวาดกราฟ | V | `start <= stop`, `step > 0` | ใช้สร้าง transfer curve points |

### 6.3 Outputs

| ชื่อ | ความหมาย | หน่วย | เงื่อนไข |
|---|---|---:|---|
| `I_D` | Drain current (transfer point) | mA | คืนค่าเมื่อ input valid |
| `transfer_points` | รายการจุด (`V_GS`, `I_D`) | V, mA | ใช้พล็อตกราฟ/แสดงตาราง |
| `I_DQ` | Quiescent drain current | mA | เฉพาะกรณีหา Q-point ได้ |
| `V_GSQ` | Quiescent gate-source voltage | V | ต้องอยู่ช่วง `V_P <= V_GSQ <= 0` |
| `V_S` | Source voltage | V | `V_S = I_DQ * R_S` |
| `V_D` | Drain voltage | V | `V_D = V_DD - I_DQ * R_D` |
| `V_DS` | Drain-source voltage | V | `V_DS = V_D - V_S` |
| `status` | สถานะผลลัพธ์ | - | `valid`, `cutoff`, `invalid_input`, `warning_model_not_applicable` |
| `message` | คำอธิบายสถานะ | - | สั้น ชัดเจน ระบุสาเหตุ |

### 6.4 พฤติกรรมกรณีผิดปกติ (Error/Warning Behavior)
- **Invalid Input:** ค่าไม่อยู่ในช่วงที่กำหนด (เช่น `V_P >= 0`, `I_DSS <= 0`, `R_S <= 0`, `V_DD <= 0`) → คืนสถานะ `invalid_input` พร้อม message และไม่สร้างผลลัพธ์เท็จ
- **Out of Model Scope (Transfer):** `V_GS > 0` → `invalid_input`/model limit message (ไม่ใช้สมการ Shockley ต่อ)
- **Cutoff:** `V_GS <= V_P` → `I_D = 0 mA` (หรือผล cutoff ตามนิยาม) พร้อมสถานะ `cutoff`
- **No Physical Q-Point / Model Not Applicable:** หากไม่พบคำตอบในช่วงฟิสิกส์ หรือ `V_DS < V_GS - V_P` → คืน `warning_model_not_applicable` พร้อมค่าเท่าที่คำนวณได้สำหรับตรวจสอบ และห้ามสรุปว่าเป็น Q-point ที่เชื่อถือได้

## 7) สมการอ้างอิงที่ใช้ในโปรแกรม (Design Reference)

### Transfer Characteristic (Shockley)
- `I_D = I_DSS * (1 - V_GS / V_P)^2` สำหรับ `V_P <= V_GS <= 0`
- `I_D = 0` สำหรับ `V_GS <= V_P` (cutoff)
- `V_GS > 0` นอกขอบเขตของแลบนี้

### Self-Bias DC (N-channel JFET)
- `V_G ≈ 0` (เพราะ `I_G ≈ 0`, gate ผ่าน `R_G` ลงกราวด์)
- `V_S = I_D * R_S`
- `V_GS = V_G - V_S = -I_D * R_S`
- `V_D = V_DD - I_D * R_D`
- `V_DS = V_D - V_S = V_DD - I_D * (R_D + R_S)`

### เงื่อนไขตรวจสอบผล
- Physical root: `V_P <= V_GS <= 0`
- Saturation check (ideal model): `V_DS >= V_GS - V_P`

## 8) Architecture / Data Flow

```mermaid
flowchart TD
    A[User Inputs<br/>CLI arguments / default demo values<br/>IDSS, VP, VGS range, VDD, RD, RS] --> B[Validate Inputs & Units<br/>check ranges, unit contract mA,kOhm,V]
    B -->|invalid| X[Status + Message<br/>invalid_input / model limit]
    B -->|valid| C[Transfer Model<br/>jfet_model.py<br/>Shockley equation / cutoff]
    B -->|valid| D[Self-Bias Solver<br/>self_bias.py<br/>VGS = -ID*RS, bisection, region check]
    C --> E[Transfer Data + Plot<br/>table points + ID vs VGS curve]
    D --> F[Q-point Result<br/>IDQ, VGSQ, VD, VS, VDS]
    D --> G{Saturation / Model Check<br/>VDS >= VGS - VP ?}
    G -->|pass| H[Status: valid]
    G -->|fail| I[Status: warning_model_not_applicable]
    E --> J[CLI Output / PNG Plot<br/>outputs/transfer_curve.png]
    F --> J
    H --> J
    I --> J
    X --> J
```

### คำอธิบายโมดูล (Module Responsibilities)

| โมดูล/ไฟล์ | หน้าที่ | Input | Output |
|---|---|---|---|
| `src/jfet_model.py` | คำนวณ Transfer Characteristic ตาม Shockley, ตรวจช่วง `V_P <= V_GS <= 0`, จัดการ cutoff/invalid, สร้างจุดข้อมูลกราฟ | `I_DSS, V_P, V_GS` หรือช่วงกวาด | `I_D` (mA), list จุด transfer, status/message |
| `src/self_bias.py` | คำนวณ Q-point วงจร self-bias, หารากทางฟิสิกส์, ตรวจ saturation/model applicability | `V_DD, R_D, R_S, I_DSS, V_P` | `I_DQ,V_GSQ,V_S,V_D,V_DS`, status/message |
| `main.py` | จุดรัน CLI: รับ/กำหนดค่าตัวอย่าง, เรียกโมดูลคำนวณ, พิมพ์ผล, สร้างกราฟ PNG | ค่าพารามิเตอร์ (หรือค่า default) | ผลลัพธ์บน terminal + `outputs/transfer_curve.png` |
| `docs/validation.md` | บันทึกการตรวจสอบด้วยกรณีอ้างอิง (manual vs observed) | ผลรันจริง + การคำนวณมือ | ตาราง PASS/FAIL และข้อสังเกต |

### Design Decision (เหตุผลการออกแบบ)
- แยก `jfet_model.py` กับ `self_bias.py` เพื่อให้ทดสอบ/ตรวจสมการแต่ละส่วนได้อิสระ (ตรงกับแนวทางแลบ: ทำ Transfer ก่อน แล้วค่อยเพิ่ม Self-Bias)
- ใช้ CLI + matplotlib เพราะทำได้เร็วในคาบ 3 ชั่วโมง และตรง scope (ไม่ใช้เว็บ)
- ใช้สถานะผลลัพธ์ชัดเจน (`valid/cutoff/invalid_input/warning_model_not_applicable`) เพื่อไม่ให้ผลผิดถูกสื่อว่าเป็นคำตอบที่เชื่อถือได้

## 9) Design Review / Approval
Design reviewed and approved by me: **(รอนักศึกษาตรวจและยืนยันก่อนเริ่มเขียนโค้ด)**  
เหตุผลที่เลือกแบบนี้: แยกโมดูลคำนวณชัดเจน ตรวจหน่วย/ช่วงโมเดลได้ และครอบคลุม deliverable ของแลบโดยไม่เกิน scope 3 ชั่วโมง
