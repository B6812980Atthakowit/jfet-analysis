# Validation — JFET Analyzer (Lab 05)

เอกสารนี้บันทึกการตรวจสอบผลจากโปรแกรมเทียบกับการคำนวณอ้างอิง (สมการมือ)  
ผล `Observed` มาจากการรันจริงด้วยคำสั่ง `python main.py` ใน repo นี้

## กรณีทดสอบ (อย่างน้อย 4 cases)

| Case | Input / เงื่อนไข | Expected (คำนวณอ้างอิง) | Observed (จากโปรแกรม) | PASS/FAIL |
|---|---|---|---|---|
| J1 (Transfer) | `I_DSS=8 mA, V_P=-4 V, V_GS=0 V` | ที่ `V_GS=0` ต้องได้ `I_D = I_DSS = 8.0 mA` | `I_D = 8.0000 mA`, `status=valid` | PASS |
| J2 (Cutoff) | `I_DSS=8 mA, V_P=-4 V, V_GS=V_P=-4 V` | ที่ cutoff (`V_GS <= V_P`) ต้องได้ `I_D ≈ 0 mA` | `I_D = 0.0000 mA`, `status=cutoff` | PASS |
| J3 (Transfer) | `I_DSS=8 mA, V_P=-4 V, V_GS=-2 V` | `I_D = 8*(1 - (-2/-4))^2 = 8*(0.5)^2 = 2.0 mA` | `I_D = 2.0000 mA`, `status=valid` | PASS |
| J4 (Self-Bias valid) | `V_DD=15 V, R_D=2 kΩ, R_S=1 kΩ, I_DSS=8 mA, V_P=-4 V` | ได้ Q-point ในช่วงฟิสิกส์: `I_DQ=2.0 mA, V_GSQ=-2.0 V, V_S=2.0 V, V_D=11.0 V, V_DS=9.0 V` และผ่าน saturation (`V_DS >= V_GS-V_P = 2V`) | `status=valid`, `I_DQ=2.000000 mA, V_GSQ=-2.000000 V, V_S=2.000000 V, V_D=11.000000 V, V_DS=9.000000 V`, `saturation_condition=True` | PASS |
| J5 (Warning / model not applicable) | เหมือน J4 แต่ `V_DD=6 V` | จุดตัดสมการยังให้ `I_DQ=2.0 mA, V_GSQ=-2.0 V` แต่ `V_DS = 6 - 2*(2+1)=0 V` ซึ่งน้อยกว่า `V_GS-V_P = 2 V` ดังนั้นต้องเตือนว่าโมเดลไม่ครอบคลุม | `status=warning_model_not_applicable`, `I_DQ=2.000000 mA, V_GSQ=-2.000000 V, V_DS=0.000000 V`, `saturation_condition=False` (limit 2.0V), มีข้อความ warning | PASS |
| J6 (Invalid input) | `V_P=+4 V` (ผิดนิยาม N-channel ในแลบนี้) หรือ `V_GS=+1 V` | โปรแกรมต้องปฏิเสธ/แจ้งข้อจำกัดโมเดล ไม่คำนวณต่อแบบผิดบริบท | ตรวจโดยฟังก์ชัน: `V_P=+4` → `invalid_input` ("V_P must be negative..."); `V_GS=+1` → `invalid_input` ("V_GS > 0 is outside...") | PASS |

## วิธีคำนวณอ้างอิง (Manual Reference)

### 1) Transfer case (J3) — Shockley equation
สูตร: `I_D = I_DSS * (1 - V_GS/V_P)^2` สำหรับ `V_P <= V_GS <= 0`

แทนค่า: `I_DSS=8 mA, V_P=-4 V, V_GS=-2 V`
- `V_GS/V_P = (-2)/(-4) = 0.5`
- `1 - V_GS/V_P = 1 - 0.5 = 0.5`
- `(0.5)^2 = 0.25`
- `I_D = 8 * 0.25 = 2.0 mA`

ผลลัพธ์ที่คาด: `I_D = 2.0 mA` ตรงกับโปรแกรม (`2.0000 mA`)

### 2) Self-bias case (J4) — Q-point + saturation check
สมการ self-bias:
- `V_GS = -I_D * R_S`
- `I_D = I_DSS * (1 - V_GS/V_P)^2`
- `V_D = V_DD - I_D*R_D`
- `V_S = I_D*R_S`
- `V_DS = V_DD - I_D*(R_D + R_S)`

แทนค่า: `V_DD=15 V, R_D=2 kΩ, R_S=1 kΩ, I_DSS=8 mA, V_P=-4 V` (หน่วย mA*kΩ = V)

ให้ `x = I_D` (mA), จาก `V_GS = -x*1 = -x`:
- `x = 8*(1 - (-x)/(-4))^2 = 8*(1 - x/4)^2`

ตรวจคำตอบ `x=2 mA`:
- ด้านขวา = `8*(1 - 2/4)^2 = 8*(0.5)^2 = 8*0.25 = 2` ตรงกัน

ดังนั้น:
- `I_DQ = 2.0 mA`
- `V_GSQ = -I_DQ*R_S = -(2.0*1) = -2.0 V`
- `V_S = I_DQ*R_S = 2.0 V`
- `V_D = V_DD - I_DQ*R_D = 15 - (2*2) = 11.0 V`
- `V_DS = V_D - V_S = 11 - 2 = 9.0 V`

ตรวจช่วงฟิสิกส์:
- `V_P <= V_GS <= 0` → `-4 <= -2 <= 0` ผ่าน

ตรวจ saturation (N-channel JFET):
- เงื่อนไข: `V_DS >= V_GS - V_P`
- `V_GS - V_P = -2 - (-4) = 2.0 V`
- `V_DS = 9.0 V >= 2.0 V` ผ่าน

สรุป J4: เป็น Q-point ที่เชื่อถือได้ภายใต้โมเดลนี้ ตรงกับโปรแกรม

### 3) Why J5 is warning (not trustworthy Q-point)
ใช้ค่าจุดตัดเดียวกันจากสมการ (`I_DQ=2 mA, V_GSQ=-2 V`) แต่เปลี่ยน `V_DD=6 V`:
- `V_DS = V_DD - I_DQ*(R_D+R_S) = 6 - 2*(2+1) = 0 V`
- Saturation limit = `V_GS - V_P = 2 V`
- `0 V >= 2 V` ไม่ผ่าน

จึงต้องรายงานเป็น `warning_model_not_applicable` ไม่ใช่ Q-point ที่เชื่อถือได้

## หมายเหตุการตรวจสอบ
- โปรแกรมคำนวณ Transfer และ Self-Bias ในโมดูล Python (`src/jfet_model.py`, `src/self_bias.py`)
- ผล Observed มาจากการรันจริง (`python main.py`)
- กรณี J6 ตรวจพฤติกรรม validation ของฟังก์ชันโดยตรง (input นอกขอบเขตโมเดล)
- หากมีการแก้โค้ด ควรรัน `python main.py` และตรวจตารางนี้ซ้ำ
