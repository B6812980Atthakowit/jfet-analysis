/* Lab 06 — FET DC Bias & Q-Point Engine (pure calculation, no DOM).
 *
 * Unit contract: V, kOhm, mA (mA * kOhm = V), K in mA/V^2.
 * Device models (N-channel):
 *   JFET / d-MOSFET : I_D = I_DSS (1 - V_GS / V_P)^2 , V_P = V_GS(off) < 0
 *                     JFET domain: V_P <= V_GS <= 0
 *                     d-MOSFET domain: V_GS >= V_P (positive V_GS allowed)
 *                     V_GS <= V_P -> cutoff (I_D = 0)
 *   e-MOSFET        : I_D = K (V_GS - V_T)^2 , V_T > 0
 *                     domain: V_GS > V_T ; V_GS <= V_T -> cutoff (I_D = 0)
 *
 * Bias relations (I_G ~ 0):
 *   Fixed    : V_GS = V_G
 *   Self     : V_G ~ 0 , V_GS = -I_D*R_S            <=> I_D = (0 - V_GS)/R_S
 *   Divider  : V_G = V_DD*R_2/(R_1+R_2) , V_GS = V_G - I_D*R_S
 *   Feedback : V_G ~ V_D = V_DD - I_D*R_D , V_GS = V_D - V_S = V_DD - I_D*(R_D+R_S)
 *
 * Region check (ideal saturation model):
 *   JFET / d-MOSFET : V_DS >= V_GS - V_P
 *   e-MOSFET        : V_DS >= V_GS - V_T
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FETEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const EPS = 1e-9;
  const DEVICE_LABELS = {
    jfet: 'JFET (N-channel)',
    dmosfet: 'd-MOSFET (N-channel)',
    emosfet: 'e-MOSFET (N-channel)'
  };
  const BIAS_LABELS = {
    fixed: 'Fixed Bias',
    self: 'Self-Bias',
    divider: 'Voltage-Divider Bias',
    feedback: 'Drain-to-Gate Feedback Bias'
  };
  const SUPPORTED_BIAS = {
    jfet: ['fixed', 'self', 'divider'],
    dmosfet: ['fixed', 'self', 'divider'],
    emosfet: ['fixed', 'divider', 'feedback']
  };

  function isNum(v) {
    return typeof v === 'number' && Number.isFinite(v);
  }

  function fmt(v, digits) {
    if (!isNum(v)) return '—';
    const d = digits === undefined ? 3 : digits;
    const rounded = Number(v.toFixed(d));
    return (Object.is(rounded, -0) ? 0 : rounded).toFixed(d);
  }

  function voffOf(device, p) {
    return device === 'emosfet' ? p.vt : p.vp;
  }

  function isSupported(device, bias) {
    return Array.isArray(SUPPORTED_BIAS[device]) && SUPPORTED_BIAS[device].includes(bias);
  }

  function validateConfig(cfg) {
    if (!cfg || typeof cfg !== 'object') {
      return { ok: false, message: 'ไม่มีข้อมูลวงจรสำหรับคำนวณ' };
    }
    const { device, bias, params: p } = cfg;
    if (!isSupported(device, bias)) {
      return {
        ok: false,
        message: 'คู่ Device–Bias นี้ไม่อยู่ในขอบเขต EE01–EE09 (' +
          DEVICE_LABELS[device] + ' + ' + BIAS_LABELS[bias] + ')'
      };
    }
    if (!p || typeof p !== 'object') {
      return { ok: false, message: 'ไม่มีพารามิเตอร์ไฟฟ้า (params)' };
    }
    const names = ['vdd', 'rd', 'rs', 'rg', 'r1', 'r2', 'vg', 'idss', 'vp', 'vt', 'k'];
    for (const key of names) {
      if (p[key] !== undefined && !isNum(p[key])) {
        return { ok: false, message: 'พารามิเตอร์ ' + key + ' ต้องเป็นตัวเลขที่จำกัด' };
      }
    }
    if (!(p.vdd > 0)) return { ok: false, message: 'V_DD ต้อง > 0 V' };
    if (!(p.rd >= 0)) return { ok: false, message: 'R_D ต้อง ≥ 0 kΩ' };
    if (!(p.rs >= 0)) return { ok: false, message: 'R_S ต้อง ≥ 0 kΩ' };
    if (!(p.rg >= 0)) return { ok: false, message: 'R_G ต้อง ≥ 0 kΩ' };

    if (device === 'jfet' || device === 'dmosfet') {
      if (!(p.idss > 0)) return { ok: false, message: 'I_DSS ต้อง > 0 mA' };
      if (!(p.vp < 0)) return { ok: false, message: 'V_P = V_GS(off) ต้อง < 0 V สำหรับ N-channel' };
    } else {
      if (!(p.vt > 0)) return { ok: false, message: 'V_T ต้อง > 0 V สำหรับ e-MOSFET' };
      if (!(p.k > 0)) return { ok: false, message: 'K ต้อง > 0 mA/V²' };
    }

    if (bias === 'fixed') {
      if (Math.abs(p.rs) > EPS) {
        return { ok: false, message: 'Fixed Bias ในแลบนี้ให้ Source อ้างกราวด์ (R_S = 0)' };
      }
      if (!(p.rd > 0)) {
        return { ok: false, message: 'Fixed Bias ต้องมี R_D > 0 kΩ เพื่อให้มี Drain Load Line' };
      }
      if (!isNum(p.vg)) return { ok: false, message: 'ต้องระบุ V_G (V_GG) สำหรับ Fixed Bias' };
      if (device === 'jfet' && p.vg > EPS) {
        return {
          ok: false,
          message: 'JFET ใช้ได้เฉพาะ V_GS ≤ 0 V; V_G = ' + fmt(p.vg) +
            ' V ทำให้ Gate ไบอัสไปข้างหน้า (อยู่นอกแบบจำลอง Shockley ของแลบนี้)'
        };
      }
    } else if (bias === 'self') {
      if (!(p.rs > 0)) return { ok: false, message: 'Self-Bias ต้องมี R_S > 0 kΩ เพื่อสร้าง V_GS = −I_D·R_S' };
      if (!(p.rg > 0)) return { ok: false, message: 'Self-Bias ต้องมี R_G > 0 kΩ (Gate ผ่าน R_G ลงกราวด์)' };
      if (p.rd + p.rs <= EPS) return { ok: false, message: 'R_D + R_S ต้อง > 0 kΩ' };
    } else if (bias === 'divider') {
      if (!(p.r1 > 0) || !(p.r2 > 0)) return { ok: false, message: 'Voltage Divider ต้องมี R₁ > 0 และ R₂ > 0 kΩ' };
      if (!(p.rg > 0)) return { ok: false, message: 'Voltage Divider ต้องมี R_G > 0 kΩ (Gate ต่อจุดแบ่งแรงดัน)' };
      if (p.rd + p.rs <= EPS) return { ok: false, message: 'R_D + R_S ต้อง > 0 kΩ' };
    } else if (bias === 'feedback') {
      if (Math.abs(p.rs) > EPS) {
        return { ok: false, message: 'Drain-to-Gate Feedback ในแลบนี้ให้ Source อ้างกราวด์ (R_S = 0)' };
      }
      if (!(p.rd > 0)) return { ok: false, message: 'Feedback Bias ต้องมี R_D > 0 kΩ' };
      if (!(p.rg > 0)) return { ok: false, message: 'Feedback Bias ต้องมี R_G > 0 kΩ (ต่อ Drain→Gate)' };
    }
    return { ok: true, message: 'OK' };
  }

  /** Device transfer current (mA). Returns 0 in cutoff, NaN when outside model domain. */
  function deviceCurrent(device, p, vgs) {
    if (device === 'jfet' || device === 'dmosfet') {
      if (vgs <= p.vp + EPS) return 0;
      if (device === 'jfet' && vgs > EPS) return NaN; // gate forward bias: outside model
      return p.idss * Math.pow(1 - vgs / p.vp, 2);
    }
    if (device === 'emosfet') {
      if (vgs <= p.vt + EPS) return 0;
      return p.k * Math.pow(vgs - p.vt, 2);
    }
    return NaN;
  }

  /** Unified bias relation: V_GS = A - I_D * B for line biases, or V_GS = V_G for fixed. */
  function biasRelation(bias, p) {
    if (bias === 'fixed') {
      return {
        type: 'fixed',
        A: p.vg,
        B: 0,
        vgDivider: null,
        vgFixed: p.vg,
        equationText: 'V_GS = V_G = ' + fmt(p.vg) + ' V',
        lineLabel: 'เส้นตั้ง V_GS = ' + fmt(p.vg) + ' V'
      };
    }
    if (bias === 'self') {
      return {
        type: 'line',
        A: 0,
        B: p.rs,
        vgDivider: null,
        vgFixed: null,
        equationText: 'V_G ≈ 0 ; V_GS = −I_D·R_S = −I_D·' + fmt(p.rs) + ' kΩ',
        lineLabel: 'Self-Bias: I_D = −V_GS / ' + fmt(p.rs)
      };
    }
    if (bias === 'divider') {
      const vgDivider = p.vdd * p.r2 / (p.r1 + p.r2);
      return {
        type: 'line',
        A: vgDivider,
        B: p.rs,
        vgDivider,
        vgFixed: null,
        equationText: 'V_G = V_DD·R₂/(R₁+R₂) = ' + fmt(p.vdd) + '·' + fmt(p.r2) + '/(' +
          fmt(p.r1) + '+' + fmt(p.r2) + ') = ' + fmt(vgDivider) + ' V ; V_GS = V_G − I_D·R_S',
        lineLabel: 'Divider: I_D = (' + fmt(vgDivider) + ' − V_GS) / ' + fmt(p.rs)
      };
    }
    // feedback (drain-to-gate, source grounded)
    return {
      type: 'line',
      A: p.vdd,
      B: p.rd + p.rs,
      vgDivider: null,
      vgFixed: null,
      equationText: 'I_G ≈ 0 → V_G ≈ V_D ; V_GS = V_DD − I_D(R_D+R_S) = ' +
        fmt(p.vdd) + ' − I_D·' + fmt(p.rd + p.rs) + ' kΩ',
      lineLabel: 'Feedback: I_D = (' + fmt(p.vdd) + ' − V_GS) / ' + fmt(p.rd + p.rs)
    };
  }

  function solveQuadratic(a, b, c) {
    if (Math.abs(a) < 1e-14) {
      if (Math.abs(b) < 1e-14) return [];
      return [-c / b];
    }
    const disc = b * b - 4 * a * c;
    if (disc < -1e-8 * Math.max(1, b * b, Math.abs(4 * a * c))) return [];
    const s = Math.sqrt(Math.max(0, disc));
    return [(-b - s) / (2 * a), (-b + s) / (2 * a)];
  }

  function gateVoltage(bias, biasRel, p, vd) {
    if (biasRel.type === 'fixed') return p.vg;
    if (bias === 'self') return 0;
    if (biasRel.vgDivider !== null) return biasRel.vgDivider;
    return vd; // feedback: V_G ~ V_D (I_G ~ 0, no DC drop on R_G)
  }

  function computeNodes(bias, biasRel, p, idq) {
    const vs = idq * p.rs;
    const vd = p.vdd - idq * p.rd;
    const vg = gateVoltage(bias, biasRel, p, vd);
    const vgsq = vg - vs;
    const vds = vd - vs;
    return { idq, vgsq, vg, vs, vd, vds };
  }

  function regionCheck(device, p, q) {
    const limit = q.vgsq - voffOf(device, p);
    const saturationOk = q.idq <= EPS ? true : (q.vds >= limit - EPS);
    return { saturationOk, saturationLimit: limit };
  }

  function buildEquations(cfg, biasRel, result) {
    const { device, bias, params: p } = cfg;
    const voff = voffOf(device, p);
    const lines = [];
    let deviceEq, regionEq;

    if (device === 'emosfet') {
      deviceEq = 'I_D = K(V_GS − V_T)² = ' + fmt(p.k) + '(V_GS − ' + fmt(p.vt) + ')²  (เมื่อ V_GS > V_T)';
      regionEq = 'V_DS ≥ V_GS − V_T';
      lines.push('สมการอุปกรณ์ (Square-law): ' + deviceEq);
      lines.push('Cutoff: ถ้า V_GS ≤ V_T = ' + fmt(p.vt) + ' V → I_D = 0 mA');
    } else {
      deviceEq = 'I_D = I_DSS(1 − V_GS/V_P)² = ' + fmt(p.idss) + '(1 − V_GS/(' +
        fmt(p.vp) + '))²  (เมื่อ V_GS ≥ V_P)';
      regionEq = 'V_DS ≥ V_GS − V_P';
      lines.push('สมการอุปกรณ์ (Shockley): ' + deviceEq);
      lines.push('Cutoff: ถ้า V_GS ≤ V_P = ' + fmt(p.vp) + ' V → I_D = 0 mA' +
        (device === 'jfet' ? ' ; JFET ใช้ได้เฉพาะ V_GS ≤ 0 V' : ' ; d-MOSFET อนุญาต V_GS > 0'));
    }

    lines.push('สมการไบอัส (' + BIAS_LABELS[bias] + '): ' + biasRel.equationText);
    if (biasRel.A !== undefined && biasRel.B !== undefined && biasRel.type === 'line') {
      const A = biasRel.A, B = biasRel.B;
      let coefA, coefB, coefC, lhs;
      if (device === 'emosfet') {
        coefA = p.k;
        coefB = -2 * p.k * p.vt + 1 / B;
        coefC = p.k * p.vt * p.vt - A / B;
        lhs = fmt(coefA) + 'V_GS² + (' + fmt(coefB) + ')V_GS + (' + fmt(coefC) + ') = 0';
      } else {
        coefA = p.idss / (p.vp * p.vp);
        coefB = -2 * p.idss / p.vp + 1 / B;
        coefC = p.idss - A / B;
        lhs = fmt(coefA) + 'V_GS² + (' + fmt(coefB) + ')V_GS + (' + fmt(coefC) + ') = 0';
      }
      const rootsText = result.roots.length
        ? result.roots.map(function (r) {
            return fmt(r.vgs) + ' V (' + (r.accepted ? 'รับ' : 'ตัดทิ้ง: ' + r.reason) + ')';
          }).join(' ; ')
        : 'ไม่มีรากที่เป็นไปได้ทางฟิสิกส์';
      lines.push('จุดตัดสมการอุปกรณ์กับ Bias Line: ' + lhs + ' → ราก = ' + rootsText);
    } else if (bias === 'fixed') {
      lines.push('จุดตัด: V_GS คงที่ = ' + fmt(p.vg) + ' V → I_D = ' +
        fmt(deviceCurrent(device, p, p.vg)) + ' mA');
    }

    lines.push('Node voltages: V_S = I_D·R_S , V_D = V_DD − I_D·R_D , V_DS = V_DD − I_D(R_D+R_S)');
    if (result.q) {
      const q = result.q;
      lines.push('แทนค่า: V_S = ' + fmt(q.idq) + '·' + fmt(p.rs) + ' = ' + fmt(q.vs) + ' V ; V_D = ' +
        fmt(p.vdd) + ' − ' + fmt(q.idq) + '·' + fmt(p.rd) + ' = ' + fmt(q.vd) + ' V ; V_DS = ' +
        fmt(q.vds) + ' V ; V_G = ' + fmt(q.vg) + ' V ; V_GS = V_G − V_S = ' + fmt(q.vgsq) + ' V');
      lines.push('ตรวจ Region (' + regionEq + '): V_DS = ' + fmt(q.vds) + ' V เทียบ ' +
        fmt(result.checks.saturationLimit) + ' V → ' +
        (result.status === 'cutoff' ? 'Cutoff (I_D = 0)' :
          (result.checks.saturationOk ? 'ผ่าน (Saturation)' : 'ไม่ผ่าน → แบบจำลองไม่ครอบคลุม')));
    }

    return {
      device: deviceEq,
      bias: biasRel.equationText,
      circuit: 'V_S = I_D·R_S ; V_D = V_DD − I_D·R_D ; V_DS = V_DD − I_D(R_D+R_S)',
      region: regionEq,
      substitutionLines: lines
    };
  }

  function invalidResult(cfg, message) {
    return {
      ok: false,
      endorsed: false,
      status: 'invalid_input',
      reason: 'invalid_input',
      message: message,
      caseCode: cfg && cfg.caseCode ? cfg.caseCode : '',
      device: cfg ? cfg.device : '',
      bias: cfg ? cfg.bias : '',
      deviceLabel: cfg ? DEVICE_LABELS[cfg.device] : '',
      biasLabel: cfg ? BIAS_LABELS[cfg.bias] : '',
      params: cfg && cfg.params ? Object.assign({}, cfg.params) : {},
      biasRelation: null,
      voff: null,
      q: null,
      checks: null,
      roots: [],
      equations: { device: '', bias: '', circuit: '', region: '', substitutionLines: [message] }
    };
  }

  function analyze(cfg) {
    const check = validateConfig(cfg);
    if (!check.ok) return invalidResult(cfg, check.message);

    const { device, bias } = cfg;
    const p = Object.assign({}, cfg.params);
    const biasRel = biasRelation(bias, p);
    const voff = voffOf(device, p);
    const base = {
      ok: false,
      endorsed: false,
      status: 'invalid_input',
      reason: '',
      message: '',
      caseCode: cfg.caseCode || '',
      device,
      bias,
      deviceLabel: DEVICE_LABELS[device],
      biasLabel: BIAS_LABELS[bias],
      params: p,
      biasRelation: biasRel,
      voff,
      q: null,
      checks: null,
      roots: [],
      equations: null
    };

    // 1) Cutoff self-consistency: at I_D = 0, V_GS = A (fixed: V_G).
    const vgsAtZeroId = biasRel.type === 'fixed' ? p.vg : biasRel.A;
    const idAtZeroId = deviceCurrent(device, p, vgsAtZeroId);
    if (isNum(idAtZeroId) && Math.abs(idAtZeroId) <= EPS) {
      // I_D = 0 gives V_GS = A, which is inside cutoff region -> consistent operating point.
      const q = computeNodes(bias, biasRel, p, 0);
      base.ok = true;
      base.endorsed = true;
      base.status = 'cutoff';
      base.reason = 'cutoff';
      base.message = 'Cutoff: ที่ I_D = 0 ได้ V_GS = ' + fmt(q.vgsq) + ' V ≤ ' +
        (device === 'emosfet' ? 'V_T' : 'V_P') + ' = ' + fmt(voff) +
        ' V จึงสอดคล้องกับโมเดล (I_DQ = 0 mA, V_DSQ = V_DD)';
      base.q = q;
      base.checks = { modelRangeOk: true, saturationOk: true, saturationLimit: q.vgsq - voff, residualMa: 0 };
      base.roots = [{ vgs: q.vgsq, id: 0, accepted: true, reason: 'Cutoff (I_D = 0)' }];
      base.equations = buildEquations(cfg, biasRel, base);
      return base;
    }

    // 2) Conduction intersection between device transfer curve and bias relation.
    const candidates = [];
    const allRoots = [];

    if (biasRel.type === 'fixed') {
      const idDev = deviceCurrent(device, p, p.vg);
      if (!isNum(idDev) || idDev <= EPS) {
        base.status = 'warning_no_physical_root';
        base.reason = 'no_physical_root';
        base.message = 'ไม่พบกระแสนำกระแสที่ V_GS = ' + fmt(p.vg) +
          ' V ภายใต้แบบจำลองที่กำหนด (ต้องอยู่ในช่วงนำกระแส)';
        base.equations = buildEquations(cfg, biasRel, base);
        return base;
      }
      allRoots.push({ vgs: p.vg, id: idDev, accepted: true, reason: 'Fixed Bias: V_GS คงที่' });
      candidates.push({ vgs: p.vg, idDev, idBias: idDev, residual: 0 });
    } else {
      const A = biasRel.A, B = biasRel.B;
      let ca, cb, cc;
      if (device === 'emosfet') {
        ca = p.k;
        cb = -2 * p.k * p.vt + 1 / B;
        cc = p.k * p.vt * p.vt - A / B;
      } else {
        ca = p.idss / (p.vp * p.vp);
        cb = -2 * p.idss / p.vp + 1 / B;
        cc = p.idss - A / B;
      }
      const roots = solveQuadratic(ca, cb, cc);
      for (const u of roots) {
        const idBias = (A - u) / B;
        const idDev = deviceCurrent(device, p, u);
        let rejectReason = '';
        if (device === 'jfet' && u > EPS) {
          rejectReason = 'V_GS > 0 อยู่นอกแบบจำลอง JFET (Gate ไบอัสไปข้างหน้า)';
        } else if (device === 'emosfet') {
          if (u <= p.vt + EPS) rejectReason = 'V_GS ≤ V_T = ' + fmt(p.vt) + ' V (Cutoff)';
        } else if (u < p.vp - EPS) {
          rejectReason = 'V_GS < V_P = ' + fmt(p.vp) + ' V (อยู่นอกช่วง Shockley)';
        }
        if (!rejectReason && !(idBias > EPS)) {
          rejectReason = 'I_D จากสมการไบอัส ≤ 0 mA (ไม่ใช่จุดนำกระแส)';
        }
        if (!rejectReason && (!isNum(idDev) || idDev < -EPS)) {
          rejectReason = 'สมการอุปกรณ์ไม่ให้ค่ากระแสที่ใช้ได้';
        }
        const residual = isNum(idDev) ? Math.abs(idDev - idBias) : Infinity;
        if (!rejectReason && residual > 1e-6 * Math.max(1, Math.abs(idBias))) {
          rejectReason = 'ผลต่างสมการเกินค่าความคลาดเคลื่อน';
        }
        const accepted = rejectReason === '';
        allRoots.push({ vgs: u, id: isNum(idDev) ? idDev : null, accepted, reason: rejectReason || 'Physical Root' });
        if (accepted) candidates.push({ vgs: u, idDev, idBias, residual });
      }
      // de-duplicate near-identical roots
      allRoots.sort(function (a, b) { return a.vgs - b.vgs; });
      for (let i = 1; i < allRoots.length; i++) {
        if (Math.abs(allRoots[i].vgs - allRoots[i - 1].vgs) < 1e-7) {
          allRoots.splice(i--, 1);
        }
      }
    }

    base.roots = allRoots;
    if (candidates.length === 0) {
      base.status = 'warning_no_physical_root';
      base.reason = 'no_physical_root';
      base.message = 'ไม่มี Physical Root ที่ใช้ได้จากจุดตัดของสมการอุปกรณ์กับ Bias Line ' +
        '(ตรวจช่วงโมเดล/ค่า Input)';
      base.equations = buildEquations(cfg, biasRel, base);
      return base;
    }

    // Evaluate node voltages and operating region for every physical candidate;
    // prefer a candidate that satisfies saturation.
    const evaluated = candidates.map(function (c) {
      const q = computeNodes(bias, biasRel, p, (c.idDev + c.idBias) / 2);
      const reg = regionCheck(device, p, q);
      return { q, checks: reg, residual: c.residual };
    });
    const passing = evaluated.filter(function (e) { return e.checks.saturationOk; });
    passing.sort(function (a, b) { return a.residual - b.residual; });
    const chosen = passing.length ? passing[0] : evaluated[0];

    base.q = chosen.q;
    base.checks = {
      modelRangeOk: true,
      saturationOk: chosen.checks.saturationOk,
      saturationLimit: chosen.checks.saturationLimit,
      residualMa: chosen.residual
    };

    if (!chosen.checks.saturationOk) {
      base.status = 'warning_model_not_applicable';
      base.reason = 'region_violation';
      base.message = 'Operating Region ไม่ผ่าน: V_DS = ' + fmt(chosen.q.vds) + ' V < ' +
        (device === 'emosfet' ? 'V_GS − V_T' : 'V_GS − V_P') + ' = ' +
        fmt(chosen.checks.saturationLimit) +
        ' V → แบบจำลอง Saturation ไม่ครอบคลุม จึงไม่รับรองค่านี้เป็น Q-point ที่ใช้งานได้';
    } else {
      base.ok = true;
      base.endorsed = true;
      base.status = 'valid';
      base.reason = 'ok';
      base.message = 'จุดตัดสมการอุปกรณ์กับ Bias Line ผ่านเงื่อนไข ' +
        (device === 'emosfet' ? 'V_DS ≥ V_GS − V_T' : 'V_DS ≥ V_GS − V_P') +
        ' (แบบจำลองใช้ได้)';
    }
    base.equations = buildEquations(cfg, biasRel, base);
    return base;
  }

  /** Data for Transfer Characteristic (ID vs VGS) and Bias Line on the same axes. */
  function transferPlotData(cfg, result, samples) {
    const p = cfg.params;
    const device = cfg.device;
    const bias = cfg.bias;
    const biasRel = biasRelation(bias, p);
    const voff = voffOf(device, p);
    const n = samples || 160;

    const anchor = biasRel.type === 'fixed' ? p.vg : biasRel.A;
    let xMin = Math.min(voff - 0.6, anchor - 0.4, result.q ? result.q.vgsq - 0.4 : voff - 0.6);
    let xMax = Math.max(anchor + 0.6, 0.6, result.q ? result.q.vgsq + 0.8 : 0.6);
    if (xMax - xMin < 2) { xMax = xMin + 2; }

    const curve = [];
    for (let i = 0; i <= n; i++) {
      const vgs = xMin + (xMax - xMin) * i / n;
      if (device === 'jfet' && vgs > EPS) {
        curve.push({ vgs, id: null, status: 'out_of_model' });
      } else {
        const id = deviceCurrent(device, p, vgs);
        curve.push({ vgs, id: isNum(id) ? Math.max(0, id) : null, status: id <= EPS ? 'cutoff' : 'active' });
      }
    }

    let biasLine = null;
    if (biasRel.type === 'fixed') {
      const idTop = deviceCurrent(device, p, p.vg);
      biasLine = {
        type: 'fixed',
        xFixed: p.vg,
        points: [{ vgs: p.vg, id: 0 }, { vgs: p.vg, id: isNum(idTop) ? idTop : p.idss }]
      };
    } else {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const vgs = xMin + (xMax - xMin) * i / n;
        const id = (biasRel.A - vgs) / biasRel.B;
        if (id >= -EPS) pts.push({ vgs, id: Math.max(0, id) });
      }
      biasLine = { type: 'line', xFixed: null, points: pts };
    }

    return { xMin, xMax, curve, biasLine, biasRel };
  }

  /** Data for DC Drain Load Line (ID vs VDS) plus saturation boundary at VGSQ - Voff. */
  function drainPlotData(cfg, result, samples) {
    const p = cfg.params;
    const rTotal = p.rd + p.rs;
    const iShort = p.vdd / rTotal;
    const n = samples || 80;
    const xMin = 0;
    const xMax = p.vdd * 1.08;
    const yMax = iShort * 1.18 + 0.2;
    const points = [];
    for (let i = 0; i <= n; i++) {
      const vds = p.vdd * i / n;
      points.push({ vds, id: (p.vdd - vds) / rTotal });
    }
    const satLimitVds = result && result.q ? result.q.vgsq - voffOf(cfg.device, p) : null;
    return {
      xMin, xMax, yMax, points,
      iShort, vdd: p.vdd,
      saturationBoundaryVds: satLimitVds !== null ? Math.max(0, satLimitVds) : null,
      q: result ? result.q : null
    };
  }

  return {
    EPS,
    DEVICE_LABELS,
    BIAS_LABELS,
    SUPPORTED_BIAS,
    isSupported,
    isNum,
    fmt,
    voffOf,
    validateConfig,
    deviceCurrent,
    biasRelation,
    solveQuadratic,
    analyze,
    transferPlotData,
    drainPlotData
  };
});
