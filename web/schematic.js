/* Lab 06 — Dynamic N-channel FET bias schematic (inline SVG).
 * Device symbol follows the circle-enclosed convention:
 *   - The entire device body is drawn INSIDE a circle.
 *   - Three leads pass THROUGH and extend OUTSIDE the circle:
 *       Gate (left, with PN arrow pointing IN for JFET), Drain (top), Source (bottom).
 *   JFET      : vertical channel bar + D/S arms + ORANGE PN arrow pointing IN on Gate lead (no oxide)
 *   d-MOSFET  : TEAL insulated gate plate + SOLID vertical channel bar + D/S arms + substrate arrow
 *   e-MOSFET  : TEAL insulated gate plate + BROKEN 3-segment vertical channel + D/S arms + substrate arrow
 * The badge repeats the same circle-enclosed symbol for instant comparison.
 * Wiring follows the exact relations used by fet_engine.js.
 */
(function (root) {
  'use strict';
  const E = root.FETEngine;
  const f = E.fmt;
  const C = {
    wire: '#17344b', navy: '#103658', muted: '#486275',
    teal: '#07766e', orange: '#c2410c', blue: '#3b5bdb'
  };
  const THEME = {
    jfet:    { bg: '#fff3eb', stroke: C.orange, channel: C.wire,   fill: '#e8edf3', short: 'JFET',
               line1: 'N-channel · ลูกศร PN ชี้เข้า Channel', line2: 'Gate ชน Channel · ไม่มีฉนวน oxide',
               note: 'ลูกศร PN ชี้เข้า Channel' },
    dmosfet: { bg: '#eaf6f2', stroke: C.teal,   channel: C.teal,   fill: '#d8f0e8', short: 'd-MOSFET',
               line1: 'N-channel · Channel ต่อเนื่อง', line2: 'มีฉนวน oxide คั่น · Normally-on',
               note: 'Channel ต่อเนื่องสีเขียว' },
    emosfet: { bg: '#eef2ff', stroke: C.blue,   channel: C.orange, fill: '#ffeadb', short: 'e-MOSFET',
               line1: 'N-channel · Channel ขาด 3 ท่อน', line2: 'มีฉนวน oxide คั่น · Normally-off',
               note: 'Channel ขาดตอนสีส้ม' }
  };

  function wire(d, color, w) {
    return '<path d="' + d + '" fill="none" stroke="' + (color || C.wire) +
      '" stroke-width="' + (w || 2.4) + '"/>';
  }
  function box(x, y, w, h, fill, stroke, sw) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h +
      '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (sw || 3) + '"/>';
  }
  function ground(x, y) {
    return '<g stroke="' + C.wire + '" stroke-width="2.2" fill="none">' +
      '<path d="M' + x + ' ' + y + ' V' + (y + 7) + '"/>' +
      '<path d="M' + (x - 18) + ' ' + (y + 7) + ' H' + (x + 18) + '"/>' +
      '<path d="M' + (x - 12) + ' ' + (y + 13) + ' H' + (x + 12) + '"/>' +
      '<path d="M' + (x - 6) + ' ' + (y + 19) + ' H' + (x + 6) + '"/>' +
      '</g>';
  }
  function txt(x, y, s, opt) {
    const o = opt || {};
    return '<text x="' + x + '" y="' + y + '"' +
      (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') +
      ' font-size="' + (o.size || 13.5) + '"' +
      (o.bold ? ' font-weight="700"' : '') +
      ' fill="' + (o.fill || C.navy) + '">' + s + '</text>';
  }
  function vResistor(cx, y1, y2, label, value, labelSide) {
    const top = y1 + 14, bot = y2 - 14;
    const lx = labelSide === 'left' ? cx - 18 : cx + 18;
    const anchor = labelSide === 'left' ? 'end' : 'start';
    return wire('M' + cx + ' ' + y1 + ' V' + top) +
      box(cx - 11, top, 22, bot - top, '#fff', C.wire, 2.4) +
      wire('M' + cx + ' ' + bot + ' V' + y2) +
      txt(lx, (top + bot) / 2 + 5, label + ' = ' + value, { anchor, size: 13.5, bold: true });
  }
  function hResistor(x1, x2, y, label, value, labelDy) {
    const l = x1 + 14, r = x2 - 14;
    return wire('M' + x1 + ' ' + y + ' H' + l) +
      box(l, y - 10, r - l, 20, '#fff', C.wire, 2.4) +
      wire('M' + r + ' ' + y + ' H' + x2) +
      txt((l + r) / 2, y + (labelDy || -18), label + ' = ' + value, { anchor: 'middle', size: 13.5, bold: true });
  }
  function nodeDot(x, y) {
    return '<circle cx="' + x + '" cy="' + y + '" r="4" fill="' + C.teal + '"/>';
  }

  /** Circle enclosing the complete device symbol; leads are drawn afterwards so they cross it. */
  function deviceCircle(cx, cy, r, sw) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r +
      '" fill="#fff" stroke="' + C.wire + '" stroke-width="' + (sw || 2.4) + '"/>';
  }

  /** Device body drawn inside the circle.
   *  gateStart : x where the external G lead enters (outside/through the circle)
   *  plateX    : x of insulated gate plate (MOSFET)
   *  arrowSize : arrow scale (used for JFET inward PN arrowhead)
   *  x         : centre x of Drain/Source lead axis
   */
  function symbolGeometry(device, x, yTop, yBot, yG, gateStart, plateX, arrowSize, boxW, borderW) {
    const th = THEME[device];
    const L = x - boxW / 2;
    let s = '';
    if (device === 'jfet') {
      // Standard N-channel JFET symbol: vertical channel bar with slightly extending ends,
      // horizontal D/S arms from the bar to the vertical D/S axis, and Gate lead with inward arrow.
      const barX = x - boxW * 0.57;
      const armDy = (yBot - yTop) * 0.14;
      const leadW = borderW * 0.75;
      const aLen = arrowSize * 0.5;
      const aHalf = arrowSize * 0.24;
      const tipX = barX - arrowSize * 0.55;

      // Drain arm (top) & Source arm (bottom)
      s += wire('M' + x + ' ' + yTop + ' V' + (yTop + armDy) + ' H' + barX, C.wire, leadW);
      s += wire('M' + barX + ' ' + (yBot - armDy) + ' H' + x + ' V' + yBot, C.wire, leadW);
      // Vertical channel bar
      s += '<path d="M' + barX + ' ' + yTop + ' V' + yBot +
           '" fill="none" stroke="' + th.channel + '" stroke-width="' + (borderW * 1.35) + '" stroke-linecap="butt"/>';
      // Gate lead + inward-pointing PN arrow
      s += wire('M' + gateStart + ' ' + yG + ' H' + barX, C.wire, leadW);
      s += '<path d="M' + tipX + ' ' + yG +
           ' L' + (tipX - aLen) + ' ' + (yG - aHalf) +
           ' L' + (tipX - aLen) + ' ' + (yG + aHalf) + ' Z" fill="' + C.orange + '"/>';
    } else {
      // Standard N-channel MOSFET symbol: insulated gate plate + oxide gap +
      // vertical channel (solid for d-MOSFET, 3 segments for e-MOSFET) +
      // D/S horizontal arms + substrate-to-source link with inward N-channel arrow.
      const barX = plateX + (x - plateX) * 0.34;
      const H = yBot - yTop;
      const armDy = H * 0.14;
      const leadW = borderW * 0.75;
      const aLen = arrowSize * 0.42;
      const aHalf = arrowSize * 0.21;
      const tipX = barX + arrowSize * 0.14;

      // Insulated Gate lead + vertical gate plate
      s += wire('M' + gateStart + ' ' + yG + ' H' + plateX, C.teal, leadW);
      s += '<path d="M' + plateX + ' ' + (yTop + armDy * 0.5) + ' V' + (yBot - armDy * 0.5) +
           '" fill="none" stroke="' + C.teal + '" stroke-width="' + borderW + '" stroke-linecap="square"/>';

      // Drain arm (top), Source arm (bottom), and Substrate-to-Source link (middle)
      s += wire('M' + x + ' ' + yTop + ' V' + (yTop + armDy) + ' H' + barX, C.wire, leadW);
      s += wire('M' + barX + ' ' + (yBot - armDy) + ' H' + x + ' V' + yBot, C.wire, leadW);
      s += wire('M' + barX + ' ' + yG + ' H' + x + ' V' + (yBot - armDy), C.wire, leadW * 0.85);
      // Inward-pointing substrate arrow (pointing left toward channel for N-channel)
      s += '<path d="M' + tipX + ' ' + yG +
           ' L' + (tipX + aLen) + ' ' + (yG - aHalf) +
           ' L' + (tipX + aLen) + ' ' + (yG + aHalf) + ' Z" fill="' + th.channel + '"/>';
      s += '<circle cx="' + x + '" cy="' + (yBot - armDy) + '" r="' + (leadW * 1.1) + '" fill="' + C.wire + '"/>';

      // Channel bar: continuous (d-MOSFET) or 3 broken segments (e-MOSFET)
      if (device === 'dmosfet') {
        s += '<path d="M' + barX + ' ' + (yTop + armDy * 0.3) + ' V' + (yBot - armDy * 0.3) +
             '" fill="none" stroke="' + th.channel + '" stroke-width="' + (borderW * 1.35) + '" stroke-linecap="butt"/>';
      } else {
        const segTop1 = yTop + armDy * 0.3;
        const segBot1 = yTop + H * 0.33;
        const segTop2 = yG - H * 0.12;
        const segBot2 = yG + H * 0.12;
        const segTop3 = yBot - H * 0.33;
        const segBot3 = yBot - armDy * 0.3;
        s += '<path d="M' + barX + ' ' + segTop1 + ' V' + segBot1 +
             ' M' + barX + ' ' + segTop2 + ' V' + segBot2 +
             ' M' + barX + ' ' + segTop3 + ' V' + segBot3 +
             '" fill="none" stroke="' + th.channel + '" stroke-width="' + (borderW * 1.35) + '" stroke-linecap="butt"/>';
      }
    }
    return s;
  }

  function deviceSymbol(device) {
    const cx = 410, cy = 210, r = 76;
    const x = cx, yTop = 155, yBot = 265, yG = 210;
    const th = THEME[device];
    // Circle first; three leads are drawn on top so they visibly pass through it.
    let s = deviceCircle(cx, cy, r, 2.6);
    s += wire('M' + x + ' 125 V' + yTop);          // Drain lead: outside -> through circle -> channel
    s += wire('M' + x + ' ' + yBot + ' V315');     // Source lead: channel -> through circle -> outside
    s += symbolGeometry(device, x, yTop, yBot, yG, 290, 360, 28, 28, 3.2); // Gate lead crosses circle
    s += txt(505, 146, th.short + ' (N-channel)', { anchor: 'start', size: 14.5, bold: true, fill: th.stroke });
    s += txt(275, 174, 'G', { anchor: 'end', size: 15, bold: true, fill: th.stroke });
    s += txt(432, 128, 'D', { size: 15, bold: true, fill: C.teal });
    s += txt(432, 306, 'S', { size: 15, bold: true, fill: C.teal });
    s += nodeDot(410, 125);
    if (device === 'jfet') {
      s += txt(390, 302, th.note, { anchor: 'end', size: 11.5, fill: C.orange, bold: true });
    } else {
      s += txt(378, 148, 'oxide', { anchor: 'middle', size: 11, fill: C.teal, bold: true });
      s += txt(390, 302, th.note, { anchor: 'end', size: 11.5, fill: th.stroke, bold: true });
    }
    return s;
  }

  function deviceBadge(device) {
    const th = THEME[device];
    let s = '<rect x="505" y="160" width="365" height="112" rx="9" fill="' + th.bg +
        '" stroke="' + th.stroke + '" stroke-width="2.2"/>' +
      '<rect x="517" y="172" width="120" height="88" rx="6" fill="#fff" stroke="' + th.stroke + '" stroke-width="1.4"/>';
    const cx = 577, cy = 216, r = 34;
    s += deviceCircle(cx, cy, r, 1.8);
    s += wire('M' + cx + ' 173 V193', C.wire, 1.8) + wire('M' + cx + ' 239 V259', C.wire, 1.8);
    s += symbolGeometry(device, cx, 193, 239, 216, 523, 553, 14, 14, 2.2);
    s += txt(650, 192, th.short + ' (N-channel)', { size: 16.5, bold: true, fill: th.stroke }) +
      txt(650, 220, th.line1, { size: 12.5, fill: C.navy }) +
      txt(650, 244, th.line2, { size: 12, fill: C.muted });
    return s;
  }

  function render(state, result) {
    const p = state.params;
    const device = state.device;
    const bias = state.bias;
    const q = result && result.q ? result.q : null;
    const caseCode = state.caseCode || 'CUSTOM';
    const title = caseCode + ' · ' + E.DEVICE_LABELS[device] + ' · ' + E.BIAS_LABELS[bias];

    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 495" role="img" ' +
      'aria-label="' + title + '" style="font-family:Tahoma,Arial,sans-serif">';
    s += '<rect width="900" height="495" fill="#f7fafc"/>';
    s += txt(24, 28, title, { size: 16, bold: true });

    // VDD supply
    s += '<circle cx="140" cy="70" r="24" fill="#fff" stroke="' + C.wire + '" stroke-width="2.4"/>';
    s += txt(140, 67, '+', { anchor: 'middle', size: 16, bold: true, fill: C.orange });
    s += txt(140, 85, '−', { anchor: 'middle', size: 14, fill: C.wire });
    s += txt(176, 58, 'V_DD = ' + f(p.vdd) + ' V', { anchor: 'start', size: 13.5, bold: true });
    s += wire('M164 70 H410');
    s += wire('M140 94 V115');
    s += ground(140, 115);

    // Drain resistor, circle-enclosed device, badge, source branch
    s += vResistor(410, 70, 125, 'R_D', f(p.rd) + ' kΩ', 'left');
    s += deviceSymbol(device);
    s += deviceBadge(device);
    if (bias === 'self' || bias === 'divider') {
      s += vResistor(410, 315, 390, 'R_S', f(p.rs) + ' kΩ', 'left');
      s += wire('M410 390 V395');
    } else {
      s += wire('M410 315 V395');
    }
    s += ground(410, 395);

    // Gate bias networks (all terminate at gate lead x = 290, y = 210)
    if (bias === 'fixed') {
      const neg = p.vg < 0;
      s += '<circle cx="150" cy="210" r="24" fill="#fff" stroke="' + C.wire + '" stroke-width="2.4"/>';
      s += txt(150, 202, neg ? '−' : '+', { anchor: 'middle', size: 16, bold: true, fill: C.orange });
      s += txt(150, 228, neg ? '+' : '−', { anchor: 'middle', size: 16, bold: true, fill: C.wire });
      s += txt(150, 146, 'V_GG = ' + f(p.vg) + ' V', { anchor: 'middle', size: 13.5, bold: true });
      s += txt(150, 164, neg ? 'ขั้วลบต่อ Gate (V_G < 0)' : 'ขั้วบวกต่อ Gate (V_G ≥ 0)',
        { anchor: 'middle', size: 11.5, fill: C.muted });
      s += wire('M150 186 V150 H290 V210');
      s += wire('M150 234 V395');
      s += ground(150, 395);
    } else if (bias === 'self') {
      s += hResistor(200, 290, 210, 'R_G', f(p.rg) + ' kΩ', -18);
      s += wire('M200 210 V395');
      s += ground(200, 395);
      s += txt(245, 340, 'V_G ≈ 0 V', { anchor: 'middle', size: 12.5, fill: C.muted });
    } else if (bias === 'divider') {
      s += wire('M200 70 V84');
      s += vResistor(200, 70, 210, 'R₁', f(p.r1) + ' kΩ', 'left');
      s += vResistor(200, 210, 395, 'R₂', f(p.r2) + ' kΩ', 'left');
      s += wire('M200 381 V395');
      s += ground(200, 395);
      s += nodeDot(200, 210);
      s += wire('M200 210 H240');
      s += hResistor(240, 290, 210, 'R_G', f(p.rg) + ' kΩ', -18);
      const vgDiv = p.vdd * p.r2 / (p.r1 + p.r2);
      s += txt(265, 246, 'V_G = ' + f(vgDiv) + ' V', { anchor: 'middle', size: 12.5, bold: true, fill: C.teal });
    } else if (bias === 'feedback') {
      s += wire('M410 125 H280');
      s += vResistor(280, 125, 210, 'R_G', f(p.rg) + ' kΩ', 'left');
      s += wire('M280 210 H290');
      s += nodeDot(280, 210);
      s += txt(280, 246, 'I_G ≈ 0 → V_G ≈ V_D', { anchor: 'middle', size: 12, fill: C.muted });
    }

    // Node voltage strip
    if (q) {
      s += '<rect x="24" y="435" width="852" height="42" rx="7" fill="#eaf6f2" stroke="#79b5a5"/>';
      s += txt(40, 461,
        'V_G = ' + f(q.vg) + ' V   ·   V_S = ' + f(q.vs) + ' V   ·   V_D = ' + f(q.vd) +
        ' V   ·   V_GS = ' + f(q.vgsq) + ' V   ·   V_DS = ' + f(q.vds) +
        ' V   ·   I_DQ = ' + f(q.idq) + ' mA', { size: 14, bold: true });
    } else {
      s += '<rect x="24" y="435" width="852" height="42" rx="7" fill="#fef2f2" stroke="#e6a3a3"/>';
      s += txt(40, 461, 'Input ไม่ถูกต้อง / ไม่มีผล Q-Point ที่รับรอง — ไม่แสดง Node Voltage',
        { size: 14, bold: true, fill: '#842029' });
    }
    s += '</svg>';
    return s;
  }

  root.FETSchematic = { render };
})(typeof globalThis !== 'undefined' ? globalThis : this);
