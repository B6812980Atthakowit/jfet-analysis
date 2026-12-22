/* Lab 06 — Built-in browser self-test (EE01–EE09 + equation residuals + sensitivity + limits).
 * Expected numbers are hand-computed from the equations in docs/lab06_cases.md.
 */
(function (root) {
  'use strict';
  const E = root.FETEngine;
  const CASES = root.LAB06_CASES || [];
  const byCode = {};
  CASES.forEach(function (c) { byCode[c.code] = c; });

  const EXPECTED = {
    EE01: { idq: 2, vgsq: -2, vdsq: 11 },
    EE02: { idq: 2, vgsq: -2, vdsq: 9 },
    EE03: { idq: 4.12701665, vgsq: -1.12701665, vdsq: 6.74596669 },
    EE04: { idq: 12.5, vgsq: 1, vdsq: 8.75 },
    EE05: { idq: 2, vgsq: -2, vdsq: 12 },
    EE06: { idq: 11.26602828, vgsq: 0.74679434, vdsq: 7.11378021 },
    EE07: { idq: 4, vgsq: 4, vdsq: 7 },
    EE08: { idq: 2, vgsq: 4, vdsq: 10 },
    EE09: { idq: 4, vgsq: 4, vdsq: 4 }
  };

  function close(a, b, tol) {
    return E.isNum(a) && Math.abs(a - b) <= (tol === undefined ? 1e-3 : tol);
  }

  function analyzeCase(code, patch) {
    const c = byCode[code];
    return E.analyze({
      caseCode: code + (patch ? '*' : ''),
      device: c.device,
      bias: c.bias,
      params: Object.assign({}, c.params, patch || {})
    });
  }

  function run() {
    const rows = [];
    function add(name, pass, got, expected) {
      rows.push({ name, pass: !!pass, got, expected });
    }

    // 1) EE01–EE09 Q-point and equation consistency
    CASES.forEach(function (c) {
      const r = analyzeCase(c.code);
      const exp = EXPECTED[c.code];
      const q = r.q;
      const okQ = r.status === 'valid' && q &&
        close(q.idq, exp.idq) && close(q.vgsq, exp.vgsq) && close(q.vds, exp.vdsq);
      const idDev = q ? E.deviceCurrent(c.device, c.params, q.vgsq) : NaN;
      const biasRel = E.biasRelation(c.bias, c.params);
      const idBias = q && biasRel.type === 'line' ? (biasRel.A - q.vgsq) / biasRel.B : q ? q.idq : NaN;
      const okEq = q && Math.abs(idDev - q.idq) < 1e-6 && Math.abs(idBias - q.idq) < 1e-6 &&
        Math.abs(q.vds - (c.params.vdd - q.idq * (c.params.rd + c.params.rs))) < 1e-6;
      add(c.code + ' Q-point + สมการ', okQ && okEq,
        q ? 'IDQ=' + E.fmt(q.idq, 4) + ', VGSQ=' + E.fmt(q.vgsq, 4) + ', VDSQ=' + E.fmt(q.vds, 4) +
          ' | residual=' + E.fmt(Math.abs(idDev - idBias), 8) + ' mA' : r.status,
        'IDQ=' + exp.idq + ', VGSQ=' + exp.vgsq + ', VDSQ=' + exp.vdsq + ' mA/V ; status=valid');
    });

    // 2) Sensitivity
    const rRs = analyzeCase('EE02', { rs: 1.5 });
    const baseRs = analyzeCase('EE02');
    add('Sensitivity: EE02 R_S 1→1.5 kΩ',
      rRs.status === 'valid' && rRs.q.idq < baseRs.q.idq && close(rRs.q.idq, 1.5086, 2e-3) &&
      rRs.q.vgsq < baseRs.q.vgsq,
      'IDQ=' + (rRs.q ? E.fmt(rRs.q.idq, 4) : '—') + ' mA, VGSQ=' + (rRs.q ? E.fmt(rRs.q.vgsq, 4) : '—') + ' V',
      'I_DQ ลดลง (~1.5086 mA), V_GSQ มากลบ (~−2.263 V)');

    const rVg = analyzeCase('EE07', { vg: 1.5 });
    add('Sensitivity + Cutoff: EE07 V_G 4→1.5 V',
      rVg.status === 'cutoff' && rVg.q && close(rVg.q.idq, 0),
      rVg.status + ', IDQ=' + (rVg.q ? E.fmt(rVg.q.idq, 4) : '—') + ' mA',
      'cutoff (V_G < V_T = 2 V), I_DQ = 0 mA');

    const rR1 = analyzeCase('EE08', { r1: 1000 });
    add('Sensitivity + Cutoff: EE08 R₁ 200→1000 kΩ',
      rR1.status === 'cutoff' && rR1.q && rR1.q.vg < 2,
      rR1.status + ', V_G=' + (rR1.q ? E.fmt(rR1.q.vg, 4) : '—') + ' V',
      'cutoff (V_G ≈ 1.364 V ≤ V_T)');

    // 3) Model limits
    const rLow = analyzeCase('EE02', { vdd: 6 });
    add('Model Limit: EE02 V_DD=6 V (Region)',
      rLow.status === 'warning_model_not_applicable' && rLow.q && close(rLow.q.vds, 0),
      rLow.status + ', V_DS=' + (rLow.q ? E.fmt(rLow.q.vds, 4) : '—') + ' V < ' +
        (rLow.checks ? E.fmt(rLow.checks.saturationLimit, 4) : '—') + ' V',
      'warning_model_not_applicable (ไม่รับรอง Q)');

    const rInv1 = analyzeCase('EE01', { vg: 1 });
    add('Model Limit: JFET V_G > 0 (Invalid)',
      rInv1.status === 'invalid_input' && rInv1.q === null,
      rInv1.status + ', Q=' + (rInv1.q ? 'มีค่า' : 'null'),
      'invalid_input และไม่แสดงค่า Q เดิม');

    const rInv2 = analyzeCase('EE02', { vp: 4 });
    add('Model Limit: V_P ≥ 0 (Invalid)',
      rInv2.status === 'invalid_input' && rInv2.q === null,
      rInv2.status + ', Q=' + (rInv2.q ? 'มีค่า' : 'null'),
      'invalid_input และไม่แสดงค่า Q เดิม');

    const passCount = rows.filter(function (r) { return r.pass; }).length;
    let html = '<p><b>ผล Self-test:</b> <span class="' + (passCount === rows.length ? 'pass' : 'fail') + '">' +
      passCount + ' / ' + rows.length + ' PASS</span> ' +
      '(เทียบกับค่าคำนวณมือใน <code>docs/lab06_validation.md</code>)</p>';
    html += '<table><thead><tr><th>รายการตรวจ</th><th>ผลที่ได้</th><th>ค่าคาดหวัง</th><th>ผล</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      html += '<tr><td>' + r.name + '</td><td>' + r.got + '</td><td>' + r.expected + '</td><td class="' +
        (r.pass ? 'pass">PASS' : 'fail">FAIL') + '</td></tr>';
    });
    html += '</tbody></table>';
    return html;
  }

  root.LAB06SelfTest = { run, EXPECTED };
})(typeof globalThis !== 'undefined' ? globalThis : this);
