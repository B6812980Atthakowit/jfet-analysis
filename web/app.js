/* Lab 06 — Web UI controller (live analysis, no stale results). */
(function () {
  'use strict';

  const E = window.FETEngine;
  const CASES = window.LAB06_CASES || [];
  const META = window.LAB06_PARAM_META || {};
  const caseByCode = {};
  CASES.forEach(function (c) { caseByCode[c.code] = c; });

  const state = {
    caseCode: 'EE02',
    device: 'jfet',
    bias: 'self',
    params: Object.assign({}, caseByCode.EE02.params)
  };

  const $ = function (id) { return document.getElementById(id); };

  function fieldsFor(device, bias) {
    const list = ['vdd', 'rd'];
    if (bias === 'self' || bias === 'divider') list.push('rs');
    if (bias === 'divider') list.push('r1', 'r2');
    if (bias === 'fixed') list.push('vg');
    if (bias === 'self' || bias === 'divider' || bias === 'feedback') list.push('rg');
    if (device === 'emosfet') list.push('vt', 'k');
    else list.push('idss', 'vp');
    return list;
  }

  function circuitNote(device, bias) {
    const notes = {
      fixed: 'Fixed Bias: Source อ้างกราวด์ (R_S = 0) และไม่มี R_G ในวงจร; I_D ถูกกำหนดโดย V_GS = V_G',
      self: 'Self-Bias: Gate ผ่าน R_G ลงกราวด์ (V_G ≈ 0); R_G ไม่ส่งผลต่อ DC เพราะ I_G ≈ 0',
      divider: 'Voltage Divider: R₁/R₂ กำหนด V_G; R_G ต่อ Gate เข้ากับจุดแบ่งแรงดัน (I_G ≈ 0)',
      feedback: 'Drain-to-Gate Feedback: R_G ต่อขา D→G, Source อ้างกราวด์ (R_S = 0); I_G ≈ 0 → V_G ≈ V_D'
    };
    return notes[bias] + ' · ' + (device === 'emosfet'
      ? 'ใช้แบบจำลอง Square-law (V_T, K)'
      : 'ใช้แบบจำลอง Shockley (I_DSS, V_P = V_GS(off) < 0)');
  }

  function renderPresets() {
    const host = $('casePresets');
    host.innerHTML = '';
    CASES.forEach(function (c) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset' + (state.caseCode === c.code ? ' active' : '');
      btn.dataset.code = c.code;
      btn.innerHTML = c.code + '<span class="sub">' +
        (c.device === 'jfet' ? 'JFET' : c.device === 'dmosfet' ? 'd-MOS' : 'e-MOS') + ' · ' +
        ({ fixed: 'Fixed', self: 'Self', divider: 'Divider', feedback: 'Feedback' })[c.bias] + '</span>';
      btn.addEventListener('click', function () { loadCase(c.code); });
      host.appendChild(btn);
    });
  }

  function renderSelectors() {
    const deviceSel = $('deviceSelect');
    const biasSel = $('biasSelect');
    deviceSel.value = state.device;
    const allowed = E.SUPPORTED_BIAS[state.device] || [];
    Array.from(biasSel.options).forEach(function (opt) {
      opt.disabled = allowed.indexOf(opt.value) === -1;
    });
    biasSel.value = state.bias;
  }

  function renderParamFields() {
    const host = $('paramFields');
    const keys = fieldsFor(state.device, state.bias);
    let html = '';
    keys.forEach(function (key) {
      const meta = META[key] || { label: key, unit: '', hint: '' };
      const val = state.params[key];
      const shown = E.isNum(val) ? String(val) : '';
      html += '<div class="field">' +
        '<label for="p_' + key + '"><span>' + meta.label + '</span><span class="unit">' + meta.unit + '</span></label>' +
        '<input id="p_' + key + '" type="number" step="any" value="' + shown + '" data-key="' + key + '" />' +
        '<span class="hint">' + meta.hint + '</span>' +
        '</div>';
    });
    host.innerHTML = html;
    keys.forEach(function (key) {
      $('p_' + key).addEventListener('input', function (ev) {
        const raw = ev.target.value.trim();
        state.params[key] = raw === '' ? NaN : Number(raw);
        state.caseCode = '';
        renderPresets();
        renderCaseInfo();
        recompute();
      });
    });
    $('inputMsg').textContent = '';
  }

  function renderCaseInfo() {
    const box = $('caseInfo');
    const c = state.caseCode ? caseByCode[state.caseCode] : null;
    if (c) {
      box.className = 'notice info';
      box.innerHTML = '<b>' + c.code + ' · ' + c.title + '</b> (' + c.source + ')<br />' +
        c.note + '<br /><b>สิ่งที่ควรตรวจ:</b> ' + c.check;
    } else {
      box.className = 'notice';
      box.innerHTML = '<b>กำหนดเอง (Custom)</b> — ' + E.DEVICE_LABELS[state.device] + ' + ' +
        E.BIAS_LABELS[state.bias] + '<br />' + circuitNote(state.device, state.bias);
    }
  }

  function statusClass(status) {
    if (status === 'valid') return 'valid';
    if (status === 'cutoff') return 'cutoff';
    if (status.indexOf('warning') === 0) return 'warn';
    return 'bad';
  }

  function renderResult(result) {
    const banner = $('statusBanner');
    banner.className = 'status-banner ' + statusClass(result.status);
    banner.innerHTML = '<span class="badge">' + result.status + '</span><b>' +
      result.deviceLabel + ' · ' + result.biasLabel + '</b>' +
      '<p>' + result.message + '</p>';

    const q = result.q;
    const rows = [
      ['I<sub>DQ</sub>', q ? E.fmt(q.idq, 6) : '—', 'mA', true],
      ['V<sub>GSQ</sub>', q ? E.fmt(q.vgsq, 6) : '—', 'V', true],
      ['V<sub>DSQ</sub>', q ? E.fmt(q.vds, 6) : '—', 'V', true],
      ['V<sub>G</sub>', q ? E.fmt(q.vg, 6) : '—', 'V', false],
      ['V<sub>S</sub>', q ? E.fmt(q.vs, 6) : '—', 'V', false],
      ['V<sub>D</sub>', q ? E.fmt(q.vd, 6) : '—', 'V', false]
    ];
    $('qTable').innerHTML = rows.map(function (r) {
      return '<tr' + (r[3] ? ' class="highlight"' : '') + '><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>';
    }).join('');

    const checks = $('checksBox');
    if (result.checks && q) {
      const c = result.checks;
      const rootsHtml = result.roots.length
        ? '<ul>' + result.roots.map(function (r) {
            return '<li>V_GS = ' + E.fmt(r.vgs, 4) + ' V, I_D = ' +
              (r.id === null ? '—' : E.fmt(r.id, 4)) + ' mA → ' +
              (r.accepted ? '<span class="pass">Physical Root</span>' : 'ตัดทิ้ง (' + r.reason + ')');
          }).join('') + '</ul>'
        : '<ul><li>ไม่มีรากจากสมการจุดตัด</li></ul>';
      checks.innerHTML =
        '<div class="row"><span><b>V_off:</b> ' + E.fmt(result.voff, 3) + ' V (' +
        (result.device === 'emosfet' ? 'V_T' : 'V_P') + ')</span>' +
        '<span><b>ขอบเขต V_DS ≥ V_GS − V_off:</b> ' + E.fmt(c.saturationLimit, 3) + ' V</span>' +
        '<span><b>ผ่าน Region:</b> ' + (c.saturationOk ? '<span class="pass">ใช่</span>' : '<span class="fail">ไม่ใช่</span>') + '</span>' +
        '<span><b>Residual:</b> ' + (E.isNum(c.residualMa) ? E.fmt(c.residualMa, 9) : '—') + ' mA</span></div>' +
        '<b>Physical Root:</b>' + rootsHtml;
    } else {
      checks.innerHTML = '<b>ไม่มีผล Q-Point ที่รับรองสำหรับชุด Input นี้</b> ' +
        '(ผล/กราฟเดิมถูกเคลียร์แล้ว ตาม ER-02)';
    }

    $('stepsList').innerHTML = (result.equations && result.equations.substitutionLines.length)
      ? result.equations.substitutionLines.map(function (s) { return '<li>' + s + '</li>'; }).join('')
      : '<li>ไม่มีขั้นตอนสมการที่ใช้ได้</li>';

    if (window.FETSchematic && typeof window.FETSchematic.render === 'function') {
      $('schematicHost').innerHTML = window.FETSchematic.render(state, result);
    }
    if (window.FETGraphs && typeof window.FETGraphs.drawTransfer === 'function') {
      window.FETGraphs.drawTransfer($('transferCanvas'), state, result);
      window.FETGraphs.drawLoadLine($('loadLineCanvas'), state, result);
      $('transferLegend').innerHTML = window.FETGraphs.transferLegend(state, result);
      $('loadLineLegend').innerHTML = window.FETGraphs.loadLineLegend(state, result);
    } else {
      drawPlaceholder($('transferCanvas'), 'โมดูลกราฟจะถูกโหลดในขั้นที่ 5');
      drawPlaceholder($('loadLineCanvas'), 'โมดูลกราฟจะถูกโหลดในขั้นที่ 5');
    }
    $('inputMsg').textContent = result.status === 'invalid_input' ? result.message : '';
  }

  function drawPlaceholder(canvas, text) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#f7fafc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#486275';
    ctx.font = '16px Tahoma, Arial';
    ctx.textAlign = 'center';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    ctx.textAlign = 'left';
  }

  function recompute() {
    const result = E.analyze({ caseCode: state.caseCode, device: state.device, bias: state.bias, params: state.params });
    renderResult(result);
    return result;
  }

  function loadCase(code) {
    const c = caseByCode[code];
    if (!c) return;
    state.caseCode = code;
    state.device = c.device;
    state.bias = c.bias;
    state.params = Object.assign({}, c.params);
    renderPresets();
    renderSelectors();
    renderParamFields();
    renderCaseInfo();
    recompute();
  }

  function setDevice(device) {
    if (!E.SUPPORTED_BIAS[device]) return;
    state.device = device;
    const allowed = E.SUPPORTED_BIAS[device];
    if (allowed.indexOf(state.bias) === -1) {
      state.bias = allowed[0];
      if (state.bias === 'fixed' && device === 'emosfet' && !(state.params.vg > 2)) state.params.vg = 4;
    }
    state.caseCode = '';
    renderPresets();
    renderSelectors();
    renderParamFields();
    renderCaseInfo();
    recompute();
  }

  function setBias(bias) {
    if (!E.isSupported(state.device, bias)) return;
    state.bias = bias;
    state.caseCode = '';
    // Apply clean circuit defaults for the new topology (source grounding rules).
    if (bias === 'fixed' || bias === 'feedback') state.params.rs = 0;
    if (bias === 'self' && !(state.params.rs > 0)) state.params.rs = 1;
    if (bias === 'fixed' && state.device === 'jfet' && state.params.vg > 0) state.params.vg = -2;
    if (bias === 'fixed' && state.device === 'emosfet' && state.params.vg <= state.params.vt) {
      state.params.vg = state.params.vt + 2;
    }
    renderPresets();
    renderSelectors();
    renderParamFields();
    renderCaseInfo();
    recompute();
  }

  function init() {
    $('deviceSelect').addEventListener('change', function (e) { setDevice(e.target.value); });
    $('biasSelect').addEventListener('change', function (e) { setBias(e.target.value); });
    $('resetBtn').addEventListener('click', function () {
      loadCase(state.caseCode || 'EE02');
    });
    $('selfTestBtn').addEventListener('click', function () {
      const host = $('selfTestResult');
      if (window.LAB06SelfTest && typeof window.LAB06SelfTest.run === 'function') {
        host.innerHTML = window.LAB06SelfTest.run();
      } else {
        host.innerHTML = '<p class="muted">โมดูล Self-test จะถูกเพิ่มในขั้นที่ 6</p>';
      }
    });
    loadCase('EE02');
  }

  window.LAB06App = { state, loadCase, setDevice, setBias, recompute, fieldsFor };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
