/* Lab 06 — Engineering graphs on Canvas.
 * Graph A: Device Transfer Characteristic (ID vs VGS) + Circuit Bias Relation on the same axes,
 *          Q at their intersection.
 * Graph B: DC Drain Load Line (ID vs VDS) with Q and the ideal saturation boundary
 *          V_DS >= V_GS - V_off (V_off = V_P for JFET/d-MOSFET, V_T for e-MOSFET).
 * No Shockley curve is ever drawn on the V_DS-I_D axes.
 */
(function (root) {
  'use strict';
  const E = root.FETEngine;

  const PAD = { l: 68, r: 24, t: 34, b: 58 };
  const COLORS = {
    axis: '#547087',
    grid: '#e1ebf0',
    text: '#486275',
    navy: '#103658',
    device: '#07766e',
    bias: '#bd7332',
    load: '#4a6c9f',
    warn: '#a65a2c',
    bad: '#b42318',
    shadeOff: '#f2f5f7',
    shadeOhmic: '#fff1e6'
  };

  function niceStep(range, target) {
    if (!(range > 0)) return 1;
    const raw = range / (target || 6);
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
    return mult * mag;
  }

  function tickLabel(v, step) {
    const dec = step >= 1 ? 0 : step >= 0.1 ? 1 : 2;
    const n = Number(v.toFixed(dec));
    return (Object.is(n, -0) ? 0 : n).toFixed(dec);
  }

  function setup(ctx, canvas, xMin, xMax, yMin, yMax, xLabel, yLabel, title) {
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    const pw = W - PAD.l - PAD.r;
    const ph = H - PAD.t - PAD.b;
    const mapX = function (x) { return PAD.l + (x - xMin) * pw / (xMax - xMin); };
    const mapY = function (y) { return H - PAD.b - (y - yMin) * ph / (yMax - yMin); };

    const sx = niceStep(xMax - xMin, 7);
    const sy = niceStep(yMax - yMin, 6);

    ctx.font = '12px Tahoma, Arial';
    ctx.lineWidth = 1;
    // vertical grid
    for (let x = Math.ceil(xMin / sx) * sx; x <= xMax + 1e-9; x += sx) {
      const px = mapX(x);
      ctx.strokeStyle = COLORS.grid;
      ctx.beginPath(); ctx.moveTo(px, PAD.t); ctx.lineTo(px, H - PAD.b); ctx.stroke();
      ctx.fillStyle = COLORS.text;
      ctx.textAlign = 'center';
      ctx.fillText(tickLabel(x, sx), px, H - PAD.b + 18);
    }
    // horizontal grid
    for (let y = Math.ceil(yMin / sy) * sy; y <= yMax + 1e-9; y += sy) {
      const py = mapY(y);
      ctx.strokeStyle = COLORS.grid;
      ctx.beginPath(); ctx.moveTo(PAD.l, py); ctx.lineTo(W - PAD.r, py); ctx.stroke();
      ctx.fillStyle = COLORS.text;
      ctx.textAlign = 'right';
      ctx.fillText(tickLabel(y, sy), PAD.l - 8, py + 4);
    }
    // axes
    ctx.strokeStyle = COLORS.axis;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(PAD.l, PAD.t); ctx.lineTo(PAD.l, H - PAD.b); ctx.lineTo(W - PAD.r, H - PAD.b);
    ctx.stroke();
    ctx.fillStyle = COLORS.navy;
    ctx.font = 'bold 13px Tahoma, Arial';
    ctx.textAlign = 'center';
    ctx.fillText(xLabel, PAD.l + pw / 2, H - 10);
    ctx.save();
    ctx.translate(18, PAD.t + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px Tahoma, Arial';
    ctx.fillStyle = COLORS.navy;
    ctx.fillText(title, PAD.l + 6, 22);
    return { W, H, pw, ph, mapX, mapY };
  }

  function drawGuides(ctx, m, x, y) {
    ctx.save();
    ctx.strokeStyle = '#8095a2';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(m.mapX(x), m.mapY(y)); ctx.lineTo(m.mapX(x), m.H - PAD.b);
    ctx.moveTo(m.mapX(x), m.mapY(y)); ctx.lineTo(PAD.l, m.mapY(y));
    ctx.stroke();
    ctx.restore();
  }

  function drawQMarker(ctx, m, x, y, label, endorsed) {
    drawGuides(ctx, m, x, y);
    const px = m.mapX(x), py = m.mapY(y);
    ctx.beginPath();
    ctx.arc(px, py, 6.5, 0, Math.PI * 2);
    if (endorsed) {
      ctx.fillStyle = COLORS.navy; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
    } else {
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.strokeStyle = COLORS.warn; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.font = 'bold 13px Tahoma, Arial';
    ctx.fillStyle = endorsed ? COLORS.navy : COLORS.warn;
    const lx = px < m.W - 210 ? px + 11 : px - 200;
    const ly = py > PAD.t + 24 ? py - 11 : py + 24;
    ctx.fillText(label, lx, ly);
  }

  function drawInvalidOverlay(ctx, canvas, message) {
    ctx.fillStyle = 'rgba(254, 242, 242, 0.92)';
    ctx.fillRect(PAD.l, PAD.t, canvas.width - PAD.l - PAD.r, canvas.height - PAD.t - PAD.b);
    ctx.fillStyle = COLORS.bad;
    ctx.font = 'bold 15px Tahoma, Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Input ไม่ถูกต้อง — ไม่แสดงกราฟ/จุด Q', canvas.width / 2, canvas.height / 2 - 10);
    ctx.font = '12.5px Tahoma, Arial';
    ctx.fillText(message.slice(0, 105), canvas.width / 2, canvas.height / 2 + 16);
    ctx.textAlign = 'left';
  }

  function drawTransfer(canvas, state, result) {
    const ctx = canvas.getContext('2d');
    const data = E.transferPlotData(state, result, 220);
    const xMin = data.xMin, xMax = data.xMax;
    const q = result.q;

    let yMax = 2;
    data.curve.forEach(function (pt) {
      if (E.isNum(pt.id) && pt.id > yMax) yMax = pt.id;
    });
    data.biasLine.points.forEach(function (pt) {
      if (pt.id > yMax) yMax = pt.id;
    });
    if (q && q.idq > yMax) yMax = q.idq;
    yMax *= 1.16;

    const m = setup(ctx, canvas, xMin, xMax, 0, yMax, 'V_GS (V)', 'I_D (mA)',
      'A · Transfer Characteristic × Bias Line');

    // Shade cutoff / out-of-model zones
    const voff = E.voffOf(state.device, state.params);
    const cutEnd = Math.min(xMax, Math.max(xMin, voff));
    if (cutEnd > xMin) {
      ctx.fillStyle = COLORS.shadeOff;
      ctx.fillRect(m.mapX(xMin), PAD.t, m.mapX(cutEnd) - m.mapX(xMin), m.ph);
      ctx.fillStyle = COLORS.text;
      ctx.font = '11.5px Tahoma, Arial';
      ctx.fillText('Cutoff', m.mapX(xMin) + 6, PAD.t + 18);
    }
    if (state.device === 'jfet' && xMax > 0) {
      const start = Math.max(0, xMin);
      ctx.fillStyle = COLORS.shadeOff;
      ctx.fillRect(m.mapX(start), PAD.t, m.mapX(xMax) - m.mapX(start), m.ph);
      ctx.fillStyle = COLORS.text;
      ctx.font = '11.5px Tahoma, Arial';
      ctx.fillText('นอกแบบจำลอง JFET (V_GS > 0)', m.mapX(start) + 6, PAD.t + 18);
    }

    // Device transfer curve
    ctx.strokeStyle = COLORS.device;
    ctx.lineWidth = 3;
    ctx.beginPath();
    let penDown = false;
    data.curve.forEach(function (pt) {
      if (!E.isNum(pt.id)) { penDown = false; return; }
      const px = m.mapX(pt.vgs), py = m.mapY(pt.id);
      if (!penDown) { ctx.moveTo(px, py); penDown = true; } else { ctx.lineTo(px, py); }
    });
    ctx.stroke();

    // Bias relation line
    if (data.biasLine.type === 'fixed') {
      ctx.strokeStyle = COLORS.bias;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(m.mapX(data.biasLine.xFixed), m.mapY(yMax));
      ctx.lineTo(m.mapX(data.biasLine.xFixed), m.mapY(0));
      ctx.stroke();
    } else {
      ctx.strokeStyle = COLORS.bias;
      ctx.lineWidth = 2.8;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      let first = true;
      data.biasLine.points.forEach(function (pt) {
        const px = m.mapX(pt.vgs), py = m.mapY(pt.id);
        if (first) { ctx.moveTo(px, py); first = false; } else { ctx.lineTo(px, py); }
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (result.status === 'invalid_input') {
      drawInvalidOverlay(ctx, canvas, result.message);
    } else if (q) {
      drawQMarker(ctx, m, q.vgsq, q.idq,
        'Q (' + E.fmt(q.vgsq, 2) + ' V, ' + E.fmt(q.idq, 2) + ' mA)' +
        (result.endorsed ? '' : ' [ไม่รับรอง]'), result.endorsed);
    }
  }

  function drawLoadLine(canvas, state, result) {
    const ctx = canvas.getContext('2d');
    const data = E.drainPlotData(state, result, 120);
    const xMin = data.xMin, xMax = data.xMax;
    const yMax = data.yMax;
    const q = result.q;
    const m = setup(ctx, canvas, xMin, xMax, 0, yMax, 'V_DS (V)', 'I_D (mA)',
      'B · DC Drain Load Line + Q');

    // Ohmic / saturation-failed zone (V_DS < V_GS - V_off)
    const bound = data.saturationBoundaryVds;
    if (bound !== null && bound > 0 && bound < xMax) {
      ctx.fillStyle = COLORS.shadeOhmic;
      ctx.fillRect(m.mapX(0), PAD.t, m.mapX(bound) - m.mapX(0), m.ph);
      ctx.save();
      ctx.strokeStyle = COLORS.warn;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(m.mapX(bound), PAD.t); ctx.lineTo(m.mapX(bound), m.H - PAD.b);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = COLORS.warn;
      ctx.font = '11.5px Tahoma, Arial';
      ctx.fillText('V_DS < ' + E.fmt(bound, 2) + ' V (นอก Saturation)', m.mapX(0) + 6, PAD.t + 18);
    }

    // Drain load line: I_D = (V_DD - V_DS) / (R_D + R_S)
    ctx.strokeStyle = COLORS.load;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(m.mapX(0), m.mapY(data.iShort));
    ctx.lineTo(m.mapX(data.vdd), m.mapY(0));
    ctx.stroke();

    // intercept annotations
    ctx.fillStyle = COLORS.text;
    ctx.font = '11.5px Tahoma, Arial';
    ctx.fillText('I_D(max) = ' + E.fmt(data.iShort, 2) + ' mA', m.mapX(0) + 8, m.mapY(data.iShort) + 15);
    ctx.fillText('V_DD = ' + E.fmt(data.vdd, 2) + ' V', m.mapX(data.vdd) - 95, m.H - PAD.b - 8);

    if (result.status === 'invalid_input') {
      drawInvalidOverlay(ctx, canvas, result.message);
    } else if (q) {
      drawQMarker(ctx, m, q.vds, q.idq,
        'Q (' + E.fmt(q.vds, 2) + ' V, ' + E.fmt(q.idq, 2) + ' mA)' +
        (result.endorsed ? '' : ' [ไม่รับรอง]'), result.endorsed);
    }
  }

  function transferLegend(state, result) {
    const rel = E.biasRelation(state.bias, state.params);
    return '<b>เขียว:</b> Device Transfer (' + (state.device === 'emosfet' ? 'Square-law' : 'Shockley') +
      ') &nbsp;·&nbsp; <b>ส้ม:</b> ' + rel.lineLabel +
      ' &nbsp;·&nbsp; <b>จุด Q:</b> จุดตัด (V_GSQ, I_DQ)' +
      (result.q ? ' = (' + E.fmt(result.q.vgsq, 3) + ' V, ' + E.fmt(result.q.idq, 3) + ' mA)' : '');
  }

  function loadLineLegend(state, result) {
    const p = state.params;
    const rTot = p.rd + p.rs;
    const limit = result.q ? result.q.vgsq - E.voffOf(state.device, p) : null;
    return '<b>น้ำเงิน:</b> I_D = (V_DD − V_DS)/(R_D+R_S) = (' + E.fmt(p.vdd) + ' − V_DS)/' +
      E.fmt(rTot) + ' &nbsp;·&nbsp; <b>สีส้มอ่อน:</b> บริเวณที่ไม่ผ่าน V_DS ≥ V_GS − ' +
      (state.device === 'emosfet' ? 'V_T' : 'V_P') +
      (limit !== null ? ' (' + E.fmt(limit, 3) + ' V)' : '');
  }

  root.FETGraphs = { drawTransfer, drawLoadLine, transferLegend, loadLineLegend };
})(typeof globalThis !== 'undefined' ? globalThis : this);
