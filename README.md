# JFET Analyzer (Lab 05)

โปรแกรม Python สำหรับวิเคราะห์ **N-channel JFET** (DC) ตามโจทย์ Lab 05:
- Transfer Characteristic (Shockley model): คำนวณ `I_D` vs `V_GS` และสร้างกราฟ
- Self-Bias Q-point: คำนวณ `I_DQ, V_GSQ, V_S, V_D, V_DS` พร้อมตรวจช่วงใช้งานโมเดล

> Scope: CLI + plot (matplotlib) เท่านั้น ไม่ใช้เว็บ/Flask/ngspice

## Requirements
- Python 3.x
- `matplotlib` (สำหรับสร้างกราฟ PNG)

ตรวจสอบเวอร์ชัน:
```bash
python --version
```

ติดตั้ง matplotlib (ถ้ายังไม่มี):
```bash
python -m pip install matplotlib
```

## วิธีรัน
รันจากโฟลเดอร์โปรเจกต์ (`jfet-analysis`):

```bash
python main.py
```

โปรแกรมจะ:
1. คำนวณตัวอย่าง Transfer Curve (`I_DSS=8 mA, V_P=-4 V, V_GS=-4..0 V`)
2. คำนวณ Self-Bias Q-point กรณี J4 (valid) และ J5 (warning)
3. บันทึกกราฟที่ `outputs/transfer_curve.png`

## ตัวอย่าง Input (ค่าที่โปรแกรม demo ใช้)
- Transfer: `I_DSS=8 mA`, `V_P=-4 V`, `V_GS` ช่วง `-4 V` ถึง `0 V`
- Self-Bias J4: `V_DD=15 V, R_D=2 kΩ, R_S=1 kΩ, I_DSS=8 mA, V_P=-4 V`
- Self-Bias J5: `V_DD=6 V, R_D=2 kΩ, R_S=1 kΩ, I_DSS=8 mA, V_P=-4 V`

## ตัวอย่าง Output (สรุปจากการรันจริง)
- Transfer:
  - `V_GS=0 V -> I_D=8.0000 mA`
  - `V_GS=-2 V -> I_D=2.0000 mA`
  - `V_GS=-4 V -> I_D=0.0000 mA` (cutoff)
- Self-Bias J4 (`VDD=15V`): `status=valid`, `I_DQ=2.0 mA, V_GSQ=-2.0 V, V_S=2.0 V, V_D=11.0 V, V_DS=9.0 V`
- Self-Bias J5 (`VDD=6V`): `status=warning_model_not_applicable` เพราะ `V_DS=0.0 V` ไม่ผ่านเงื่อนไข saturation (`V_DS >= V_GS-V_P = 2.0 V`)

## โครงสร้างไฟล์
```text
jfet-analysis/
├── README.md
├── main.py
├── docs/
│   ├── ideas.md          # แนวคิดก่อนใช้ AI + AI review
│   ├── design.md         # requirements, contract, architecture
│   └── validation.md     # manual/observed validation cases
├── src/
│   ├── jfet_model.py     # Shockley transfer model + validation
│   └── self_bias.py      # self-bias solver + region/model checks
└── outputs/
    └── transfer_curve.png
```

## ข้อจำกัดของโมเดล (Model Limits)
- รองรับ N-channel JFET เท่านั้น และกำหนด `V_P < 0`
- ใช้ Shockley equation เฉพาะช่วง `V_P <= V_GS <= 0`
- `V_GS <= V_P` ถือเป็น cutoff (`I_D ≈ 0`)
- `V_GS > 0` อยู่นอกขอบเขตโมเดลของแลบนี้
- Q-point จะถือว่าเชื่อถือได้เมื่อผ่านเงื่อนไข `V_DS >= V_GS - V_P` (saturation/model assumption) เท่านั้น
- ถ้าไม่ผ่านเงื่อนไข โปรแกรมจะแสดง `warning_model_not_applicable` แทนการรายงาน success ปลอม

## Validation
ดูรายละเอียดการตรวจสอบใน `docs/validation.md` (กรณี J1–J6, มีการคำนวณมือสำหรับ Transfer และ Self-Bias และผลรันจริง)
